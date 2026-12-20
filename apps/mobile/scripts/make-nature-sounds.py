#!/usr/bin/env python3
"""
Synthesises the nature cues in assets/sounds: water drops, leaf rustle and
wind. No musical tones, no samples: every cue is filtered noise or a short
rising drop, the same recipes as the badges prototype's WebAudio sounds.

    python3 -I apps/mobile/scripts/make-nature-sounds.py

Needs ffmpeg on PATH (WAV to MP3). Output is deterministic (seeded noise).
"""
import math
import os
import random
import struct
import subprocess
import sys
import tempfile
import wave

RATE = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "sounds")


def silence(seconds):
    return [0.0] * int(seconds * RATE)


def mix(into, sound, at):
    start = int(at * RATE)
    if len(into) < start + len(sound):
        into.extend([0.0] * (start + len(sound) - len(into)))
    for i, v in enumerate(sound):
        into[start + i] += v


def drop(freq=700.0, vol=0.22):
    """A water drop: a sine that rises 2.4x in 60 ms and dies in ~180 ms."""
    n = int(0.2 * RATE)
    out, phase = [], 0.0
    for i in range(n):
        t = i / RATE
        f = freq * (2.4 ** min(1.0, t / 0.06))
        phase += 2 * math.pi * f / RATE
        attack = min(1.0, t / 0.005)
        env = attack * math.exp(-t / 0.028)
        out.append(math.sin(phase) * env * vol)
    return out


def biquad(samples, kind, freq, q=0.707):
    """RBJ cookbook band-pass or low-pass, freq may be a function of time."""
    out = []
    x1 = x2 = y1 = y2 = 0.0
    for i, x in enumerate(samples):
        f = freq(i / RATE) if callable(freq) else freq
        w = 2 * math.pi * f / RATE
        alpha = math.sin(w) / (2 * q)
        cw = math.cos(w)
        if kind == "bandpass":
            b0, b1, b2 = alpha, 0.0, -alpha
        else:
            b0 = b2 = (1 - cw) / 2
            b1 = 1 - cw
        a0, a1, a2 = 1 + alpha, -2 * cw, 1 - alpha
        y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0
        x2, x1, y2, y1 = x1, x, y1, y
        out.append(y)
    return out


def noise(seconds, rng):
    return [rng.uniform(-1, 1) for _ in range(int(seconds * RATE))]


def rustle(rng, dur=0.7, vol=0.12, freq=3200.0):
    """Leaves: band-passed noise with a fluttering swell."""
    s = biquad(noise(dur, rng), "bandpass", freq, 0.9)
    out = []
    for i, v in enumerate(s):
        t = i / RATE
        swell = math.sin(math.pi * min(1.0, t / dur))
        flutter = 0.65 + 0.35 * math.sin(2 * math.pi * 11 * t + 1.3 * math.sin(2 * math.pi * 3 * t))
        out.append(v * swell * flutter * vol * 3.2)
    return out


def wind(rng, dur=1.4, vol=0.09):
    """Wind: low-passed noise whose cutoff rises and falls."""
    def cutoff(t):
        half = dur / 2
        return 300 + 600 * (t / half if t < half else max(0.0, (dur - t) / half))
    s = biquad(noise(dur, rng), "lowpass", cutoff, 0.707)
    out = []
    for i, v in enumerate(s):
        t = i / RATE
        env = math.sin(math.pi * min(1.0, t / dur))
        out.append(v * env * vol * 6.0)
    return out


def cues(rng):
    unlock = silence(0.05)
    mix(unlock, rustle(rng, 0.8), 0.0)
    mix(unlock, drop(620), 0.05)
    mix(unlock, drop(880, 0.16), 0.2)

    turn = silence(0.05)
    mix(turn, wind(rng, 1.2), 0.0)
    mix(turn, drop(540), 0.3)
    mix(turn, drop(810, 0.15), 0.45)

    noor = silence(0.05)
    mix(noor, wind(rng, 1.6, 0.1), 0.0)
    for i, f in enumerate((600, 760, 920)):
        mix(noor, drop(f, 0.16), 0.35 + i * 0.12)
    mix(noor, rustle(rng, 0.9, 0.08, 2600), 0.6)

    level = silence(0.05)
    mix(level, wind(rng, 1.4), 0.0)
    for i, f in enumerate((600, 760, 920)):
        mix(level, drop(f, 0.16), 0.15 + i * 0.12)

    streak = silence(0.05)
    mix(streak, drop(700), 0.0)
    mix(streak, drop(980, 0.14), 0.12)

    soft = silence(0.05)
    mix(soft, rustle(rng, 1.1, 0.07, 2400), 0.0)
    mix(soft, drop(560, 0.12), 0.5)

    return {
        "unlock": unlock,
        "turn": turn,
        "noor": noor,
        "level": level,
        "streak": streak,
        "soft": soft,
    }


def write_mp3(name, samples, tmp):
    peak = max(1e-9, max(abs(v) for v in samples))
    gain = min(1.0, 0.89 / peak)
    wav = os.path.join(tmp, f"{name}.wav")
    with wave.open(wav, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v * gain)) * 32767)) for v in samples))
    mp3 = os.path.join(OUT, f"{name}.mp3")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-b:a", "64k", mp3],
        check=True,
    )
    return mp3


def main():
    os.makedirs(OUT, exist_ok=True)
    rng = random.Random(1447)
    with tempfile.TemporaryDirectory() as tmp:
        for name, samples in cues(rng).items():
            print(write_mp3(name, samples, tmp))
    return 0


if __name__ == "__main__":
    sys.exit(main())
