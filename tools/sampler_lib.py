import os, re, subprocess
import numpy as np
SR = 44100
NOTE_RE = re.compile(r'(?<![A-Za-z0-9])([A-G])(#|b)?(-?\d)(?=[_.\s-])')
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}

def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def trim(x, dur, mode):
    pk = np.max(np.abs(x)) or 1
    idx = np.nonzero(np.abs(x) > pk * 0.01)[0]
    start = max(0, (idx[0] if len(idx) else 0) - int(0.004 * SR))
    x = x[start:start + int(dur * SR)]
    # corta silêncio final
    env = np.abs(x)
    idx = np.nonzero(env > pk * 0.0015)[0]
    if len(idx): x = x[: idx[-1] + int(0.05 * SR)]
    n = len(x)
    fade = int(min(n * 0.35 if mode == 'hold' else 0.25 * SR, n * 0.5))
    if fade > 8: x[-fade:] *= np.linspace(1, 0, fade) ** 2
    x[: int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
    return x


def pitch(x):
    seg = x[int(0.12 * SR): int(0.52 * SR)]
    if len(seg) < 4096: seg = x[: 16384]
    seg = seg - seg.mean()
    if np.max(np.abs(seg)) < 1e-4: return None
    n = 1 << int(np.ceil(np.log2(len(seg) * 2)))
    f = np.fft.rfft(seg * np.hanning(len(seg)), n)
    ac = np.fft.irfft(np.abs(f) ** 2)[: len(seg)]
    ac /= ac[0] or 1
    lo, hi = int(SR / 2000), int(SR / 30)
    a = ac[lo:hi]
    if not len(a): return None
    best = np.max(a)
    if best < 0.3: return None
    k = np.nonzero(a > best * 0.88)[0][0]
    # refina até o pico local
    while k + 1 < len(a) and a[k + 1] > a[k]: k += 1
    lag = k + lo
    return 69 + 12 * np.log2(SR / lag / 440)


def enc(x, out, kbps, gain):
    os.makedirs(os.path.dirname(out), exist_ok=True)
    y = np.clip(x * gain, -1, 1).astype(np.float32)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', out], input=y.tobytes(), check=True)


def rms_gain(x, target=0.16):
    seg = x[: int(0.8 * SR)]
    r = float(np.sqrt(np.mean(seg ** 2))) or 1e-6
    g = target / r
    pk = float(np.max(np.abs(x))) or 1e-6
    return min(g, 0.95 / pk)


def note_of(path):
    m = list(NOTE_RE.finditer(os.path.basename(path)))
    if not m: return None
    m = m[-1] if len(m) == 1 else m[0]
    n = PC[m.group(1)] + (1 if m.group(2) == '#' else -1 if m.group(2) == 'b' else 0)
    return n + 12 * (int(m.group(3)) + 1)  # C4 = 60


