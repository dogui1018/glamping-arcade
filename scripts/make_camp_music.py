"""캠프 배경음을 만들어요 (직접 작곡). 낮: 가벼운 우쿨렐레, 밤: 잔잔한 오르골. 끝과 처음이 이어지게 여운을 앞에 겹쳐요."""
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
def day():
    m = Song(64, 104)
    ch = [('C3', ['G4', 'C4', 'E4', 'A4']), ('A2', ['G4', 'C4', 'E4', 'A4']), ('F2', ['A4', 'C4', 'F4', 'A4']), ('G2', ['G4', 'D4', 'F4', 'B4']),
          ('C3', ['G4', 'C4', 'E4', 'C5']), ('E2', ['G4', 'B3', 'E4', 'B4']), ('F2', ['A4', 'C4', 'F4', 'C5']), ('G2', ['G4', 'D4', 'G4', 'B4'])] * 2
    for b, (lo, c) in enumerate(ch):
        q = b * 4
        m.add(bass(up(lo, 0), 1.0), q, .3, 0, .05); m.add(bass(up(lo, 0), .6), q + 2, .22, 0, .05)
        for beat, order, v in [(0, 1, .16), (1, 1, .12), (1.5, -1, .1), (2.5, -1, .11), (3, 1, .13), (3.5, -1, .1)]:
            for k, n in enumerate(c[::order]): m.add(uke(n), q + beat + k * .022, v, -.25 + k * .1, .2)
        for k in range(4): m.add(shake(), q + k + .5, .05, .4, .1)
    mel = [(0, 'E5'), (1, 'G5'), (1.5, 'A5'), (3, 'G5'), (4, 'E5'), (5.5, 'D5'), (6, 'C5'), (8, 'A4'), (9, 'C5'), (10, 'F5'), (11, 'E5'), (12, 'D5'), (14, 'B4'),
           (16, 'E5'), (17, 'G5'), (17.5, 'C6'), (19, 'B5'), (20, 'G5'), (22, 'E5'), (24, 'F5'), (25, 'A5'), (26, 'G5'), (27, 'E5'), (28, 'D5'), (30, 'G5')]
    for b, n in mel: m.add(box(n, .9), b, .1, .25, .4)
    for b, n in mel: m.add(keys(up(n, 0), .8), b + 32, .12, -.15, .35)
    return m.loop()
def night():
    m = Song(64, 72)
    ch = [('F2', ['A3', 'C4', 'E4']), ('G2', ['B3', 'D4', 'E4']), ('E2', ['G3', 'B3', 'D4']), ('A2', ['A3', 'C4', 'G4']),
          ('D2', ['A3', 'C4', 'F4']), ('G2', ['B3', 'D4', 'F4']), ('C2', ['G3', 'B3', 'E4']), ('C2', ['G3', 'A3', 'E4'])] * 2
    for b, (lo, c) in enumerate(ch):
        q = b * 4
        m.add(pad(c, 4 * BEAT), q, .15, 0, .5); m.add(bass(up(lo, 0), 2.4), q, .26, 0, .06)
        for k, n in enumerate([c[0], c[1], c[2], up(c[0], 1), c[2], c[1]]): m.add(keys(n, 1.4), q + k * .5 + (.02 if k % 2 else 0), .09, -.3 + k * .1, .4)
    mel = [(1, 'E5'), (2, 'G5'), (3, 'A5'), (5, 'G5'), (6.5, 'E5'), (8, 'D5'), (10, 'B4'), (12, 'C5'), (14, 'E5'), (16, 'F5'), (17.5, 'E5'), (18, 'C5'), (20, 'D5'), (22, 'F5'), (24, 'E5'), (28, 'G4')]
    for b, n in mel + [(b + 32, n) for b, n in mel if b % 2 == 0]: m.add(box(n, 1.5), b, .1, .2, .7)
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
