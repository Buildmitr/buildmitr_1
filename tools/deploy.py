#!/usr/bin/env python3
"""Publish BuildMitr to https://buildmitr.github.io/buildmitr_1 - only after you confirm.

    python tools/deploy.py

1. brings in the other session's changes (git fetch + merge origin/main), stops if they clash
2. checks every script for syntax errors
3. shows what will go live and asks you to type DEPLOY
4. pushes main and the gh-pages site
The Apps Script server (Code.gs) is published separately in the Apps Script editor."""
import glob, os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
def run(*c, check=True):
    r = subprocess.run(c, capture_output=True, text=True)
    if check and r.returncode: sys.exit('Stopped: %s\n%s%s' % (' '.join(c), r.stdout, r.stderr))
    return r.stdout.strip()

if run('git', 'rev-parse', '--abbrev-ref', 'HEAD') != 'main':
    sys.exit('Stopped: you are on branch "%s". Switch to main first (git checkout main).' % run('git', 'rev-parse', '--abbrev-ref', 'HEAD'))
if run('git', 'status', '--porcelain'):
    print(run('git', 'status', '--short'))
    sys.exit('Stopped: there are changes not committed yet. Commit them first (git add -A && git commit -m "...").')
print('Checking for changes from the other session...')
run('git', 'fetch', '-q', 'origin')
behind, = [int(x) for x in run('git', 'rev-list', '--count', 'HEAD..origin/main').split()]
if behind:
    print('  %d new commit(s) on origin/main - merging them in' % behind)
    r = subprocess.run(['git', 'merge', '--no-edit', 'origin/main'], capture_output=True, text=True)
    if r.returncode:
        subprocess.run(['git', 'merge', '--abort'])
        sys.exit('Stopped: the other session changed the same lines. Nothing was published - sort out the merge first.\n' + r.stdout + r.stderr)
    # merged code gets a new build number, so phones load it instead of an older copy with the same number
    rb = subprocess.run([sys.executable, 'tools/rebuild.py'], capture_output=True, text=True)
    if rb.returncode == 0:
        run('git', 'add', '-A'); run('git', 'commit', '-q', '-m', 'New build number after merging the other session\'s changes')
        print('  ' + rb.stdout.strip())
ahead = run('git', 'log', '--oneline', 'origin/main..HEAD')
if not ahead:
    sys.exit('Nothing new to publish - the live site already has everything.')

node = shutil.which('node')
if node:
    files = ['app.js', 'sw.js', 'config.js'] + sorted(glob.glob('packs/*/*.js'))
    bad = []
    for f in files:
        r = subprocess.run([node, '-e', "new Function(require('fs').readFileSync(process.argv[1],'utf8'))", f], capture_output=True, text=True)
        if r.returncode: bad.append(f + ': ' + (r.stderr.strip().splitlines() or ['?'])[-1])
    if bad: sys.exit('Stopped: syntax errors\n  ' + '\n  '.join(bad))
    print('Scripts checked: %d files OK' % len(files))
else:
    print('(Node.js not found - syntax check skipped)')
build = re.search(r"const BM_BUILD='([0-9a-f]{12})'", open('app.js', encoding='utf-8').read())
live = re.search(r"const BM_BUILD='([0-9a-f]{12})'", run('git', 'show', 'origin/main:app.js'))
if build and live and build.group(1) == live.group(1) and run('git', 'diff', '--name-only', 'origin/main..HEAD', '--', 'app.js', 'index.html', 'packs'):
    sys.exit('Stopped: the app changed but the build number did not - phones would keep the old version.\nRun: python tools/rebuild.py, commit, then deploy again.')

print('\nThese changes will go LIVE for everyone:\n')
print('  ' + ahead.replace('\n', '\n  '))
print('\nSite: https://buildmitr.github.io/buildmitr_1   build %s' % (build.group(1) if build else '?'))
try:
    ans = input('\nType DEPLOY to publish (anything else cancels): ').strip()
except (EOFError, KeyboardInterrupt):
    ans = ''
if ans != 'DEPLOY':
    sys.exit('Cancelled - nothing was published.')
run('git', 'push', '-q', 'origin', 'HEAD:main')
run('git', 'push', '-q', '-f', 'origin', 'HEAD:gh-pages')
print('Published. GitHub Pages updates in about 1 minute; phones pick up the new version the next time the app opens.')
