"""캠프 배경음을 만들어요 (직접 작곡). 낮: 휘파람과 우쿨렐레, 밤: 흥얼거리는 오르골. 끝과 처음이 이어지게 여운을 앞에 겹쳐요."""
import subprocess, wave, sys, os
import numpy as np
sys.argv = ['x']
src = open('scripts/make_movie_music.py').read().split('# D - A/C#')[0]
exec(src)
def write(name, y, rate='96k'):
    with wave.open(f'/tmp/mus/{name}.wav', 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32000).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'/tmp/mus/{name}.wav', '-c:a', 'libmp3lame', '-b:a', rate, f'public/sound/{name}.mp3'], check=True)
    print(name, round(len(y) / SR, 2), 's rms', round(float(np.sqrt((y ** 2).mean())), 3))
def uke(note, d=.7):
    f = hz(note); n = int(d * 2.4 * SR); t = np.arange(n) / SR
    return lp(sum(a * np.sin(2 * np.pi * f * k * t) * env(n, .002, d * .42 / k ** .7) for k, a in [(1, 1), (2, .55), (3, .32), (4, .16), (5, .1), (6, .05)]), 4200)
up = lambda n, k: n[:-1] + str(int(n[-1]) + k)
class Song(Mix):
    def __init__(self, beats, bpm):
        global BEAT
        BEAT = 60 / bpm; self.len = beats * BEAT
        super().__init__(self.len / 2, 4)
        self.bars = beats
    def loop(self):
        """꼬리를 앞에 겹쳐서 끊김 없이 도는 조각으로"""
        y = self.out(); n = int(round(self.len * SR)); out = y[:n].copy(); tail = y[n:]; out[:len(tail)] += tail
        return out / np.abs(out).max() * .7
def whistle(note, d):
    """휘파람: 살짝 떨리는 맑은 소리와 숨소리"""
    f = hz(note); n = int((d + .12) * SR); t = np.arange(n) / SR
    vib = 1 + .005 * np.sin(2 * np.pi * 5.6 * t) * np.minimum(1, t / .25)
    p = 2 * np.pi * np.cumsum(f * vib) / SR
    e = np.minimum(1, t / .035) * np.minimum(1, np.maximum(0, (d + .12 - t) / .12))
    breath = hp(lp(rng.standard_normal(n), f * 1.6), f * .7) * .05
    return (np.sin(p) + .12 * np.sin(2 * p) + breath) * e
def snap_():
    n = int(.12 * SR); t = np.arange(n) / SR
    return hp(lp(rng.standard_normal(n), 5200), 1500) * (np.exp(-t / .012) + .25 * np.exp(-t / .045))
def strum(m, c, beat, down, v):
    for k, n in enumerate(c if down else c[::-1]): m.add(uke(n), beat + k * (.02 if down else .014), v, -.25 + k * .1, .16)
def lead(m, mel, at, end, play, vol, pan, send=.3):
    """다음 음이 나올 때까지 이어 불러요"""
    for (b, n), nx in zip(mel, [x[0] for x in mel[1:]] + [end]): m.add(play(n, max(.16, min(1.6, (nx - b) * BEAT * .92))), at + b, vol, pan, send)
def day():
    """낮: 휘파람과 우쿨렐레, 가벼운 박수. 신나는 소풍"""
    m = Song(96, 116)
    G, D, E, C, B = ['G4', 'B4', 'D4', 'G4'], ['F#4', 'A4', 'D4', 'A4'], ['G4', 'B4', 'E4', 'G4'], ['G4', 'C5', 'E4', 'G4'], ['F#4', 'B4', 'D4', 'F#4']
    A_ = [('G2', G), ('F#2', D), ('E2', E), ('C3', C), ('G2', G), ('D3', D), ('C3', C), ('D3', D)]
    B_ = [('C3', C), ('D3', D), ('B2', B), ('E2', E), ('C3', C), ('D3', D), ('G2', G), ('D3', D)]
    for b, (lo, c) in enumerate(A_ + B_ + A_):
        q = b * 4
        for k, v in [(0, .3), (1.5, .16), (2, .26), (3.5, .14)]: m.add(bass(lo, .5), q + k, v, 0, .04)
        for k, down, v in [(0, 1, .15), (1, 1, .12), (1.5, 0, .1), (2.5, 0, .11), (3, 1, .13), (3.5, 0, .1)]: strum(m, c, q + k, down, v)
        m.add(kick(), q, .3, 0, .05); m.add(kick(), q + 2, .26, 0, .05)
        for k in (1, 3): m.add(clap(), q + k, .06, .15, .25); m.add(snap_(), q + k, .12, -.2, .2)
        for k in range(8): m.add(shake(1 if k % 2 else .6), q + k * .5, .045, .4, .1)
    a = [(0, 'D5'), (.5, 'G5'), (1, 'B5'), (2, 'A5'), (2.5, 'B5'), (3, 'D6'), (4, 'A5'), (5.5, 'F#5'), (6, 'A5'), (8, 'G5'), (8.5, 'B5'), (9, 'E6'), (10, 'D6'), (11, 'B5'), (12, 'C6'), (13, 'B5'), (13.5, 'A5'), (14, 'G5'),
         (16, 'D5'), (16.5, 'G5'), (17, 'B5'), (18, 'A5'), (18.5, 'B5'), (19, 'D6'), (20, 'F#6'), (21.5, 'E6'), (22, 'D6'), (24, 'E6'), (25, 'D6'), (25.5, 'C6'), (26, 'B5'), (27, 'C6'), (28, 'A5'), (30, 'F#5')]
    b_ = [(0, 'E6'), (1.5, 'D6'), (2, 'C6'), (3, 'G5'), (4, 'D6'), (5.5, 'C6'), (6, 'A5'), (8, 'B5'), (9, 'D6'), (9.5, 'B5'), (10, 'F#5'), (12, 'G5'), (13, 'B5'), (14, 'E6'),
          (16, 'E6'), (17, 'D6'), (17.5, 'E6'), (18, 'G6'), (20, 'F#6'), (21, 'D6'), (22, 'A5'), (24, 'B5'), (25, 'A5'), (25.5, 'B5'), (26, 'G5'), (28, 'A5'), (29, 'B5'), (30, 'D6')]
    lead(m, a, 0, 32, whistle, .1, .12, .35)
    for b, n in b_: m.add(box(n, .7), 32 + b, .11, .25, .35); m.add(keys(up(n, -1), .5), 32 + b, .08, -.2, .25)
    lead(m, a, 64, 96, whistle, .1, .12, .35)
    for b, n in a: m.add(box(up(n, 0), .5), 64 + b, .045, .35, .4)
    return m.loop()
