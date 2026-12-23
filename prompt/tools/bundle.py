"""Build a reproducible submission from committed files, independent of checkout times."""
import argparse
import hashlib
import re
import subprocess
from pathlib import Path
from zipfile import ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
FIXED = {
    'AGENTS.md', 'PROMPT.md', 'voice/README.md', 'voice/cues.json',
    'testing/README.md', 'testing/brief.test.cjs', 'testing/fixture.html',
    'testing/production.cjs', 'testing/run.cjs', 'testing/unit.test.cjs', 'testing/walk.cjs',
}


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def inputs(commit):
    """Only the fixed packet and its 20 uniquely numbered original PNGs may leave."""
    prompt = git('show', commit + ':PROMPT.md').decode()
    plates = re.findall(r'!\[.*?\]\(([^)]+)\)', prompt)
    ids = []
    for path in plates:
        match = re.fullmatch(r'references/[a-z]+/(\d\d)-[A-Za-z-]+\.png', path)
        if not match:
            raise ValueError(f'Unexpected submission image {path}')
        ids.append(int(match[1]))
    if sorted(ids) != list(range(1, 21)):
        raise ValueError('Expected plates 01 to 20 exactly once')
    names = FIXED | set(plates)
    listing = git('ls-tree', '-r', commit, '--', *sorted(names)).decode().splitlines()
    regular = {line.split('\t', 1)[1] for line in listing if line.startswith('100644 blob ')}
    if regular != names:
        raise ValueError(f'Missing or non-regular inputs {regular ^ names}')
    return sorted(names)


def build(destination):
    commit = git('rev-parse', 'HEAD').decode().strip()
    version = git('show', commit + ':VERSION').decode().strip()
    if not re.fullmatch(r'0\.4\.(0|[1-9]\d*)', version):
        raise ValueError('Invalid draft version')
    names = inputs(commit)
    destination.mkdir(parents=True, exist_ok=True)
    archive = destination / f'One-Shot-{version}.zip'
    # Store already compressed artwork as is. Fixed dates, order and modes make
    # the digest identical on the hosted runner and the promotion workstation.
    with ZipFile(archive, 'w') as bundle:
        bundle.comment = commit.encode('ascii')
        for path in names:
            entry = ZipInfo(path)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            bundle.writestr(entry, git('show', f'{commit}:{path}'))
    with ZipFile(archive) as bundle:
        if bundle.namelist() != names or bundle.testzip() is not None:
            raise ValueError('Submission failed ZIP verification')
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    print(f'{archive.name} • {len(names)} files • SHA-256 {digest}', flush=True)
    return archive, digest


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path, nargs='?', default=ROOT.parent)
    build(parser.parse_args().directory)
