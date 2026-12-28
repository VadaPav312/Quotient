"""Builds InkNet's training set: 32x32 pictures of handwritten math symbols.

    python ml/prepare.py DATA_DIR        (writes DATA_DIR/ink.npz)

DATA_DIR holds three public datasets:
    hasy/   HASYv2 (Thoma, 2017), ODbL     https://zenodo.org/records/259444
    mnist/  MNIST digits                   https://ossci-datasets.s3.amazonaws.com/mnist/
    emnist/ EMNIST letters (Cohen, 2017)   https://www.nist.gov/itl/products-and-services/emnist-dataset

Brackets and "=" are in none of them, so those are drawn here as wobbly strokes.
HASYv2 is split by writer: nobody in the test set was seen in training.
"""
import csv, gzip, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

D = Path(sys.argv[1])
rng = np.random.default_rng(7)
LETTERS = 'abcefghikmnrstxy'
HASY = {'\\sqrt{}': 'sqrt', '\\pi': 'pi', '\\theta': 'theta', '\\int': 'int', '\\sum': 'sum', '\\infty': 'inf', '\\pm': 'pm', '\\leq': '<=', '\\geq': '>=',
        '<': '<', '>': '>', '\\div': 'div', '/': '/', '+': '+', '-': '-', **{c: c for c in '0123456789' + LETTERS}}
DRAWN = '()=+-/'
CLASSES = list('0123456789+-/()=') + ['sqrt', 'pi', 'theta', 'int', 'sum', 'inf', 'pm', '<=', '>=', '<', '>', 'div'] + list(LETTERS)
# Never trained on. ml/newsymbol.js uses them to test learning a brand-new symbol.
NOVEL = ['\\alpha', '\\delta', '\\in', '\\forall', '\\exists', '\\partial', '\\approx', '\\square', '\\Rightarrow', '\\heartsuit', '\\xi', '\\oplus', '\\propto', '\\wedge', '\\varphi', '\\lightning']


def thicken(ink):
    """HASYv2 pens are one pixel wide. Shrinking would erase the lower bar of a plus-minus and leave a plus."""
    return np.maximum(ink, (np.asarray(Image.fromarray(ink).filter(ImageFilter.MaxFilter(3))) * .7).astype(np.uint8))


def frame(ink):
    """Crop to the ink, scale the longest side to 26 pixels, centre in 32x32."""
    ys, xs = np.where(ink > 50)
    if not len(ys): return None
    im = Image.fromarray(ink[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    k = 26 / max(im.size)
    w, h = max(1, round(im.width * k)), max(1, round(im.height * k))
    out = Image.new('L', (32, 32))
    out.paste(im.resize((w, h), Image.BILINEAR), ((32 - w) // 2, (32 - h) // 2))
    a = np.asarray(out, np.float32)
    return (a * (255 / max(a.max(), 1))).astype(np.uint8)


def draw(ch):
    """One wobbly pen drawing of a bracket or a straight-line symbol."""
    S, r = 128, rng
    def stroke(pts):
        p = np.array(pts, float) + r.normal(0, 2.2, (len(pts), 2))
        t = np.linspace(0, 1, 24)[:, None]
        q = (1 - t) ** 2 * p[0] + 2 * t * (1 - t) * p[1] + t ** 2 * p[2] if len(p) == 3 else p[0] + (p[1] - p[0]) * t
        q = q + np.cumsum(r.normal(0, .35, q.shape), 0)
        d.line([tuple(v) for v in q], fill=255, width=width, joint='curve')
    im = Image.new('L', (S, S)); d = ImageDraw.Draw(im); width = int(r.integers(6, 13)); c = 64
    if ch in '()':
        b, h, s = r.uniform(18, 52), r.uniform(38, 52), 1 if ch == '(' else -1
        stroke([(c + s * 12, c - h), (c - s * b, c + r.uniform(-8, 8)), (c + s * 12 + r.uniform(-6, 6), c + h)])
    elif ch == '=':
        g, w, tilt = r.uniform(9, 24), r.uniform(28, 50), r.uniform(-7, 7)
        for y in (-g, g): stroke([(c - w + r.uniform(-5, 5), c + y + tilt), (c + w + r.uniform(-6, 6), c + y - tilt)])
    elif ch == '-':
        w, tilt = r.uniform(25, 50), r.uniform(-7, 7); stroke([(c - w, c + tilt), (c + w, c - tilt)])
    elif ch == '+':
        w, h, o = r.uniform(28, 50), r.uniform(28, 50), r.uniform(-7, 7); stroke([(c - w, c + o), (c + w, c - o)]); stroke([(c + o, c - h), (c - o, c + h)])
    else:
        w, h = r.uniform(12, 38), r.uniform(38, 52); stroke([(c + w, c - h), (c - w, c + h)])
    return np.asarray(im)


def idx(p):
    b = gzip.open(p).read(); n = b[3]
    return np.frombuffer(b, np.uint8, offset=4 + 4 * n).reshape([int.from_bytes(b[4 + 4 * i:8 + 4 * i], 'big') for i in range(n)])


if __name__ == '__main__':
    sets = {k: ([], [], []) for k in ('train', 'test', 'novel')}
    def add(split, img, label, source):
        a = frame(img)
        if a is not None: s = sets[split]; s[0].append(a); s[1].append(label); s[2].append(source)

    rows = list(csv.DictReader(open(D / 'hasy/hasy-data-labels.csv')))
    writers = sorted({r['user_id'] for r in rows}); rng.shuffle(writers)
    held = set(writers[:len(writers) // 5])
    for r in rows:
        name = HASY.get(r['latex'])
        if not name and r['latex'] not in NOVEL: continue
        ink = thicken(255 - np.asarray(Image.open(D / 'hasy' / r['path']).convert('L')))
        if name: add('test' if r['user_id'] in held else 'train', ink, CLASSES.index(name), 0)
        else: add('novel', ink, NOVEL.index(r['latex']), 0)
    for split, m, e, cap in (('train', 'train', 'train', 3500), ('test', 't10k', 'test', 10 ** 9)):
        X, y = idx(D / f'mnist/{m}-images-idx3-ubyte.gz'), idx(D / f'mnist/{m}-labels-idx1-ubyte.gz')
        for k in range(10):
            for i in np.where(y == k)[0][:cap]: add(split, X[i], k, 1)
        X, y = idx(D / f'emnist/emnist-letters-{e}-images-idx3-ubyte.gz'), idx(D / f'emnist/emnist-letters-{e}-labels-idx1-ubyte.gz')
        for ch in LETTERS:
            for i in np.where(y == ord(ch) - 96)[0][:cap]: add(split, X[i].T, CLASSES.index(ch), 2)
        for ch in DRAWN:
            for _ in range(1500 if split == 'train' else 200): add(split, draw(ch), CLASSES.index(ch), 3)
    out = {}
    for k, (x, y, s) in sets.items(): out[f'x_{k}'], out[f'y_{k}'], out[f's_{k}'] = np.stack(x), np.array(y), np.array(s); print(k, len(x))
    n = np.bincount(out['y_train'], minlength=len(CLASSES)); print({c: int(v) for c, v in zip(CLASSES, n)})
    np.savez(D / 'ink.npz', classes=CLASSES, novel=NOVEL, **out)
