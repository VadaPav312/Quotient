"""Trains InkNet.   python ml/train.py DATA_DIR [epochs] [continue] [symbols]"""
import json, math, sys, time
from pathlib import Path
import numpy as np, torch
import torch.nn.functional as F
from model import InkNet

D, EPOCHS = Path(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 24
dev = 'mps' if torch.backends.mps.is_available() else 'cuda' if torch.cuda.is_available() else 'cpu'
torch.manual_seed(1); np.random.seed(1)
z = np.load(D / 'ink.npz')
classes = [str(c) for c in z['classes']]
x, y = torch.tensor(z['x_train'])[:, None], torch.tensor(z['y_train']).long()
xt, yt, st = torch.tensor(z['x_test'])[:, None], torch.tensor(z['y_test']).long(), z['s_test']


def augment(b):
    """Tilt, stretch, shift, and thicker or thinner pens. Different every epoch."""
    n = len(b); r = lambda s: (torch.rand(n, device=dev) * 2 - 1) * s
    a, sx, sy, sh = r(.22), 1 + r(.14), 1 + r(.14), r(.2)
    m = torch.stack([torch.stack([a.cos() * sx, -a.sin() + sh, r(.09)], 1), torch.stack([a.sin(), a.cos() * sy, r(.09)], 1)], 1)
    b = F.grid_sample(b, F.affine_grid(m, b.shape, align_corners=False), align_corners=False)
    pen = torch.rand(n, 1, 1, 1, device=dev)
    thick, thin = F.max_pool2d(b, 3, 1, 1), -F.max_pool2d(-b, 2, 1, 1)[:, :, :32, :32]
    b = torch.where(pen < .22, .5 * b + .5 * thick, torch.where(pen > .85, .5 * b + .5 * thin, b))
    return (b * (1 + r(.15)[:, None, None, None])).clamp(0, 1)


@torch.no_grad()
def test(net):
    net.eval()
    p = torch.cat([net(xt[i:i + 1024].to(dev).float() / 255).argmax(1).cpu() for i in range(0, len(xt), 1024)])
    return (p == yt).numpy(), p.numpy()


if __name__ == '__main__':
    net = InkNet(len(classes)).to(dev)
    print(f'{sum(p.numel() for p in net.parameters()):,} parameters, {len(x):,} training images, {dev}', flush=True)
    # Rare symbols are drawn more often, so 100 plus signs count next to 3,500 sevens.
    w = (1 / torch.bincount(y).float() ** .6)[y]
    if 'symbols' in sys.argv: w = w * (1 + 3 * torch.tensor(z['s_train'] == 0).float())  # last round: more of HASYv2, the only real maths symbols
    B, steps = 512, len(x) // 512
    opt = torch.optim.AdamW(net.parameters(), 3e-3, weight_decay=.02)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, 4e-3, total_steps=EPOCHS * steps, pct_start=.2)
    log = []; t0 = time.time()
    if 'continue' in sys.argv:  # carry on from the last run, with smaller steps
        ck = torch.load(D / 'inknet.pt', map_location=dev); net.load_state_dict(ck['net']); log = ck['log']
        sched = torch.optim.lr_scheduler.OneCycleLR(opt, 1.2e-3, total_steps=EPOCHS * steps, pct_start=.1)
    for e in range(EPOCHS):
        net.train(); order = torch.multinomial(w, steps * B, replacement=True); total = 0.
        for i in range(steps):
            j = order[i * B:(i + 1) * B]
            loss = F.cross_entropy(net(augment(x[j].to(dev).float() / 255)), y[j].to(dev), label_smoothing=.05)
            opt.zero_grad(); loss.backward(); opt.step(); sched.step()
            if i % 20 == 0: total += loss.item()
        ok, _ = test(net)
        log.append({'epoch': len(log) + 1, 'loss': round(total / math.ceil(steps / 20), 4), 'test': round(float(ok[st != 3].mean()), 4)})
        print(log[-1], f'{time.time() - t0:.0f}s', flush=True)
        torch.save({'net': net.state_dict(), 'classes': classes, 'log': log}, D / 'inknet.pt')
    ok, p = test(net)
    names = ['HASYv2, unseen writers', 'MNIST test digits', 'EMNIST test letters', 'drawn brackets']
    report = {'parameters': sum(q.numel() for q in net.parameters()), 'train_images': len(x), 'test_images': int((st != 3).sum()), 'accuracy': round(float(ok[st != 3].mean()), 4),
              'by_source': {n: [round(float(ok[st == k].mean()), 4), int((st == k).sum())] for k, n in enumerate(names)}, 'log': log}
    miss = {}
    for a, b in zip(yt.numpy()[~ok], p[~ok]): miss[f'{classes[a]}→{classes[b]}'] = miss.get(f'{classes[a]}→{classes[b]}', 0) + 1
    report['top_confusions'] = sorted(miss.items(), key=lambda t: -t[1])[:12]
    (D / 'report.json').write_text(json.dumps(report, indent=1)); print(json.dumps({k: v for k, v in report.items() if k != 'log'}, indent=1))
