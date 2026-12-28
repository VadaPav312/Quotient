"""Collects drawings by single people the network has never seen, for ml/personal.js.   python ml/writers.py DATA_DIR"""
import base64, collections, csv, json, sys
import numpy as np
from PIL import Image
import prepare as P

rows = list(csv.DictReader(open(P.D / 'hasy/hasy-data-labels.csv')))
writers = sorted({r['user_id'] for r in rows}); P.rng.shuffle(writers); held = set(writers[:len(writers) // 5])  # the same split as prepare.py
by = collections.defaultdict(list)
for r in rows:
    if r['user_id'] in held and r['latex'] in P.HASY: by[r['user_id']].append(r)
out = []
for u, rs in sorted(by.items(), key=lambda t: -len(t[1]))[:40]:
    if len(rs) < 25: continue
    pics = [(P.frame(P.thicken(255 - np.asarray(Image.open(P.D / 'hasy' / r['path']).convert('L')))), P.CLASSES.index(P.HASY[r['latex']])) for r in rs[:240]]
    pics = [p for p in pics if p[0] is not None]
    out.append({'n': len(pics), 'y': [p[1] for p in pics], 'x': base64.b64encode(np.stack([p[0] for p in pics]).astype(np.uint8).tobytes()).decode()})
(P.D / 'writers.json').write_text(json.dumps(out)); print(len(out), 'writers,', [w['n'] for w in out])
