"""Foresight: a small transformer that forecasts how a student will do on a topic, weeks ahead.

It never sees topic names. Each past answer is only: right or wrong, how long
ago, and whether it was the same topic, a related one or another one. That is
what lets it learn from one school's topics and work on ours.

The forecast has two parts. A plain linear part reads the record on the topic
itself, so 2 out of 10 always counts for a lot. The transformer reads the whole
history and moves that estimate, by a limited amount.
"""
import torch
from torch import nn
import torch.nn.functional as F

SAME, NEAR, OTHER = 0, 1, 2
lg = lambda days: torch.log1p(days.clamp(min=0) * 24) / 8  # time on a log scale: an hour matters today, not last month


class Attend(nn.Module):
    """Attention that also knows how two answers are related and how much time is between them."""
    def __init__(self, d, heads):
        super().__init__()
        self.h, self.d = heads, d
        self.q, self.k, self.v, self.o = (nn.Linear(d, d) for _ in range(4))
        self.rel = nn.Parameter(torch.zeros(heads, 3))        # how much each relation counts, per head
        self.fade = nn.Parameter(torch.linspace(-2, 1, heads))  # each head learns its own forgetting speed
        self.kind = nn.Parameter(torch.randn(3, d) * 0.02)    # what each relation adds to the message

    def forward(self, x, m, rel, gap, hide):
        B, T, S = x.shape[0], x.shape[1], m.shape[1]; cut = lambda t, n: t.view(B, n, self.h, -1).transpose(1, 2)
        a = cut(self.q(x), T) @ cut(self.k(m), S).transpose(-1, -2) / (self.d // self.h) ** 0.5
        a = a + self.rel[:, rel].permute(1, 0, 2, 3) - F.softplus(self.fade)[None, :, None, None] * gap[:, None] * 4
        w = a.masked_fill(hide[:, None], -1e9).softmax(-1)
        y = (w @ cut(self.v(m), S)).transpose(1, 2).reshape(B, T, self.d)
        share = torch.stack([(w * (rel == r)[:, None]).sum(-1) for r in range(3)], -1)  # B, heads, T, 3
        kind = self.kind.view(3, self.h, -1).transpose(0, 1)
        return self.o(y + (share @ kind[None]).transpose(1, 2).reshape(B, T, self.d))


class Layer(nn.Module):
    def __init__(self, d, heads):
        super().__init__()
        self.n1, self.n2, self.att, self.f1, self.f2, self.drop = nn.LayerNorm(d), nn.LayerNorm(d), Attend(d, heads), nn.Linear(d, 2 * d), nn.Linear(2 * d, d), nn.Dropout(0.1)

    def forward(self, x, m, rel, gap, hide):
        n = self.n1(x)
        x = x + self.drop(self.att(n, n if m is None else m, rel, gap, hide))
        return x + self.drop(self.f2(F.relu(self.f1(self.n2(x)))))


class Foresight(nn.Module):
    def __init__(self, d=64, heads=4, deep=3, ask=2):
        super().__init__()
        self.answer, self.when, self.query = nn.Embedding(2, d), nn.Linear(1, d), nn.Linear(8, d)
        self.past, self.ask = nn.ModuleList(Layer(d, heads) for _ in range(deep)), nn.ModuleList(Layer(d, heads) for _ in range(ask))
        self.mid, self.norm, self.out = nn.LayerNorm(d), nn.LayerNorm(d), nn.Linear(d, 1)
        self.plain = nn.Linear(8, 1)

    @staticmethod
    def relate(ta, ua, tb, ub):
        r = torch.full((*ta.shape, tb.shape[1]), OTHER, device=ta.device)
        r[ua[:, :, None] == ub[:, None]] = NEAR; r[ta[:, :, None] == tb[:, None]] = SAME
        return r

    def forward(self, ok, topic, unit, ago, pad, qt, qu, ahead):
        """ok, topic, unit, ago (days before now), pad: past answers. qt, qu, ahead: topics to forecast, days from now."""
        x = self.answer(ok) + self.when(lg(ago)[..., None])
        rel, gap = self.relate(topic, unit, topic, unit), lg((ago[:, :, None] - ago[:, None]).abs())
        hide = pad[:, None].expand(-1, ok.shape[1], -1)
        for l in self.past: x = l(x, None, rel, gap, hide)
        m, rel = self.mid(x), self.relate(qt, qu, topic, unit)
        live, right = (~pad)[:, None].float(), ok[:, None].float()
        tally = lambda w: ((w * right).sum(-1) + 1.5) / (w.sum(-1) + 2)  # share right, pulled toward 75% when there's little to go on
        same, near = live * (rel == SAME), live * (rel != OTHER)
        last = torch.where(same > 0, ago[:, None], torch.tensor(400.0, device=ago.device)).amin(-1)
        n, c = same.sum(-1), (same * right).sum(-1)
        q = torch.stack([lg(ahead), tally(same), torch.log1p(same.sum(-1)) / 4, tally(near), tally(live.expand_as(same)), lg(last + ahead), tally(same) * torch.log1p(n) / 4,
                         torch.log((c + 1.5) / (n - c + 0.5)) - 1.0986], -1)  # the record as log-odds, 0 when there's none
        y, gap, hide = self.query(q), lg(ago[:, None] + ahead[..., None]), pad[:, None].expand(-1, qt.shape[1], -1)
        for l in self.ask: y = l(y, m, rel, gap, hide)
        return self.plain(q)[..., 0] + torch.tanh(self.out(self.norm(y))[..., 0])
