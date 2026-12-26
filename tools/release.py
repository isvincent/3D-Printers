"""更新 sw.js 的快取清單與版本，並打包 dist/3d-printer-principles.zip。
用法：python tools/release.py"""
import hashlib, pathlib, re, zipfile
root = pathlib.Path(__file__).resolve().parents[1]
site = ['index.html', 'manifest.webmanifest', 'css', 'fonts', 'icons', 'js', 'vendor']
skip = {'icons/cover.jpg', 'icons/phone.jpg', 'icons/maskable.svg'}
def walk(n):
    p = root / n
    return sorted(q for q in p.rglob('*') if q.is_file()) if p.is_dir() else [p]
files = [f for n in site for f in walk(n)]
rel = lambda f: f.relative_to(root).as_posix()
cached = [f for f in files if rel(f) not in skip and f.suffix not in {'.txt', '.md'}]
h = hashlib.sha256()
for f in cached: h.update(rel(f).encode()); h.update(f.read_bytes())
ver = h.hexdigest()[:10]; sw = root / 'sw.js'; s = sw.read_text('utf8')
lst = "const FILES = [\n  './',\n" + ''.join(f"  './{rel(f)}',\n" for f in cached) + '];'
s = re.sub(r"const VERSION = '.*?';", f"const VERSION = '{ver}';", s); s = re.sub(r'const FILES = \[.*?\];', lambda m: lst, s, flags=re.S)
sw.write_text(s, 'utf8', newline='\n')
extra = [root / n for n in ('sw.js', 'README.md', 'LICENSE', 'THIRD-PARTY-NOTICES.md', '.nojekyll', '.gitignore', '404.html') if (root / n).exists()] + walk('tools')
out = root / 'dist'; out.mkdir(exist_ok=True); z = out / '3d-printer-principles.zip'
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as a:
    for f in files + extra:
        if '__pycache__' not in f.parts: a.write(f, rel(f))
print('版本', ver, '｜快取', len(cached) + 1, '檔', round(sum(f.stat().st_size for f in cached) / 1e6, 2), 'MB｜', z.name, round(z.stat().st_size / 1e6, 2), 'MB')
