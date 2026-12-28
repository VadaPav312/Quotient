"""Packs a trained Foresight for the browser.   python ml/foresight/export.py DATA_DIR

Writes public/assets/model/foresight.bin (8-bit weights) and foresight.json, plus
real test histories with PyTorch's own answers so the JavaScript can be checked.
"""
import json, sys
from pathlib import Path
import numpy as np, torch
sys.path.insert(0, str(Path(__file__).parent))
import train as T
from model import Foresight

D, ROOT = Path(sys.argv[1]), Path(__file__).parent.parent.parent
net = Foresight(); net.load_state_dict(torch.load(D / 'foresight.pt', map_location='cpu')); net.eval()
blob, tensors = bytearray(), {}
for name, w in net.state_dict().items():
    w = w.numpy()
    while len(blob) % 4: blob.append(0)
    small = w.ndim < 2 or 'norm' in name
    tensors[name] = {'shape': list(w.shape), 'at': len(blob), **({'exact': 1} if small else {})}
    if small: blob.extend(w.astype(np.float32).tobytes()); continue
    s = np.abs(w).max(1) / 127 + 1e-12; blob.extend(s.astype(np.float32).tobytes()); q = np.round(w / s[:, None]).astype(np.int8); blob.extend(q.tobytes())
    net.state_dict()[name].copy_(torch.tensor(q * s[:, None]))  # compare against the packed weights, not the originals
rep = json.loads((D / 'report.json').read_text())
(ROOT / 'public/assets/model/foresight.bin').write_bytes(blob)
(ROOT / 'public/assets/model/foresight.json').write_text(json.dumps({'heads': 4, 'past': len(net.past), 'ask': len(net.ask), 'tensors': tensors, 'report': rep}, separators=(',', ':')))
T.dev = 'cpu'; x, _, m, _ = T.batch('test', 0, np.random.default_rng(9), np.arange(6), True, False)
with torch.no_grad(): p = torch.sigmoid(net(*x))
ok, tp, un, ago, pad, qt, qu, qa = x; cases = []
for i in range(6):
    k, q = ~pad[i], m[i]
    cases.append({'past': [[int(a), int(b), int(c), round(float(d), 4)] for a, b, c, d in zip(ok[i][k], tp[i][k], un[i][k], ago[i][k])], 'ask': [[int(a), int(b), round(float(c), 4)] for a, b, c in zip(qt[i][q], qu[i][q], qa[i][q])], 'torch': [round(float(v), 4) for v in p[i][q]]})
(ROOT / 'scripts/foresight-check.json').write_text(json.dumps(cases, separators=(',', ':')))
print(f'{len(blob) / 1024:.0f} KB')
