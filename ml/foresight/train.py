"""Trains Foresight and compares it with simpler ways of guessing.

    python ml/foresight/train.py DATA_DIR [steps]

Each example stops a real student's history at a random moment ("now") and asks
how they did on questions up to 90 days later. The students it is scored on are
never trained on. Most later questions are on brand-new topics, but the job here
is topics already practised, so those are asked about more often. One in
twenty examples uses the dataset's 90 broader groups as topics, for variety.
"""
import json, sys, time
from pathlib import Path
import numpy as np, torch
import torch.nn.functional as F
sys.path.insert(0, str(Path(__file__).parent))
from model import Foresight

D, STEPS = Path(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 6000
PAST, ASK, AHEAD = 128, 32, 90
z = np.load(D / 'answers.npz'); unit = z['unit'].astype(np.int64); part = z['part'].astype(np.int64)
data = {s: {k: z[f'{s}_{k}'] for k in ('at', 'day', 'topic', 'ok')} for s in ('train', 'valid', 'test')}
dev = 'mps' if torch.backends.mps.is_available() else 'cpu'

def batch(s, n, rng, who=None, full=False, broad=None, ASK=ASK):
    d = data[s]; who = rng.integers(len(d['at']) - 1, size=n) if who is None else who; n = len(who)
    ok, tp = np.zeros((n, PAST), np.int64), np.full((n, PAST), -1, np.int64); ago, pad = np.zeros((n, PAST), np.float32), np.ones((n, PAST), bool)
    qt, qo, qa, qm = np.zeros((n, ASK), np.int64), np.zeros((n, ASK), np.float32), np.zeros((n, ASK), np.float32), np.zeros((n, ASK), bool)
    seen = np.zeros((n, ASK, 5), np.float32)  # for the simpler methods, from the whole history: answers and right ones on the topic, the same overall, days since
    wide = rng.random(n) < 0.05 if broad is None else np.full(n, broad)
    for i, u in enumerate(who):
        a, b = d['at'][u], d['at'][u + 1]; days = d['day'][a:b]
        cut = int(rng.integers(8, b - a - 4)); now = days[cut - 1]
        lo = max(0, cut - (PAST if full or rng.random() < 0.7 else int(rng.integers(8, PAST)))); m = cut - lo  # short histories too, like a new account
        ok[i, :m], tp[i, :m], ago[i, :m], pad[i, :m] = d['ok'][a + lo:a + cut], d['topic'][a + lo:a + cut], now - days[lo:cut], False
        f = np.arange(cut, min(np.searchsorted(days, now + AHEAD), b - a))
        f = f[days[f] > now]                                   # nothing from the same sitting
        if len(f) > ASK:
            t = d['topic'][a:b]; t = unit[t] if wide[i] else t; w = np.where(np.isin(t[f], t[:cut]), 12.0, 1.0)
            f = np.sort(rng.choice(f, ASK, replace=False, p=w / w.sum()))
        k = len(f); qt[i, :k], qo[i, :k], qa[i, :k], qm[i, :k] = d['topic'][a + f], d['ok'][a + f], days[f] - now, True
        if full:
            t, o = d['topic'][a:a + cut], d['ok'][a:a + cut]; t, qi = (unit[t], unit[qt[i]]) if wide[i] else (t, qt[i])
            for j in range(k): e = t == qi[j]; w = np.flatnonzero(e); seen[i, j] = len(w), o[e].sum(), cut, o.sum(), now - days[w[-1]] if len(w) else 400
    w, gone = wide[:, None], tp < 0; tu, qu = np.where(w, part[unit[tp]], unit[tp]), np.where(w, part[unit[qt]], unit[qt])
    tp, tu, qt = np.where(gone, -1, np.where(w, unit[tp], tp)), np.where(gone, -1, tu), np.where(w, unit[qt], qt)
    T = lambda v: torch.tensor(v, device=dev)
    return (T(ok), T(tp), T(tu), T(ago), T(pad), T(qt), T(qu), T(qa)), T(qo), T(qm), seen

def auc(y, p):
    o = np.argsort(p, kind='stable'); r = np.empty(len(p)); r[o] = np.arange(1, len(p) + 1)
    _, inv, cnt = np.unique(p, return_inverse=True, return_counts=True); r = (np.bincount(inv, r) / cnt)[inv]
    n = y.sum(); return float((r[y == 1].sum() - n * (n + 1) / 2) / (n * (len(y) - n)))

def simple(e):
    """What the site did before: the share right on this topic, leaning on the overall share when there are few answers."""
    return (e[..., 1] + 2 * e[..., 3] / e[..., 2]) / (e[..., 0] + 2)
def facts(share, n, all_, since, ahead): return np.stack([share, np.log1p(n), all_, np.log1p(since), np.log1p(ahead), share * np.log1p(n), all_ ** 2, share ** 2], -1)
def logistic(r):
    """A fairer rival: logistic regression on the same facts, fitted on training students."""
    X = torch.tensor(r['facts'], dtype=torch.float64); mu, sd = X.mean(0), X.std(0); X = (X - mu) / sd; y = torch.tensor(r['y']); w = torch.zeros(X.shape[1] + 1, dtype=torch.float64, requires_grad=True)
    opt = torch.optim.LBFGS([w], max_iter=100)
    def f(): opt.zero_grad(); l = F.binary_cross_entropy_with_logits(X @ w[1:] + w[0], y); l.backward(); return l
    opt.step(f); w = w.detach()
    return lambda q: ((torch.tensor(q['facts'], dtype=torch.float64) - mu) / sd @ w[1:] + w[0]).numpy()

@torch.no_grad()
def collect(net, s, rounds=1, seed=5, limit=None, broad=False):
    if net: net.eval()
    rng, out = np.random.default_rng(seed), []
    for _ in range(rounds):
        who = np.arange(len(data[s]['at']) - 1)[:limit]
        for w in np.array_split(who, max(1, len(who) // 256)):
            x, y, m, e = batch(s, 0, rng, w, True, broad, 96); m = m.cpu().numpy(); b = simple(np.where(m[..., None], e, 1)); ahead = x[7].cpu().numpy()
            p = torch.sigmoid(net(*x)).cpu().numpy() if net else b
            out.append({'y': y.cpu().numpy()[m].astype(np.float64), 'p': p[m], 'b': b[m], 'n': e[..., 0][m], 'ahead': ahead[m], 'who': np.broadcast_to(w[:, None], m.shape)[m], 'topic': x[5].cpu().numpy()[m], 'facts': facts(b, e[..., 0], e[..., 3] / np.maximum(e[..., 2], 1), e[..., 4], ahead)[m]})
    return {k: np.concatenate([o[k] for o in out]) for k in out[0]}

def flagged(r, k=2):
    """The real job: pick each student's k topics to work on. How often were they wrong on those later?"""
    r = {a: v[r['n'] >= 3] for a, v in r.items()}
    ways = {'foresight': r['p'], 'logistic': r['l'], 'share right': r['b'], 'any topic': np.random.default_rng(0).random(len(r['y']))}; hit = {a: [] for a in ways}
    for u in np.unique(r['who']):
        i = r['who'] == u; ts = np.unique(r['topic'][i])
        if len(ts) < 2 * k: continue
        rows = [i & (r['topic'] == t) for t in ts]
        for a, v in ways.items(): hit[a].append(np.mean([1 - r['y'][j].mean() for j in sorted(rows, key=lambda j: v[j].mean())[:k]]))
    return {**{a: round(float(np.mean(v)), 4) for a, v in hit.items()}, 'students': len(hit['foresight'])}

def record(r):
    """Past share right on the topic (5+ answers) → what really happened later, and what each method said."""
    out, n = [], r['n']; past = (r['b'] * (n + 2) - 2 * r['facts'][:, 2]) / n
    for lo, hi in ((0, .34), (.34, .6), (.6, .8), (.8, .99), (.99, 1.1)):
        i = (n >= 5) & (past >= lo) & (past < hi); out.append([lo, *(round(float(r[k][i].mean()), 3) for k in ('y', 'p')), int(i.sum())])
    return out

if __name__ == '__main__':
    torch.manual_seed(0); net = Foresight().to(dev); rng = np.random.default_rng(0)
    print(sum(p.numel() for p in net.parameters()), 'parameters', dev, flush=True)
    opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=0.01); plan = torch.optim.lr_scheduler.OneCycleLR(opt, 3e-3, STEPS + 1, pct_start=0.1)
    best, t0, run = 0, time.time(), []
    for step in range(1, STEPS + 1):
        net.train(); x, y, m, _ = batch('train', 192, rng); loss = F.binary_cross_entropy_with_logits(net(*x)[m], y[m])
        opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1); opt.step(); plan.step(); run.append(loss.detach())
        if step % 250 == 0 or step == STEPS:
            v = collect(net, 'valid', limit=1500); v = {k: q[v['n'] >= 3] for k, q in v.items()}; a = auc(v['y'], v['p']); print({'step': step, 'loss': round(float(torch.stack(run).mean()), 4), 'valid': round(a, 4), 'share right': round(auc(v['y'], v['b']), 4)}, f'{time.time() - t0:.0f}s', flush=True); run = []
            if a > best: best = a; torch.save(net.state_dict(), D / 'foresight.pt')
    net.load_state_dict(torch.load(D / 'foresight.pt')); rival = logistic({k: q[u['n'] >= 3] for k, q in u.items()}) if (u := collect(None, 'train', limit=6000)) else None; r = collect(net, 'test', 3); r = {k: q[r['n'] >= 3] for k, q in r.items()}; r['l'] = rival(r)
    
    cal = [(round(float(r['p'][i].mean()), 3), round(float(r['y'][i].mean()), 3), int(i.sum())) for lo in np.arange(0, 1, 0.1) if (i := (r['p'] >= lo) & (r['p'] < lo + 0.1)).sum() > 100]
    s = lambda i: {**{a: round(auc(r['y'][i], r[k][i]), 4) for a, k in (('foresight', 'p'), ('logistic', 'l'), ('share right', 'b'))}, 'answers': int(i.sum())}
    rep = {'parameters': sum(p.numel() for p in net.parameters()), 'train_students': len(data['train']['at']) - 1, 'train_answers': len(data['train']['ok']), 'test_students': len(data['test']['at']) - 1,
           'practised': s(r['y'] >= 0), 'month_or_more_ahead': s(r['ahead'] >= 30), 'two_topics': flagged(r), 'wrong_overall': round(float(1 - r['y'].mean()), 4), 'calibration': cal, 'by_record': record(r)}
    (D / 'report.json').write_text(json.dumps(rep, indent=1)); print(json.dumps(rep), flush=True)
