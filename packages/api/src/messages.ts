// In-ride chat (migration 0024). Messages are scoped to a ride and readable
// only by its rider and driver (enforced by RLS). They're ephemeral: a pg_cron
// job purges anything older than 24h, so this is coordination chat for a live
// ride, not a durable message history.
import { supabase, uniqueTopic, getUserId } from './client';

export type ChatMessage = {
  id: string;
  rideId: string;
  senderId: string;
  body: string;
  createdAt: string;
};

type MessageRow = {
  id: string;
  ride_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

function mapMessage(r: MessageRow): ChatMessage {
  return {
    id: r.id,
    rideId: r.ride_id,
    senderId: r.sender_id,
    body: r.body,
    createdAt: r.created_at,
  };
}

/** The signed-in user's id, or null if not signed in (to align chat bubbles).
 * Uses the locally-cached session (no network round-trip) — the id is only used
 * for UI, and RLS still enforces auth on every actual query. */
export async function getCurrentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

/** All messages on a ride, oldest first. RLS limits this to the two participants. */
export async function listMessages(rideId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('id, ride_id, sender_id, body, created_at')
    .eq('ride_id', rideId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as MessageRow[]).map(mapMessage);
}

/** Send a message on a ride as the signed-in user. Returns the saved row. */
export async function sendMessage(rideId: string, body: string): Promise<ChatMessage> {
  const uid = await getUserId();
  if (!uid) throw new Error('Not signed in.');

  const { data, error } = await supabase
    .from('messages')
    .insert({ ride_id: rideId, sender_id: uid, body })
    .select('id, ride_id, sender_id, body, created_at')
    .single();
  if (error) throw error;
  return mapMessage(data as MessageRow);
}

/**
 * Subscribe to new messages on a ride. Fires `onInsert` for each inserted row
 * (Realtime applies the same RLS, so only a participant receives events).
 * Returns an unsubscribe function — call it on unmount.
 */
export function subscribeToMessages(
  rideId: string,
  onInsert: (message: ChatMessage) => void,
): () => void {
  const channel = supabase
    .channel(uniqueTopic(`messages-${rideId}`))
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `ride_id=eq.${rideId}` },
      (payload) => onInsert(mapMessage(payload.new as MessageRow)),
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Track live presence on a ride and report whether the OTHER participant is
 * currently in the chat. Each side joins a per-ride presence channel keyed by
 * their user id and broadcasts that they're here; `onChange(true)` fires while
 * the other party is connected, `onChange(false)` when they leave or haven't
 * joined. Powers the Online/Offline label. Returns an unsubscribe fn for unmount.
 */
export function subscribeToPresence(
  rideId: string,
  onChange: (otherOnline: boolean) => void,
): () => void {
  let cancelled = false;
  let channel: ReturnType<typeof supabase.channel> | null = null;

  (async () => {
    const me = await getUserId();
    if (cancelled || !me) return;

    channel = supabase.channel(`presence-${rideId}`, {
      config: { presence: { key: me } },
    });

    // "Other online" = any tracked presence key that isn't mine.
    const compute = () => {
      const state = channel?.presenceState() ?? {};
      onChange(Object.keys(state).some((key) => key !== me));
    };

    channel
      .on('presence', { event: 'sync' }, compute)
      .on('presence', { event: 'join' }, compute)
      .on('presence', { event: 'leave' }, compute)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') channel?.track({ online_at: new Date().toISOString() });
      });
  })();

  return () => {
    cancelled = true;
    if (channel) supabase.removeChannel(channel);
  };
}
