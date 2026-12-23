"""Render the three reading copies from PROMPT.md with existing local fonts and tools."""
from functools import lru_cache
from html import escape
from io import BytesIO
from pathlib import Path
import os
import re
import tempfile
from struct import unpack

import fitz
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'documentation'
FONTS = Path(os.environ.get('RAIN_FONT_DIR', '/usr/share/fonts/truetype'))
for family, file in {
    'text': 'liberation/LiberationSerif-Regular.ttf',
    'title': 'liberation/LiberationSerif-Bold.ttf',
    'label': 'liberation/LiberationSans-Bold.ttf',
    'mono': 'dejavu/DejaVuSansMono.ttf',
}.items():
    pdfmetrics.registerFont(TTFont(family, str(FONTS / file)))

INK, TEAL, CLAY, PAPER = '#192F39', '#146659', '#AA4028', '#FAF7EF'
W, H, X, TOP, ROOM = 600, 840, 52, 760, 692
WIDTH = W - 2 * X
SOURCE = (ROOT / 'PROMPT.md').read_text(encoding='utf-8')
chapters = {}
for chapter in SOURCE.split('\n## ')[1:]:
    header, body = chapter.split('\n', 1)
    number, name = header.split(' / ', 1)
    chapters[number] = (name, body.strip())


def blocks(text):
    """The prompt uses one paragraph per line and unbroken fenced examples."""
    for i, part in enumerate(text.split('```')):
        if i % 2:
            yield 'code', part.split('\n', 1)[1].rstrip('\n')
            continue
        for line in part.splitlines():
            if line.startswith('### '):
                yield 'heading', line[4:]
            elif line.startswith('!['):
                yield 'image', line.split('](')[1][:-1]
            elif line.strip():
                yield 'text', line


def style_block(kind, val, scale):
    if kind == 'image':
        with (ROOT / val).open('rb') as png:
            png.seek(16)
            w, h = unpack('>II', png.read(8))
        height = min(360, WIDTH*h/w)
        return height + 13, kind, val
    if kind == 'code':
        lines = val.splitlines()
        widest = max(pdfmetrics.stringWidth(s, 'mono', 1) for s in lines)
        size = min(9.4 * scale, (WIDTH - 22) / widest)
        return 27 + len(lines) * size * 1.24, kind, (size, lines)
    swatches = re.findall(r'#[A-F0-9]{6}', val) if val.startswith('#') else []
    font, size, lead, color, gap = ('text', 12.45, 16, INK, 10)
    if kind == 'title':
        font, size, lead, color, gap = ('title', 28, 31, INK, 16)
    if kind == 'heading':
        font, size, lead, color, gap = ('title', 17.5, 21, CLAY, 8)
    style = ParagraphStyle('p', fontName=font, fontSize=size*scale, leading=lead*scale,
                           textColor=HexColor(color), allowWidows=0)
    marked = escape(val)
    if kind == 'text':
        marked = re.sub(r'^(- \d{3}–\d{3} •|[IV]+[1-5] /|\d{2} /|\d{2}\. )',
                        rf'<font name="label" size="{10*scale}" color="{TEAL}">\1</font>', marked)
    para = Paragraph(marked, style)
    height = para.wrap(WIDTH, ROOM)[1]
    return height + gap*scale + (22 if swatches else 0), kind, (para, height, swatches)


def paginate(items):
    """Minimize gaps across a chapter without stranding headings or splitting examples."""
    @lru_cache(None)
    def best(i):
        if i == len(items):
            return 0, []
        cost, ends, used = float('inf'), [], 0
        for j in range(i, len(items)):
            h, kind, _ = items[j]
            used += h
            if used > ROOM:
                break
            if kind in ('title', 'heading'):
                continue
            later, remaining = best(j + 1)
            penalty = 0.45 if j + 1 == len(items) else 1
            score = 1 + penalty*((ROOM-used)/ROOM)**2 + later
            if score < cost:
                cost, ends = score, [j+1] + remaining
        return cost, ends

    prev = 0
    for last in best(0)[1]:
        yield items[prev:last]
        prev = last
    if prev != len(items):
        raise ValueError('A block is taller than one page')


def pages(number, name, body):
    if number in ('01A', '04', '04A', '14A'):
        intro, *parts = body.split('### ')
        for index, part in enumerate(parts):
            heading, text = part.split('\n', 1)
            raw = []
            if not index:
                raw.extend(blocks(intro))
            raw.append(('heading', heading))
            raw.extend(blocks(text))
            for percent in range(100, 74, -1):
                items = [style_block(k, v, percent / 100) for k, v in raw]
                if sum(b[0] for b in items) <= ROOM:
                    yield items
                    break
            else:
                yield from paginate(items)
    else:
        raw = [('title', name), *blocks(body)]
        items = [style_block(k, v, 1) for k, v in raw]
        yield from paginate(items)


