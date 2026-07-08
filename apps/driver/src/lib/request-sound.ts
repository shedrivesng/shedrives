// Incoming ride-request chime. A driver must hear new requests, so the audio
// mode is set to play through the iOS silent switch; 'duckOthers' briefly
// lowers (rather than pauses) any music/navigation the driver has on.
// Foreground only — when the app is backgrounded, alerting is push
// notifications' job (not built yet). Gated on the Settings "App sounds"
// toggle. Best-effort: a sound failure must never break the requests list.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import { isSoundEnabled } from './settings-store';

let player: AudioPlayer | null = null;

export async function playRequestChime(): Promise<void> {
  try {
    if (!(await isSoundEnabled())) return;
    if (!player) {
      await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' });
      player = createAudioPlayer(require('../../assets/sounds/ride-request.wav'));
      player.volume = 1;
    }
    await player.seekTo(0); // rewind so back-to-back requests re-trigger it
    player.play();
  } catch {
    // no sound is annoying; a crash here would be worse
  }
}
