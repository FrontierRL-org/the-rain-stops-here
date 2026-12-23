"""Validate the current experiment inputs without installing packages."""
from pathlib import Path
import csv, json, re

root = Path(__file__).resolve().parents[1]
def read(name):
    return (root / name).read_text(encoding='utf-8-sig')

def check(valid, description):
    if not valid:
        raise SystemExit(description)

v = read('VERSION').strip()
check(re.fullmatch(r'0\.4\.(0|[1-9][0-9]*)', v), 'Unexpected draft counter')
check(read('CHANGELOG.md').splitlines()[2] == '## '+v, 'Revision log mismatch')
prompt = read('PROMPT.md')
paths = re.findall(r'!\[.*?\]\(([^)]+)\)', prompt)
images = {p.relative_to(root).as_posix() for p in (root/'references').glob('*/*.png')}
check(len(paths) == len(images) == 20 and set(paths) == images, 'Check all twenty references')
check(sum(p.startswith('references/controls/') for p in paths)==5, 'Expected five controls')
readme = read('README.md')
check(sorted(Path(p).name[:2] for p in paths) == [f'{n:02}' for n in range(1,21)],
      'Expected unique plate numbers 01 to 20')
for path in paths:
    check((root/path).read_bytes()[:8] == b'\x89PNG\r\n\x1a\n', path)
    preview = f'documentation/previews/{Path(path).name[:2]}.webp'
    check(readme.count(preview) == 1 and readme.count(path) == 1 and
          (f']({preview})]({path})' in readme or f'href="{path}"><img src="{preview}"' in readme),
          f'README needs a linked preview of {path}')
    check((root/preview).read_bytes()[8:12] == b'WEBP', preview)
for doc in ('README.md', 'AGENTS.md', 'testing/README.md', 'voice/README.md',
            'evaluation/risks.md', 'evaluation/acceptance-tests.md'):
    for rel in re.findall(r'(?:\]\(|(?:href|src)=")([^)"\s]+)', read(doc)):
        if not rel.startswith(('https://', '#')):
            check((root/doc).parent.joinpath(rel.split('#')[0]).exists(), f'{doc} broken link {rel}')
for name in ('brief.test.cjs','unit.test.cjs','walk.cjs','run.cjs','fixture.html','production.cjs'):
    check((root/'testing'/name).is_file(), f'Missing test kit file {name}')

# These checks exercise the specification itself. Only the resulting game can test play.
sections = re.split(r'^## (\d\dA?) / ', prompt, flags=re.M)
expected_sections = [f'{n:02}{suffix}' for n in range(1, 20)
                     for suffix in (('', 'A') if n in (1, 4, 14) else ('',))]
check(sections[1::2] == expected_sections, 'Chapter IDs missing, duplicated or out of order')
check(all(f'**{n}**' in read('AGENTS.md') for n in expected_sections), 'Incomplete chapter map')
chapter = dict(zip(sections[1::2], sections[2::2]))
guide = '## 01A / ' + chapter['01A'].rstrip() + '\n'
check(read('documentation/tool-guide.md') == guide, 'Refresh the tool manual')
check(len(re.findall(r'^### Pass [IV]+ • ', chapter['03'], re.M)) == 5, 'Five visual passes')
check(len(re.findall(r'^#[0-9A-F]{6}(?: / #[0-9A-F]{6}){5}\.', chapter['04'], re.M)) == 7,
      'Expected six ordered palette entries for each of seven regions')
check(len(re.findall(r'^- .*? • .*? / ', chapter['10'], re.M)) == 16, 'Sixteen crop records')
check(re.findall(r'^- Set ([A-Z])\.', chapter['13'], re.M) == list('ABCDEFGH'),
      'Incomplete generator acceptance suite')
check(prompt.count('\n```') % 2 == 0, 'Unbalanced example fences')
for code in re.findall(r'^```python\n(.*?)^```', guide, re.M | re.S):
    compile(code, '<tool guide>', 'exec')
json.loads(re.search(r'<script type="importmap">(.*?)</script>', guide, re.S)[1])

