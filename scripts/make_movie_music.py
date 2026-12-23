"""엔딩 영화 음악을 만들어요 (직접 작곡, 외부 음원 없음). 120BPM, 한 마디 2초.
조각마다 여운을 붙여서, 마디에 맞춰 겹쳐 틀면 끊기지 않고 이어져요. 실행: python3 scripts/make_movie_music.py"""
import subprocess, wave, os
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
BEAT = 0.5
rng = np.random.default_rng(7)
N = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
hz = lambda n: 440 * 2 ** ((N[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)

def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)

def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)

class Mix:
    def __init__(self, bars, tail=3.5):
        self.n = int((bars * 2 + tail) * SR)
        self.dry = np.zeros((self.n, 2)); self.wet = np.zeros((self.n, 2)); self.bars = bars
    def add(self, x, beat, vol, pan=0, send=0.3):
        i = int(beat * BEAT * SR); x = x[: self.n - i]
        lr = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * vol
        self.dry[i:i + len(x)] += lr; self.wet[i:i + len(x)] += lr * send
    def out(self):
        m = int(2.6 * SR); t = np.arange(m) / SR
        ir = np.stack([lp(rng.standard_normal(m), 5200) for _ in range(2)], 1) * np.exp(-t / 0.62)[:, None]
        ir[: int(.018 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
        w = np.stack([fftconvolve(self.wet[:, c], ir[:, c])[: self.n] for c in range(2)], 1)
        y = self.dry + hp(w.T, 180).T * 1.3
        f = int(.6 * SR); y[-f:] *= np.linspace(1, 0, f)[:, None]
        return y

def box(note, d=0.9):          # 오르골
    f = hz(note); n = int(d * 3.2 * SR); t = np.arange(n) / SR
    return env(n, .003, d * .55) * np.sin(2 * np.pi * f * t) + .28 * env(n, .002, d * .2) * np.sin(2 * np.pi * f * 3.0 * t) + .1 * env(n, .001, .06) * np.sin(2 * np.pi * f * 6.3 * t)
def keys(note, d=1.2):         # 부드러운 건반
    f = hz(note); n = int(d * 3 * SR); t = np.arange(n) / SR
    return lp(sum(a * np.sin(2 * np.pi * f * k * t * (1 + .0004 * k * k)) * env(n, .006, d / k ** .6) for k, a in [(1, 1), (2, .42), (3, .2), (4, .09), (5, .04)]), 3400)
def pad(notes, d):
    n = int((d + 1.2) * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for nt in notes:
        for det in (-.0028, .0031):
            p = (hz(nt) * (1 + det) * t + rng.random()) % 1; x += 2 * p - 1
    e = np.minimum(1, t / .7) * np.minimum(1, np.maximum(0, (d + 1.2 - t) / 1.2))
    return lp(lp(x, 900), 1400) * e / len(notes)
def bass(note, d):
    f = hz(note); n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t) + .1 * np.sin(6 * np.pi * f * t)) * np.minimum(1, t / .012) * np.minimum(1, (d - t) / .08) * np.exp(-t / 1.4)
def kick():
    n = int(.32 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (48 * t + 5.5 * (1 - np.exp(-t / .028)))) * np.exp(-t / .11)
def clap():
    n = int(.3 * SR); t = np.arange(n) / SR; x = hp(lp(rng.standard_normal(n), 6500), 900)
    return x * (np.exp(-t / .07) + .7 * np.exp(-np.abs(t - .012) / .004))
def shake(v=1):
    n = int(.09 * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 6500) * np.minimum(1, t / .012) * np.exp(-t / .026) * v
def swell(d):
    n = int(d * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 3500) * (t / d) ** 2.5
def crash():
    n = int(3 * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 4200) * np.exp(-t / .75)

# D - A/C# - Bm7 - G - D/F# - G - A(sus) - A
CH = [('D2', ['D4', 'F#4', 'A4']), ('C#2', ['C#4', 'E4', 'A4']), ('B1', ['D4', 'F#4', 'A4', 'B3']), ('G1', ['B3', 'D4', 'G4']),
      ('F#2', ['D4', 'F#4', 'A4']), ('G1', ['B3', 'D4', 'G4']), ('A1', ['D4', 'E4', 'A4']), ('A1', ['C#4', 'E4', 'A4'])]
M1 = [(0, 'A5'), (1.5, 'F#5'), (2, 'E5'), (3, 'D5'), (4, 'E5'), (7, 'A4'), (8, 'B4'), (9.5, 'D5'), (10, 'F#5'), (11, 'E5'), (12, 'D5'), (15, 'E5'),
      (16, 'F#5'), (17.5, 'G5'), (18, 'A5'), (19, 'F#5'), (20, 'B5'), (22, 'A5'), (23, 'G5'), (24, 'E5'), (26, 'D5'), (28, 'E5')]
M2 = [(0, 'D5'), (.5, 'F#5'), (1, 'A5'), (3, 'B5'), (4, 'A5'), (5.5, 'G5'), (6, 'E5'), (8, 'F#5'), (8.5, 'A5'), (9, 'D6'), (11, 'C#6'), (12, 'B5'), (13.5, 'A5'), (14, 'G5'),
      (16, 'A5'), (17, 'F#5'), (18, 'D5'), (19, 'F#5'), (20, 'G5'), (21, 'B5'), (22, 'D6'), (24, 'E6'), (25.5, 'D6'), (26, 'B5'), (28, 'C#6'), (30, 'A5')]
up = lambda n, k: n[:-1] + str(int(n[-1]) + k)

def section(kind):
    m = Mix(8)
    for b, (lo, ch) in enumerate(CH):
        q = b * 4
        m.add(pad(ch, 2), q, .16 if kind == 'intro' else .13, 0, .5)
        if kind != 'intro':
            m.add(bass(up(lo, 1), 1.0), q, .2, 0, .05); m.add(bass(up(lo, 1), .8), q + 2.5, .15, 0, .05)
        arp = [ch[0], ch[1], ch[2], ch[1]]
        for k in range(8 if kind in 'bc' else 4):
            s = .5 if kind in 'bc' else 1
            m.add(keys(up(arp[k % 4], 0), .8), q + k * s, (.085 if k % 4 else .11) * (1 if kind != 'intro' else .8), -.35 if k % 2 else .1, .35)
        if kind in 'bc':
            for k in range(8): m.add(shake(), q + k * .5, .035 if k % 2 else .02, .4, .15)
        if kind == 'c':
            for k in (0, 2.5): m.add(kick(), q + k, .3, 0, .04)
            m.add(clap(), q + 2, .06, .1, .4)
    mel = {'intro': [x for x in M1 if x[0] % 4 in (0, 2) or x[0] in (3, 7, 15, 19, 23)], 'a': M1, 'b': M2, 'c': M2}[kind]
    for beat, n in mel:
        m.add(box(n, 1.1), beat, .13, .22, .55)
        if kind == 'c': m.add(keys(up(n, -1), 1.0), beat, .1, -.2, .4)
    if kind == 'c': m.add(swell(1.8), 28.4, .03, 0, .5)
    return m.out()

def ending():  # 6마디: G A Bm A/C# | D (크게) ~ 여운
    m = Mix(4, tail=8)
    prog = [('G1', ['B3', 'D4', 'G4']), ('A1', ['C#4', 'E4', 'A4']), ('D2', ['D4', 'F#4', 'A4', 'D5'])]
    for b, (lo, ch) in enumerate(prog):
        q = b * 4; last = b == 2
        m.add(pad(ch, 5 if last else 2), q, .17, 0, .6); m.add(bass(up(lo, 1), 3 if last else 1.9), q, .24, 0, .08)
        for k in range(8 if not last else 1):
            if not last: m.add(keys(ch[k % 3], .8), q + k * .5, .1, -.3 if k % 2 else .2, .35); m.add(shake(), q + k * .5, .035, .4, .15)
        for k in ((0, 1, 2, 3) if not last else (0,)): m.add(kick(), q + k, .3, 0, .05)
        if not last: m.add(clap(), q + 1, .055, 0, .4); m.add(clap(), q + 3, .055, 0, .4)
    for beat, n in [(0, 'B5'), (1, 'D6'), (2, 'G5'), (3, 'B5'), (4, 'C#6'), (5, 'E6'), (6, 'A5'), (7, 'C#6'), (8, 'D6')]:
        m.add(box(n, 1.4), beat, .15, .2, .6); m.add(keys(up(n, -1), 1.2), beat, .11, -.2, .45)
    m.add(swell(1.7), 4.6, .045, 0, .5); m.add(crash(), 8, .05, 0, .6)
    for k, n in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6', 'F#6']): m.add(box(n, 1.8), 8 + k * .25, .1, (k - 4) / 6, .7)
    for k, n in enumerate(['A5', 'F#5', 'E5', 'D5']): m.add(box(n, 1.8), 13 + k * 1.0, .09, .2, .8)
    return m.out()

parts = {k: section(k) for k in ('intro', 'a', 'b', 'c')}; parts['end'] = ending()
g = .82 / max(np.abs(p).max() for p in parts.values())
os.makedirs('public/movie', exist_ok=True)
for k, p in parts.items():
    y = np.tanh(p * g * 1.25) / np.tanh(1.25)
    with wave.open(f'/tmp/mus/{k}.wav', 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32000).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'/tmp/mus/{k}.wav', '-c:a', 'libmp3lame', '-b:a', '112k', f'public/movie/{k}.mp3'], check=True)
    print(k, round(len(y) / SR, 1), 's peak', round(float(np.abs(y).max()), 2), 'rms', round(float(np.sqrt((y ** 2).mean())), 3))
