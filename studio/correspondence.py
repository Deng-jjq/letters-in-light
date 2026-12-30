"""Typeset the same letter used by the reading view in the physical folio.
This runs only inside an unsaved Blender copy of the two return takes.
"""
import json, random
from pathlib import Path
from math import sin, cos
from core import D, C, text
import folio

def typeset():
    leaf = D.objects['Facing page letter']
    flap = D.objects['Facing page return']
    paragraphs = json.loads(Path(__file__).with_name('letter.json').read_text(encoding='utf8'))
    lines = []
    for para in paragraphs:
        if lines:
            lines.append('')
        lines.extend(para)
    assert len(lines) == 9 and max(map(len, lines)) <= 17
    pen = random.Random(174)
    def change(root, choose):
        old = [o for o in root.children if o.name.startswith('Brush') and choose(o.location)]
        print('Replacing in-memory lettering', root.name, len(old), flush=True)
        if not old:
            raise ValueError('Source lettering no longer found')
        ink = old[0].data.materials[0]
        for o in old:
            o.hide_render = True
        return ink
    black = change(leaf, lambda p:p.y < 65)
    red = change(flap, lambda p:p.y < -55)
    def write(root, words, x, y, size, angle, ink):
        for i,char in enumerate(words):
            if char.isspace():
                continue
            t = i*size*.90
            offset = pen.uniform(-.19,.21)+.157*sin(i*.64)
            text(root, 'Pen on cotton', char, ink,
                 (x+t*cos(angle),y+offset+t*sin(angle),.077),
                 size*pen.uniform(.972,1.024), 'STXINGKA.TTF',
                 (0,0,angle+pen.uniform(-.054,.054)))
    for j,line in enumerate(lines):
        write(leaf,line,16.35+.72*(j%3),53-13.53*j,7.18,.004*sin(j),black)
    write(flap,'听 一 听',-84,-65,8.32,.008,red)
    C.view_layer.update()
    # The new glyphs become individual, bendable meshes on the verso.
    folio.freeze(leaf)
    folio.freeze(flap)
    print('Bound letter, seven lines and an envelope', flush=True)
