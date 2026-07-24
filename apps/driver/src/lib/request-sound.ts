// Incoming ride-request chime. A driver must hear new requests, so the audio
// mode is set to play through the iOS silent switch; 'duckOthers' briefly
// lowers (rather than pauses) any music/navigation the driver has on.
// Foreground only — when the app is backgrounded, alerting is push
// notifications' job (not built yet). Gated on the Settings "App sounds"
// toggle. Best-effort: a sound failure must never break the requests list.
//
// IMPORTANT: expo-audio is imported LAZILY (dynamic import below), never at
// module scope. Its `AudioModule` does `requireNativeModule('ExpoAudio')` at
// import time, which THROWS uncatchably if the native module isn't in the
// running binary (e.g. a build that didn't link it) — and this file is on the
// app's startup import chain (root layout → chime watcher). A static import
// would therefore crash-loop the whole app at launch. Loading it on first
// chime instead keeps any such failure contained to this try/catch: worst
// case is no sound, never a white-screened app.
import { isSoundEnabled } from './settings-store';

// Type-only imports emit no runtime require, so these don't touch the native
// module — they just type the values we get from the dynamic import.
type ExpoAudio = typeof import('expo-audio');
type AudioPlayer = import('expo-audio').AudioPlayer;

let player: AudioPlayer | null = null;

export async function playRequestChime(): Promise<void> {
  try {
    if (!(await isSoundEnabled())) return;
    if (!player) {
      const audio: ExpoAudio = await import('expo-audio');
      await audio.setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' });
      player = audio.createAudioPlayer(require('../../assets/sounds/ride-request.wav'));
      player.volume = 1;
    }
    await player.seekTo(0); // rewind so back-to-back requests re-trigger it
    player.play();
  } catch {
    // no sound (module missing, unsupported mode, etc.) is annoying; a crash
    // here — or worse, at import time — would be far worse.
  }
}
