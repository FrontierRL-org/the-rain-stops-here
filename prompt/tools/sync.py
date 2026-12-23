"""Synchronize only the reviewed draft and its tags with the designated private repository."""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TARGET = 'StoneCypher/the-rain-stops-here-spec'
URL = f'https://github.com/{TARGET}.git'


def command(*args):
    return subprocess.check_output(args, cwd=ROOT, text=True,
                                    env={**os.environ, 'GIT_TERMINAL_PROMPT': '0'}).strip()


def git(*args):
    return command('git', *args)


def require(ok, reason):
    if not ok:
        raise SystemExit(reason)


def check_target():
    require(git('remote', 'get-url', '--push', '--all', 'origin') == URL,
            'Unexpected push destination. Check origin.')
    info = json.loads(command('gh', 'api', '--hostname', 'github.com', 'repos/' + TARGET))
    require(info.get('full_name') == TARGET and info.get('private') is True
            and info.get('visibility') == 'private' and not info.get('archived')
            and info.get('permissions', {}).get('push') is True,
            'Expected a writable, private StoneCypher specification repository.')


def network(*args):
    return git('-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential',
               '-c', 'push.followTags=false', *args)


def refs():
    lines = network('ls-remote', '--refs', URL, 'refs/heads/main', 'refs/tags/v0.4.*')
    return {name: oid for oid, name in map(str.split, lines.splitlines())}


def main():
    require(git('branch','--show-current') == 'main', 'Switch to main.')
    head = git('rev-parse', 'HEAD')
    version = git('show', 'HEAD:VERSION')
    require(re.fullmatch(r'0\.4\.(0|[1-9]\d*)', version), 'Unknown draft counter.')
    current = 'refs/tags/v' + version
    planned = {'refs/heads/main': head}
    previous = None
    for i in range(int(version.split('.')[-1]) + 1):
        ref = 'refs/tags/v0.4.' + str(i)
        require(git('cat-file','-t',ref) == 'tag', 'Missing annotated draft tag.')
        commit = git('rev-parse',ref+'^{commit}')
        require(git('show',commit+':VERSION') == ref.split('/v')[-1], 'Version and tag mismatch.')
        if previous:
            git('merge-base','--is-ancestor',previous,commit)
        previous = commit
        planned[ref] = git('rev-parse',ref)
    require(previous == head, 'The latest tag must match main.')
    check_target()
    remote = refs()
    for ref, oid in remote.items():
        if ref == 'refs/heads/main':
            git('merge-base','--is-ancestor',oid,head)
        else:
            require(planned.get(ref) == oid, f'Remote tag differs or is newer: {ref}')
    changes = [oid+':'+name for name,oid in planned.items() if remote.get(name) != oid]
    if changes:
        network('push','--atomic', URL, *changes)
    check_target()
    require(refs() == planned, 'Remote verification failed. Check refs before retrying.')
    print(f'Private remote verified at {current}, {head[:12]}.')


if __name__ == '__main__':
    try:
        main()
    except (subprocess.CalledProcessError, FileNotFoundError, json.JSONDecodeError) as error:
        sys.exit(f'Sync incomplete. Your local draft is intact. Check access and remote history. {error}')
