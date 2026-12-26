"""裁切標題字型：收集專案內所有中文字，產生 fonts/kuan.woff2。
用法：python tools/font.py 路徑/ChironGoRoundTC[wght].ttf
字型：Chiron GoRound TC（昭源環方），SIL Open Font License 1.1"""
import re, sys, pathlib
from fontTools import subset, ttLib
from fontTools.varLib import instancer
root = pathlib.Path(__file__).resolve().parents[1]
txt = ''.join(p.read_text('utf8') for p in [root / 'index.html', *root.glob('js/**/*.js')])
chars = set(re.findall(r'[\u2010-\u2027\u2190-\u22ff\u3000-\u9fff\uff00-\uffef°×·±]', txt)) | {chr(c) for c in range(32, 127)}
f = ttLib.TTFont(sys.argv[1]); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'palt']; o.notdef_outline = True; o.name_IDs = [0, 1, 2, 13, 14]
s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(f)
f = instancer.instantiateVariableFont(f, {'wght': 700})
out = root / 'fonts/kuan.woff2'; f.flavor = 'woff2'; f.save(out); print(len(chars), '字', out.stat().st_size // 1024, 'KB')
