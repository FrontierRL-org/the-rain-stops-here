"""Offline rehearsal of the GitHub checks and the tag-only game handoff."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import unittest
from unittest.mock import patch
from zipfile import ZipFile

import bundle
import promote


class DeliveryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = TemporaryDirectory()
        cls.addClassCleanup(cls.temp.cleanup)
        cls.folder = Path(cls.temp.name)
        cls.head = bundle.git('rev-parse', 'HEAD').decode().strip()
        cls.archive, cls.digest = bundle.build(cls.folder)

    def test_reproducible_packet(self):
        other, digest = bundle.build(self.folder / 'second')
        self.assertEqual(digest, self.digest)
        with ZipFile(other) as packet:
            self.assertEqual(packet.comment.decode(), self.head)
            self.assertEqual(len(packet.namelist()), 31)
            self.assertEqual(set(packet.namelist()), set(bundle.inputs(self.head)))

    def test_refuse_wrong_or_unverified_builds(self):
        run = dict(id=17, head_branch='main', head_sha=self.head, event='push',
                   conclusion='success', html_url='verified')
        artifact = dict(name=self.archive.name, expired=False, digest='sha256:' + self.digest)
        for change, asset, allowed in [
                ({}, {}, True), ({'event':'pull_request'}, {}, False),
                ({'head_sha':'other'}, {}, False), ({'head_branch':'other'}, {}, False),
                ({'conclusion':None}, {}, False), ({'conclusion':'failure'}, {}, False),
                ({}, {'name':'another.zip'}, False), ({}, {'expired':True}, False),
                ({}, {'digest':'wrong'}, False)]:
            responses = [{'workflow_runs':[run | change]}, {'artifacts':[artifact | asset]}]
            with self.subTest(change=change, asset=asset), patch('promote.api', side_effect=responses):
                args = self.head, self.archive.name, self.digest
                if allowed:
                    self.assertEqual(promote.approved_run(*args), 'verified')
                else:
                    with self.assertRaises(SystemExit):
                        promote.approved_run(*args)

    def test_tag_only_and_no_overwrite(self):
        target = self.folder / 'game.git'
        subprocess.run(['git', 'init', '-q', '--bare', '--initial-branch=main',
                        '--object-format=sha1', target], check=True)

        def repo(*args):
            return subprocess.check_output(['git', *args], cwd=target).decode().strip()

        def deliver():
            with TemporaryDirectory() as folder:
                return promote.publish(Path(folder), self.archive, self.head, 'brief-test', str(target))

        first = deliver()
        self.assertEqual(first, deliver())
        self.assertEqual(repo('for-each-ref', '--format=%(refname)'), 'refs/tags/brief-test')
        self.assertEqual(repo('rev-list', '--count', first), '1')
        self.assertEqual(repo('ls-tree', '-r', '--name-only', first).splitlines(),
                         bundle.inputs(self.head))
        # Deliberately place a different object in the disposable remote.
        other = repo('rev-parse', first + '^{tree}')
        repo('update-ref', 'refs/tags/brief-test', other)
        with self.assertRaises(SystemExit):
            deliver()
        self.assertEqual(repo('rev-parse', 'brief-test'), other)


if __name__ == '__main__':
    unittest.main()