def draw(c, items, number, name, page, placements):
    def label(x, y, s, color=TEAL, size=9):
        c.setFont('label', size)
        c.setFillColor(HexColor(color))
        c.drawString(x, y, s)

    c.setFillColor(HexColor(PAPER))
    c.rect(0, 0, W, H, fill=1, stroke=0)
    c.setStrokeColor(HexColor('#C6C7BA'))
    c.setLineWidth(.65)
    for y in [53, 782]:
        c.line(X, y, W-X, y)
    label(X, 797, 'T H E   R A I N   S T O P S   H E R E')
    label(W-X-90, 797, 'P R O M P T    /    ' + number, CLAY)
    label(X, 32, name.upper(), size=8.4)
    label(W-X-18, 32, f'{page:03d}', CLAY)
    y = TOP
    for h, kind, data in items:
        if kind == 'image':
            placements.append((page-1, data, fitz.Rect(X, H-y, W-X, H-y+h-13)))
        elif kind == 'code':
            size, lines = data
            c.setFillColor(HexColor('#E5ECE6'))
            c.rect(X, y-h+10, WIDTH, h-10, fill=1, stroke=0)
            c.setFillColor(HexColor(INK))
            c.setFont('mono', size)
            for i, line in enumerate(lines):
                c.drawString(X+11, y-7-size*(1+1.24*i), line)
        else:
            para, height, colors = data
            for i, color in enumerate(colors):
                c.setFillColor(HexColor(color))
                w = WIDTH/len(colors)
                c.rect(X+i*w, y-14, w-1, 14, fill=1, stroke=0)
            para.drawOn(c, X, y-height-(22 if colors else 0))
        y -= h
    c.showPage()


def render(filename, selection, full=False):
    stream, images, toc, links = BytesIO(), [], [], []
    c = Canvas(stream, pagesize=(W, H), invariant=1)
    page = 3 if full else 1
    for number in selection:
        name, body = chapters[number]
        toc.append([1, number + ' / ' + name, page])
        for items in pages(number, name, body):
            for _, kind, data in items:
                if kind == 'heading':
                    toc.append([2, data[0].getPlainText(), page])
            draw(c, items, number, name, page, images)
            page += 1
    if full:
        # Draw the contents page last, then insert it between the cover and text.
        draw_index(c, [entry for entry in toc if entry[0] == 1], links)
    c.save()
    output = fitz.open()
    with fitz.open(stream=stream.getvalue(), filetype='pdf') as body:
        if full:
            with fitz.open(ROOT / 'tools/cover.pdf') as cover:
                output.insert_pdf(cover)
            output.insert_pdf(body, from_page=len(body)-1, to_page=len(body)-1)
        output.insert_pdf(body, to_page=len(body)-1-int(full))
    for index, path, box in images:
        output[index].insert_image(box, filename=str(ROOT / path), keep_proportion=True)
    for rect, destination in links:
        output[1].insert_link(dict(kind=fitz.LINK_GOTO, **{'from': rect},
                                   page=destination-1, to=fitz.Point(0, 0)))
    # The illustrated book stays small enough for the handoff. Source plates remain PNG.
    if images and hasattr(output, 'rewrite_images'):
        output.rewrite_images(quality=95)
    output.set_toc(toc)
    output.set_metadata({'title': 'The Rain Stops Here / ' +
                         ('The Stationkeeper Edition' if full else chapters[selection[0]][0])})
    with tempfile.TemporaryDirectory(dir=OUT) as temp:
        dest = Path(temp) / filename
        output.save(dest, garbage=4, deflate=True)
        output.close()
        with fitz.open(dest) as result:
            if len(result) != page-1 or (full and len(result[1].get_links()) != len(chapters)):
                raise ValueError((len(result), page-1, len(result[1].get_links()), len(chapters)))
            print(f'{filename}: {len(result)} pages, {len(images)} illustrations')
        dest.replace(OUT / filename)


def draw_index(c, headings, links):
    c.setFillColor(HexColor(PAPER))
    c.rect(0, 0, W, H, stroke=0, fill=1)
    c.setFillColor(HexColor(TEAL))
    c.setFont('label', 10)
    c.drawString(X, 786, 'T H E   S T A T I O N K E E P E R   E D I T I O N')
    c.setFillColor(HexColor(INK))
    c.setFont('title', 36)
    c.drawString(X, 733, 'The Rain Stops Here')
    c.setFont('text', 14)
    c.drawString(X, 707, 'A single implementation prompt for Three.js')
    for i, (_, header, page) in enumerate(headings):
        y = 662 - i*27
        number, name = header.split(' / ', 1)
        c.setFillColor(HexColor(CLAY))
        c.setFont('mono', 10)
        c.drawString(X, y, number)
        c.drawRightString(W-X, y, f'{page:03d}')
        c.setFillColor(HexColor(TEAL if number.endswith('A') else INK))
        c.setFont('title' if number.endswith('A') else 'text', 13.5)
        c.drawString(X+44, y, name)
        links.append((fitz.Rect(X, H-y-16, W-X, H-y+6), page))
    c.showPage()


if __name__ == '__main__':
    render('complete-book.pdf', list(chapters), full=True)
    render('controls.pdf', ['14A'])
    render('tool-guide.pdf', ['01A'])
    (OUT / 'tool-guide.md').write_text('## 01A / ' + '\n\n'.join(chapters['01A']) + '\n',
                                       encoding='utf-8')
