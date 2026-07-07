-- ============================================================================
-- SheDrives — Migration 0051: explain why a Google login found "no account"
--
-- Google sign-in only auto-links to an account whose email is VERIFIED (GoTrue
-- refuses to link on an unverified match — anyone could type someone else's
-- email at sign-up and hijack their Google login). So when a user typed their
-- Gmail at sign-up but never verified it, their Google login lands on a fresh
-- phone-less account and the app says "no account found", which reads as a bug.
--
-- This helper lets the app tell the two cases apart AFTER such a failed login:
-- true = some OTHER account carries this email unverified, so the app can say
-- "verify your email first" instead of "no account". SECURITY DEFINER with a
-- boolean return — same pattern as is_identity_blocked (0037/0042): it never
-- exposes whose account it is. Callers must be signed in (the failed Google
-- login leaves a session), so no anon grant.
-- ============================================================================

create or replace function public.email_pending_verification(p_email text)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1
    from auth.identities i
    where i.user_id is distinct from auth.uid()
      and public.norm_email(i.identity_data->>'email') = public.norm_email(p_email)
      and coalesce((i.identity_data->>'email_verified')::boolean, false) = false
      -- ...and that account hasn't verified the email at the user level either
      -- (a verified user-level email would have auto-linked, not failed).
      and not exists (
        select 1 from auth.users u
        where u.id = i.user_id
          and u.email_confirmed_at is not null
          and public.norm_email(u.email) = public.norm_email(p_email)
      )
  );
$$;

grant execute on function public.email_pending_verification(text) to authenticated;