beats = re.findall(r'^([IV]+\d+) / ', chapter['08'], re.M)
check(beats == [f'{thread}{stage}' for thread in ('I', 'II', 'III', 'IV', 'V')
                for stage in range(1, 6)], 'Expected five ordered scenes in each thread')
references = set(re.findall(r'\b[IV]+\d+\b', prompt))
check(not references.difference(beats), f'Unknown story IDs {references.difference(beats)}')
budgets = re.findall(r'^- .*? • (\d+) minutes\.', chapter['07'], re.M)
check(len(budgets) == 9 and sum(map(int, budgets)) == 240, 'Four-hour pacing target')
check(re.findall(r'^(\d+)\. ', chapter['18'], re.M) == [f'{i:02}' for i in range(1, 73)],
      'Expected 72 sequential brass tickets')
check(re.findall(r'^(\d+) / ', chapter['19'], re.M) == [f'{i:02}' for i in range(1, 11)],
      'Expected ten scripted journeys')

timings = [(int(a), int(b)) for a, b in re.findall(r'^- (\d{3})–(\d{3}) • ', chapter['16'], re.M)]
check(len(timings) == 36, 'Expected 36 timed shots')
cursor = 0
for start, stop in timings:
    check(start == cursor and stop > start, f'Film discontinuity at {cursor}s')
    cursor = stop
check((25, 28) in timings and (335, 350) in timings and cursor * 24 == 8400
      and cursor * 48000 == 16_800_000, 'Check cold open, title, coda and master lengths')
voices = json.loads(read('voice/cues.json'))
lines = re.findall(r'^- Cue • ([\d.]+)–([\d.]+) • (\S+) • (.+)$', chapter['16'], re.M)
check(len(lines) == len(voices) == 4 and len({v['id'] for v in voices}) == 4, 'Check the film voices')
for cue, (start, stop, event, line) in zip(voices, lines):
    a, b = cue['inFrame'], cue['outFrame']
    check(a == float(start)*24 and b == float(stop)*24 and
          any(x*24 <= a < b <= y*24 for x,y in timings), f'Voice outside shot {event}')
    check(cue['event'] == event and cue['actor'] in line and cue['text'] in line and
          cue['text'] in read('voice/README.md'), f'Check recording script {event}')
    check(cue['file'] is None and cue['credit'] is None and cue['exportApproved'] is False,
          f'Keep production recordings and approvals separate from the brief for {event}')
tags = [line for line in chapter['17'].splitlines() if line.startswith('#') and not line.startswith('##')]
check(tags and all(line.split()[-1] == '#TheRainStopsHere' and
                   line.casefold().count('#therainstopshere') == 1 for line in tags),
      'Generated example must end with the unique game tag')

music = json.loads(read('soundtrack/catalog.json'))
csvrows = list(csv.DictReader(read('soundtrack/production.csv').splitlines()))
book = read('soundtrack/suno-prompts.md')
check(len(csvrows) == len(music) == 250, 'Expected 250 music cues')
for i,(a,b) in enumerate(zip(music,csvrows), 1):
    check(a['id'] == b['id'] == f'{i:03}' and a['prompt'] == b['prompt']
          and a['prompt'] in book, f'Music mismatch at {i}')
for first, last, category in [
        (1, 49, 'Regional exploration'), (50, 73, 'Home and settlement'),
        (74, 94, 'Weather'), (95, 119, 'Relationships'), (120, 154, 'Narrative'),
        (155, 174, 'Danger'), (175, 190, 'Discoveries'), (191, 200, 'Festivals'),
        (201, 235, 'Film'), (236, 250, 'Titles and special')]:
    check(all(a['category'] == category for a in music[first-1:last]),
          f'Check the cue ID range for {category}')
print(f'Draft {v} verified. 22 sections, 20 illustrated links, 25 scenes, 240 planned minutes, '
      '36 shots / 8,400 frames, 4 voice cues, 72 tickets, 10 journeys, tool manual and 250 music briefs.')
