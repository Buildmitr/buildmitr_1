#!/usr/bin/env python3
"""New build number after editing app.js / index.html / packs/<build>/*.js directly.
Gives the edited files a new build id (so phones and the Windows app load the new version),
keeps the previous packs folder for anyone still on the old version, and drops older ones."""
import hashlib, os, re, shutil, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(R)
cur = re.search(r"const BM_BUILD='([0-9a-f]{12})'", open('app.js', encoding='utf-8').read()).group(1)
h = hashlib.sha256()
import glob
for f in ['app.js', 'index.html', 'sw.js'] + sorted(glob.glob('dcheck*.js')) + ['qn.js', 'crm.js', 'pres.js', 'pres-draw.js', 'phone.js'] + sorted('packs/%s/%s' % (cur, x) for x in os.listdir('packs/' + cur)):
    h.update(open(f, 'rb').read().replace(cur.encode(), b''))
new = h.hexdigest()[:12]
if new == cur: sys.exit('nothing changed')
files = ['app.js', 'index.html', 'sw.js'] + ['packs/%s/%s' % (cur, x) for x in os.listdir('packs/' + cur)]
for f in files:
    s = open(f, encoding='utf-8').read()
    open(f, 'w', encoding='utf-8').write(s.replace(cur, new))
os.rename('packs/' + cur, 'packs/' + new)
# the version that is live now (on origin/main) keeps its pages exactly as published, for phones still on it;
# a build that was never published (several local rounds) is simply replaced
live = re.search(r"const BM_BUILD='([0-9a-f]{12})'", subprocess.run(['git', 'show', 'origin/main:app.js'], capture_output=True, text=True, check=True).stdout).group(1)
subprocess.run(['git', 'checkout', 'origin/main', '--', 'packs/' + live], check=True)
for d in os.listdir('packs'):
    if d not in (live, new): subprocess.run(['git', 'rm', '-rq', '--ignore-unmatch', 'packs/' + d], check=True); shutil.rmtree('packs/' + d, ignore_errors=True)
print('build', cur, '->', new)