def night():
    """밤: 불가에 둘러앉아 흥얼거리는 느낌. 차분하지만 밝게"""
    m = Song(96, 100)
    D, A, B, G, F = ['F#4', 'A4', 'D4', 'A4'], ['E4', 'A4', 'C#4', 'A4'], ['F#4', 'B4', 'D4', 'B4'], ['G4', 'B4', 'D4', 'B4'], ['F#4', 'A4', 'C#4', 'A4']
    A_ = [('D3', D), ('C#3', A), ('B2', B), ('G2', G), ('D3', D), ('G2', G), ('A2', A), ('A2', A)]
    B_ = [('G2', G), ('A2', A), ('F#2', F), ('B2', B), ('G2', G), ('A2', A), ('D3', D), ('A2', A)]
    for b, (lo, c) in enumerate(A_ + B_ + A_):
        q = b * 4
        m.add(bass(lo, .9), q, .3, 0, .05); m.add(bass(lo, .5), q + 2, .22, 0, .05); m.add(bass(lo, .3), q + 3.6, .12, 0, .05)
        # 손가락으로 뜯는 우쿨렐레 (살짝 흔들흔들하게)
        for k, n in enumerate([c[2], c[0], c[1], c[0], c[3], c[0], c[1], c[0]]): m.add(uke(n), q + k * .5 + (.1 if k % 2 else 0), .15 if k % 4 == 0 else .11, -.3 + (k % 4) * .1, .22)
        m.add(kick(), q, .2, 0, .05)
        for k in (1, 3): m.add(snap_(), q + k, .13, .2, .3)
        for k in range(4): m.add(shake(.8), q + k + .6, .035, .4, .12)
        if 8 <= b < 16: m.add(pad(c[:3], 4 * BEAT), q, .07, 0, .4)
    a = [(0, 'F#5'), (1, 'A5'), (1.5, 'B5'), (2, 'A5'), (4, 'E5'), (5, 'A5'), (6, 'C#6'), (8, 'D6'), (9.5, 'C#6'), (10, 'B5'), (12, 'B5'), (13, 'A5'), (14, 'G5'),
         (16, 'F#5'), (17, 'A5'), (17.5, 'D6'), (18, 'A5'), (20, 'B5'), (21, 'D6'), (22, 'B5'), (24, 'A5'), (25.5, 'B5'), (26, 'C#6'), (28, 'A5'), (30, 'E5')]
    b_ = [(0, 'B5'), (1, 'D6'), (1.5, 'B5'), (2, 'G5'), (4, 'C#6'), (5, 'E6'), (6, 'A5'), (8, 'A5'), (9, 'C#6'), (10, 'F#5'), (12, 'B5'), (13, 'A5'), (13.5, 'B5'), (14, 'D6'),
          (16, 'E6'), (17, 'D6'), (18, 'B5'), (20, 'C#6'), (21, 'B5'), (22, 'A5'), (24, 'D6'), (26, 'A5'), (28, 'F#5'), (29, 'A5')]
    for b, n in a: m.add(box(n, 1.0), b, .12, .2, .5)
    lead(m, b_, 32, 64, lambda n, d: whistle(up(n, 0), d), .075, .1, .5)
    for b, n in a: m.add(box(n, 1.0), 64 + b, .1, .2, .5); m.add(keys(up(n, -1), .7), 64 + b, .09, -.15, .3)
    return m.loop()
def fire():
    n = int(12 * SR); base = lp(rng.standard_normal(n), 260) * .5 * (1 + .3 * np.sin(np.arange(n) / SR * 2 * np.pi / 3))
    x = base.copy()
    for _ in range(95):
        i = rng.integers(0, n - 3000); d = rng.integers(200, 1800); a = rng.random() ** 2.5
        x[i:i + d] += hp(rng.standard_normal(d), 900 + 2500 * rng.random()) * np.exp(-np.arange(d) / (d * .18)) * a * 1.4
    f = 4000; x[:f] = x[:f] * np.linspace(0, 1, f) + x[-f:] * np.linspace(1, 0, f); x = x[:-f]
    return np.stack([x, np.roll(x, 200)], 1) / np.abs(x).max() * .8
os.makedirs('public/sound', exist_ok=True)
write('day', day()); write('night', night()); write('fire', fire(), '64k')
