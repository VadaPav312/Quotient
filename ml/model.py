"""InkNet: a small residual network with squeeze-and-excitation attention."""
import torch
from torch import nn


class Block(nn.Module):
    def __init__(self, c, attend=True):
        super().__init__()
        self.a, self.na = nn.Conv2d(c, c, 3, padding=1, bias=False), nn.BatchNorm2d(c)
        self.b, self.nb = nn.Conv2d(c, c, 3, padding=1, bias=False), nn.BatchNorm2d(c)
        self.squeeze, self.excite = (nn.Linear(c, c // 4), nn.Linear(c // 4, c)) if attend else (None, None)

    def forward(self, x):
        y = self.nb(self.b(torch.relu(self.na(self.a(x)))))
        if self.squeeze is not None:  # which channels matter for this symbol?
            y = y * torch.sigmoid(self.excite(torch.relu(self.squeeze(y.mean((2, 3))))))[:, :, None, None]
        return torch.relu(x + y)


class InkNet(nn.Module):
    def __init__(self, classes, widths=(24, 48, 96), blocks=(2, 3, 4), embed=128):
        super().__init__()
        stages, before = [], 1
        for i, (w, n) in enumerate(zip(widths, blocks)):
            stages.append(nn.Sequential(nn.Conv2d(before, w, 3, stride=1 if i == 0 else 2, padding=1, bias=False), nn.BatchNorm2d(w), nn.ReLU(), *[Block(w) for _ in range(n)]))
            before = w
        self.stages = nn.ModuleList(stages)
        self.embed, self.head = nn.Linear(before, embed), nn.Linear(embed, classes)
        self.drop = nn.Dropout(0.25)

    def features(self, x):
        for s in self.stages: x = s(x)
        return x.mean((2, 3))

    def forward(self, x):
        return self.head(self.drop(torch.relu(self.embed(self.features(x)))))
