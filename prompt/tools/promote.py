"""Promote the verified Actions submission to an isolated tag in the private game repository."""
import json
import os
import subprocess
import tempfile
from pathlib import Path
from zipfile import ZipFile

from bundle import build
from sync import TARGET, check_target, git, refs, require

GAME = 'StoneCypher/the-rain-stops-here-game'
REMOTE = f'https://github.com/{GAME}.git'


def api(path):
    return json.loads(subprocess.check_output(['gh', 'api', '--hostname', 'github.com', 'repos/' + path]))


def approved_run(head, name, digest):
    response = api(f'{TARGET}/actions/workflows/draft.yml/runs?branch=main&head_sha={head}')
    matches = [r for r in response['workflow_runs'] if r['head_sha'] == head
               and r['event'] in ('push', 'workflow_dispatch') and r['head_branch'] == 'main']
    require(matches and matches[0]['conclusion'] == 'success',
            'Wait for a successful main run of draft.yml on this commit before promotion.')
    run = matches[0]
    artifacts = api(f"{TARGET}/actions/runs/{run['id']}/artifacts")['artifacts']
    require(any(a['name'] == name and not a['expired'] and a.get('digest') == 'sha256:' + digest
                for a in artifacts), 'No live Actions artifact matches the local submission digest.')
    return run['html_url']


def check_game():
    repo = api(GAME)
    require(repo['full_name'] == GAME and repo['visibility'] == 'private' and repo['private']
            and not repo['archived'] and repo['permissions']['push'],
            'Expected the writable private game repository.')


def publish(folder, archive, head, tag, remote):
    # The game uses SHA-1 and the brief uses SHA-256. Create one parentless
    # submission commit, without copying the specification history or any branch.
    env = {**os.environ, 'GIT_TERMINAL_PROMPT': '0', 'GIT_AUTHOR_DATE': git('show', '-s', '--format=%cI', head),
           'GIT_AUTHOR_NAME': 'The Rain Stops Here', 'GIT_COMMITTER_NAME': 'The Rain Stops Here',
           'GIT_AUTHOR_EMAIL': 'noreply@github.com', 'GIT_COMMITTER_EMAIL': 'noreply@github.com'}
    env['GIT_COMMITTER_DATE'] = env['GIT_AUTHOR_DATE']

    def run(*args):
        return subprocess.check_output(['git', '-c', 'credential.helper=',
            '-c', 'credential.helper=!gh auth git-credential', '-c', 'push.followTags=false',
            '-c', 'core.autocrlf=false', *args], cwd=folder, env=env, text=True).strip()

    run('init', '-q', '--object-format=sha1')
    with ZipFile(archive) as packet:
        packet.extractall(folder)
        run('add', '-f', '--', *packet.namelist())
    tree = run('write-tree')
    commit = run('commit-tree', tree, '-m', f'{tag} from {TARGET}@{head}')
    ref = 'refs/tags/' + tag

    def current():
        line = run('ls-remote', '--refs', remote, ref)
        return line.split()[0] if line else None

    prior = current()
    require(prior in (None, commit), f'Existing {tag} differs. Refusing to move it.')
    if not prior:
        run('push', remote, commit + ':' + ref)
    require(current() == commit, 'Could not verify the game handoff tag.')
    return commit


def main():
    check_target()
    head = git('rev-parse', 'HEAD')
    version = git('show', 'HEAD:VERSION')
    ref = 'refs/tags/v' + version
    remote = refs()
    require(remote.get('refs/heads/main') == head and git('rev-parse', ref + '^{commit}') == head
            and remote.get(ref) == git('rev-parse', ref), 'Sync the current tagged draft first.')
    with tempfile.TemporaryDirectory() as work:
        archive, digest = build(Path(work))
        print('Verified', approved_run(head, archive.name, digest), flush=True)
        check_game()
        tag = 'brief-v' + version
        dest = Path(work) / 'submission'
        dest.mkdir()
        commit = publish(dest, archive, head, tag, REMOTE)
        print(f'Verified https://github.com/{GAME}/tree/{tag} at {commit}')


if __name__ == '__main__':
    main()
