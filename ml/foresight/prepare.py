"""Turns XES3G5M into one time-ordered answer history per student.

    python ml/foresight/prepare.py RAW_DIR OUT_DIR

XES3G5M (Liu et al., NeurIPS 2023, MIT licence): real answers to maths questions
from 18,066 students, with the time of each. RAW_DIR holds train.parquet,
test.parquet and concept.parquet. The published test students stay test students.
"""
import sys
from collections import defaultdict
from pathlib import Path
import numpy as np, pyarrow.parquet as pq

R, OUT = Path(sys.argv[1]), Path(sys.argv[2])

def histories(name):
    t = pq.read_table(R / f'{name}.parquet', columns=['fold', 'uid', 'concepts', 'responses', 'timestamps', 'is_repeat']).to_pydict()
    h, fold = defaultdict(list), {}
    for i, u in enumerate(t['uid']):
        fold[u] = t['fold'][i]
        for c, r, s, again in zip(t['concepts'][i], t['responses'][i], t['timestamps'][i], t['is_repeat'][i]):
            if s > 0 and r in (0, 1) and again != 1: h[u].append((s, c, r))  # a question counts once, under its first topic
    for u in h: h[u].sort(key=lambda e: e[0])
    return h, fold

# Related topics: grouped by the meaning of their names (the dataset's own text embeddings),
# standing in for the units of a course (90) and its larger parts (12).
def groups(e, k):
    e = e / (np.linalg.norm(e, axis=1, keepdims=True) + 1e-9); rng = np.random.default_rng(1); c = e[rng.choice(len(e), k, replace=False)]
    for _ in range(40):
        a = (e @ c.T).argmax(1)
        c = np.stack([e[a == j].mean(0) if (a == j).any() else e[rng.integers(len(e))] for j in range(k)]); c /= np.linalg.norm(c, axis=1, keepdims=True) + 1e-9
    return a, c

names = np.array(pq.read_table(R / 'concept.parquet').to_pydict()['embeddings'], np.float32); names -= names.mean(0)
unit, middle = groups(names, 90); part, _ = groups(middle, 12); out = {}
(tr, fold), (te, _) = histories('train'), histories('test')
assert not set(tr) & set(te)
split = {'train': [h for u, h in tr.items() if fold[u] != 0], 'valid': [h for u, h in tr.items() if fold[u] == 0], 'test': list(te.values())}
for name, hs in split.items():
    hs = [h for h in hs if len(h) >= 40]
    out[f'{name}_at'] = np.cumsum([0] + [len(h) for h in hs])
    flat = [e for h in hs for e in h]
    out[f'{name}_day'] = np.array([e[0] for e in flat], np.float64) / 864e5
    out[f'{name}_topic'] = np.array([e[1] for e in flat], np.int16); out[f'{name}_ok'] = np.array([e[2] for e in flat], np.int8)
    print(name, len(hs), 'students', len(flat), 'answers', round(float(out[f'{name}_ok'].mean()), 3), 'right')
print('topics', len(unit), 'groups', len(set(unit)), 'parts', len(set(part)))
np.savez_compressed(OUT / 'answers.npz', unit=unit, part=part, **out)
