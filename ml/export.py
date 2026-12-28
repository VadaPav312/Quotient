"""Packs a trained InkNet for the browser.   python ml/export.py DATA_DIR

Writes public/assets/model/inknet.bin (8-bit weights) and inknet.json (shapes,
class names, the training report and a small memory of old examples, which the
browser replays while it learns so new symbols don't erase the old ones).
"""
import base64, json, sys
from pathlib import Path
import numpy as np, torch
from model import InkNet

D, OUT = Path(sys.argv[1]), Path(__file__).parent.parent / 'public/assets/model'
ck = torch.load(D / 'inknet.pt', map_location='cpu'); classes = ck['classes']
net = InkNet(len(classes)); net.load_state_dict(ck['net']); net.eval()
blob, tensors = bytearray(), []

def pack(name, w, b):
    """One signed byte per weight, with its own scale for every output channel."""
    w, b = w.detach().numpy(), b.detach().numpy()
    s = np.abs(w).reshape(len(w), -1).max(1) / 127 + 1e-12
    q = np.round(w / s.reshape(-1, *[1] * (w.ndim - 1))).astype(np.int8)
    while len(blob) % 4: blob.append(0)
    tensors.append({'name': name, 'shape': list(w.shape), 'at': len(blob)})
    blob.extend(s.astype(np.float32).tobytes()); blob.extend(b.astype(np.float32).tobytes()); blob.extend(q.tobytes())

def fused(name, conv, bn):  # batch norm folds into the convolution before it
    g = bn.weight / (bn.running_var + bn.eps).sqrt()
    pack(name, conv.weight * g[:, None, None, None], bn.bias - bn.running_mean * g)

plan = []
for i, s in enumerate(net.stages):
    fused(f's{i}', s[0], s[1])
    for j, b in enumerate(s[3:]):
        fused(f's{i}b{j}a', b.a, b.na); fused(f's{i}b{j}b', b.b, b.nb)
        pack(f's{i}b{j}q', b.squeeze.weight, b.squeeze.bias); pack(f's{i}b{j}e', b.excite.weight, b.excite.bias)
    plan.append({'stride': 1 if i == 0 else 2, 'blocks': len(s) - 3})
pack('embed', net.embed.weight, net.embed.bias); pack('head', net.head.weight, net.head.bias)

z = np.load(D / 'ink.npz'); rng = np.random.default_rng(3); keep, lab = [], []
for k in range(len(classes)):
    i = rng.choice(np.where(z['y_train'] == k)[0], 12); keep.append(z['x_train'][i]); lab += [k] * 12
with torch.no_grad(): mem = net.features(torch.tensor(np.concatenate(keep))[:, None].float() / 255).numpy()
scale = float(mem.max() / 255)
# A few test pictures with PyTorch's own answers, so the JavaScript can be checked against it.
i = rng.choice(np.where(z['s_test'] != 3)[0], 400, replace=False)
with torch.no_grad(): ans = net(torch.tensor(z['x_test'][i])[:, None].float() / 255)
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
(D / 'parity.json').write_text(json.dumps({'x': b64(z['x_test'][i]), 'y': z['y_test'][i].tolist(), 'torch': ans.argmax(1).tolist(), 'logits': ans[:20].tolist()}))
# 16 kinds of symbol it has never seen, for ml/newsymbol.js
nov = [np.where(z['y_novel'] == k)[0] for k in range(len(z['novel']))]; pick = np.concatenate([rng.choice(i, 45, replace=False) for i in nov])
(D / 'novel.json').write_text(json.dumps({'names': [str(n) for n in z['novel']], 'each': 45, 'x': b64(z['x_novel'][pick])}))
fix = Path(__file__).parent.parent / 'scripts/inknet-check.json'
fix.write_text(json.dumps({'x': b64(z['x_test'][i[:60]]), 'torch': ans.argmax(1)[:60].tolist(), 'logits': [[round(v, 3) for v in r] for r in ans[:8].tolist()]}))
OUT.mkdir(parents=True, exist_ok=True); (OUT / 'inknet.bin').write_bytes(blob)
(OUT / 'inknet.json').write_text(json.dumps({'classes': classes, 'plan': plan, 'tensors': tensors, 'memory': {'scale': scale, 'labels': lab, 'x': b64(np.round(mem / scale).astype(np.uint8))}, 'report': json.loads((D / 'report.json').read_text())}, separators=(',', ':')))
print(f'{len(blob) / 1024:.0f} KB of weights, {(OUT / "inknet.json").stat().st_size / 1024:.0f} KB of details')
