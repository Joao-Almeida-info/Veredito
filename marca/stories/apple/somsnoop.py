import sys; sys.path.insert(0, '/tmp/claude-0/-home-claude/1ff3acf9-461e-589a-aaba-f725bb9132d0/scratchpad/reels')
from kit import Trilha
BT, DROP = .6525, 5.87
tr = Trilha(18.0, 92, 7)
for n in range(16):
    tr.add(tr.tick(.07), DROP + n*BT)
B3 = DROP + 12*BT
for k in range(3): tr.add(tr.pop(650, .09), B3 + k*BT)
tr.add(tr.ding(.12), DROP + 16*BT + .6)
tr.salva('/tmp/claude-0/-home-claude/1ff3acf9-461e-589a-aaba-f725bb9132d0/scratchpad/apple/sfx-snoop.wav')
