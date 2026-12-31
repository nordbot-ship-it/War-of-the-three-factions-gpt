"""Rebuild the portraits.   python build.py all   |   python build.py marauder

Scripts and inputs are copied into work/<name>/ and run there, so the sources are never overwritten.
The finished picture is copied to out/.
"""
import os, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
J = lambda *p: os.path.join(ROOT, *p)

# name: (files to stage {source: name in work folder}, scripts in order, output file)
JOBS = {
    'dark':     ({}, ['make.py'], 'my_character_dark.png'),
    'ascended': ({}, ['make.py'], 'my_character_ascended.png'),
    'wolf':     ({'inputs/wolf_original.png': 'wolf_original.png', 'inputs/lower_body_art.png': 'lower_body_art.png'},
                 ['make.py'], 'white_wolf_centered.png'),
    'texas':    ({'inputs/orig.png': 'orig.png', 'mask.py': 'mask.py', 'male.py': 'male.py'},
                 ['step1_hair.py', 'step2_outfit.py'], 'cellinia_texas.png'),
    'marauder': ({'inputs/orig.png': 'orig.png'}, ['make.py'], 'Huntvar_Marauder.png'),
    'holo':     ({}, ['make.py'], 'Holo-William.png'),
}

def build(name):
    stage, scripts, out = JOBS[name]
    src, work = J('images', name), J('work', name)
    shutil.rmtree(work, ignore_errors=True); os.makedirs(work); os.makedirs(J('out'), exist_ok=True)
    for f in os.listdir(J('kit')):
        if os.path.isfile(J('kit', f)): shutil.copy(J('kit', f), work)
    for a, b in stage.items(): shutil.copy(os.path.join(src, a), os.path.join(work, b))
    for i, s in enumerate(scripts):
        shutil.copy(os.path.join(src, s), work)
        print('[%s] running %s' % (name, s), flush=True)
        subprocess.run([sys.executable, s], cwd=work, check=True)
        if name == 'texas' and i == 0:       # step 2 works on the picture step 1 made
            shutil.copy(os.path.join(work, 'cellinia_texas.png'), os.path.join(work, 'base.png'))
            shutil.copy(os.path.join(work, 'cellinia_texas.png'), J('out', 'cellinia_texas_step1.png'))
    shutil.copy(os.path.join(work, out), J('out', out))
    print('[%s] done -> out/%s' % (name, out))

if __name__ == '__main__':
    names = sys.argv[1:] or ['all']
    for n in (list(JOBS) if names == ['all'] else names):
        if n not in JOBS: sys.exit('unknown name %r. choose from: all %s' % (n, ' '.join(JOBS)))
        build(n)
