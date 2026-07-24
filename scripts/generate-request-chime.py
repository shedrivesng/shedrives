"""Synthesize the SheDrives driver ride-request chime.

A bright ascending two-note pattern (A5 -> C#6) played twice, like a doorbell
with urgency. Each strike is a sine with 2nd/3rd harmonics, a fast attack and
an exponential decay, which reads as a struck bell/marimba rather than a beep.
Output: 16-bit mono WAV at 44.1 kHz -> apps/driver/assets/sounds/ride-request.wav
"""
import math
import struct
import wave

RATE = 44100
DURATION = 1.35  # seconds


def strike(t, start, freq, tau=0.22, amp=1.0):
    """One bell strike starting at `start` seconds; silent before it."""
    dt = t - start
    if dt < 0:
        return 0.0
    attack = min(dt / 0.006, 1.0)  # 6 ms ramp-in: avoids a click at onset
    decay = math.exp(-dt / tau)
    tone = (
        1.00 * math.sin(2 * math.pi * freq * dt)
        + 0.30 * math.sin(2 * math.pi * freq * 2 * dt)
        + 0.12 * math.sin(2 * math.pi * freq * 3 * dt)
    )
    return amp * attack * decay * tone


A5 = 880.00
CS6 = 1108.73

samples = []
for i in range(int(RATE * DURATION)):
    t = i / RATE
    s = (
        strike(t, 0.00, A5)
        + strike(t, 0.14, CS6)
        + strike(t, 0.50, A5)
        + strike(t, 0.64, CS6, amp=1.1)  # last note slightly louder: "answer me!"
    )
    samples.append(s)

# Normalize to 0.9 peak so it's loud but never clips.
peak = max(abs(s) for s in samples)
pcm = [int(s / peak * 0.9 * 32767) for s in samples]

out = "/home/airstr/Code/sheDrivesNG/shedrives/apps/driver/assets/sounds/ride-request.wav"
with wave.open(out, "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(RATE)
    w.writeframes(struct.pack(f"<{len(pcm)}h", *pcm))

print(f"wrote {out}: {DURATION}s, {len(pcm)} samples")
