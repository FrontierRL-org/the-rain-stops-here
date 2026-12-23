"""Commit one reviewed, staged revision on main and advance the draft counter."""
from pathlib import Path
import argparse, os, re, subprocess, sys
os.chdir(Path(__file__).resolve().parents[1])

def git(*args):
    return subprocess.check_output(['git',*args],text=True).strip()

def require(value, why):
    if not value:
        raise SystemExit(why)

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--local-only', action='store_true', help='Skip private sync for this revision')
parser.add_argument('message')
options = parser.parse_args()
msg = options.message.strip()
require(msg and '\n' not in msg and '\r' not in msg, 'Supply one single-line change summary.')
require(git('branch','--show-current')=='main','Use the main branch.')
staged = git('diff','--cached','--name-only').splitlines()
require(staged and not {'VERSION','CHANGELOG.md'}.intersection(staged),
        'Stage changes first. Leave VERSION and CHANGELOG.md to this script.')
require(not git('diff','--name-only'),'Resolve unstaged edits before saving.')
require(not git('ls-files','--others','--exclude-standard'),'Review untracked files first.')
git('diff','--cached','--check')
subprocess.run([sys.executable,'tools/check.py'],check=True)
ver = Path('VERSION')
log = Path('CHANGELOG.md')
old = ver.read_text().strip()
tags = git('tag','--list','v0.4.*').splitlines()
numbers = [int(t.split('.')[-1]) for t in tags if re.fullmatch(r'v0\.4\.\d+',t)]
require(numbers and max(numbers)==int(old.split('.')[-1]),
        'Local draft tags and version disagree. Reconcile the history first.')
require(git('rev-parse','v'+old+'^{commit}')==git('rev-parse','HEAD'),
        'The current draft tag must point at HEAD.')
new = f'0.4.{max(numbers)+1}'
previous = log.read_text()
ver.write_text(new+'\n')
log.write_text(previous.replace('## '+old, '## '+new+'\n\n'+msg+'\n\n## '+old, 1))
git('add','--','VERSION','CHANGELOG.md')
git('commit','-m',f'Draft {new} — {msg}')
git('tag','-a','v'+new,'-m',f'Draft {new} — {msg}')
print('Saved local draft v'+new,flush=True)
if not options.local_only:
    result = subprocess.run([sys.executable,'tools/sync.py'])
    if result.returncode:
        sys.exit('Draft saved locally. Retry python3 tools/sync.py without incrementing VERSION.')
