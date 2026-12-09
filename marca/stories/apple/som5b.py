import sys; sys.path.insert(0, '/tmp/claude-0/-home-claude/1ff3acf9-461e-589a-aaba-f725bb9132d0/scratchpad/reels')
from kit import Trilha
tr = Trilha(12.8, 100, 5)
tr.add(tr.whoosh(.6, .25), .3); tr.add(tr.ding(.25), 1.6)
tr.add(tr.whoosh(.5, .35), 2.3); tr.add(tr.whoosh(.5, .35), 4.9)
tr.add(tr.whoosh(.6, .35), 7.45)
tr.add(tr.impact(.5), 8.6); tr.add(tr.impact(.75), 9.05); tr.add(tr.pop(700, .2), 9.55)
tr.add(tr.whoosh(.8, .2), 11.2); tr.add(tr.ding(.3), 11.5)
tr.salva('/tmp/claude-0/-home-claude/1ff3acf9-461e-589a-aaba-f725bb9132d0/scratchpad/apple/som5b.wav')
