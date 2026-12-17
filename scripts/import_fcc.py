"""Build src/data/fcc-catalogue.json from a freeCodeCamp clone.

Usage: python3 -I scripts/import_fcc.py <path-to-freeCodeCamp> src/data/fcc-catalogue.json

Only needs curriculum/structure and client/i18n/locales/english/intro.json
(a sparse checkout is enough). Content: freeCodeCamp curriculum, BSD-3-Clause.
"""
import html, json, math, re, sys
from pathlib import Path

SUPERBLOCKS = {
    # superblock: (topic shown in the site, base level 0..2)
    'responsive-web-design-v9': ('Responsive Web Design', 0),
    'javascript-v9': ('JavaScript', 0),
    'front-end-development-libraries-v9': ('Front-End Libraries', 1),
    'python-v9': ('Python', 0),
    'relational-databases-v9': ('Bases de données relationnelles', 1),
    'back-end-development-and-apis-v9': ('Back-End et API', 1),
    'data-analysis-with-python': ('Analyse de données (Python)', 1),
    'machine-learning-with-python': ('Machine Learning (Python)', 2),
    'information-security': ('Sécurité informatique', 2),
}
LEVELS = ['Débutant', 'Intermédiaire', 'Avancé']
SKIP = ('quiz', 'review', 'exam')
KIND = {'lecture': 'cours', 'workshop': 'atelier', 'lab': 'lab', 'cert-project': 'projet', 'learn': 'cours', 'practice': 'atelier', 'warm-up': 'atelier'}
MINUTES = {'cours': 6, 'atelier': 3, 'lab': 45, 'projet': 120}


def clean(text):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', text))).strip()


def block_order(sb):
    data = json.loads(sb.read_text())
    if 'blocks' in data:
        return [(b, None, None) for b in data['blocks']]
    out = []
    for ch in data.get('chapters', []):
        for mod in ch.get('modules', []):
            out += [(b, ch['dashedName'], mod['dashedName']) for b in mod.get('blocks', [])]
    return out


def main(root, dest):
    root = Path(root)
    intro = json.loads((root / 'client/i18n/locales/english/intro.json').read_text())
    items = []
    for sb, (topic, base) in SUPERBLOCKS.items():
        meta = intro[sb]
        order = [x for x in block_order(root / f'curriculum/structure/superblocks/{sb}.json') if not x[0].startswith(SKIP)]
        for pos, (block, chapter, module) in enumerate(order):
            path = root / f'curriculum/structure/blocks/{block}.json'
            if not path.exists():
                continue
            b = json.loads(path.read_text())
            label = b.get('blockLabel') or ('projet' if b.get('blockLayout') == 'project-list' else 'lecture')
            if label in SKIP:
                continue
            kind = 'projet' if block.endswith('projects') else KIND.get(label, 'cours')
            info = meta.get('blocks', {}).get(block, {})
            title = clean(info.get('title') or block.replace('-', ' ').capitalize())
            desc = ' '.join(clean(p) for p in info.get('intro', []) if p)[:320] or title
            steps = len(b.get('challengeOrder', []))
            level = min(2, base + (1 if pos > len(order) * 0.6 else 0))
            tags = [t for t in {
                (b.get('helpCategory') or '').lower(),
                meta.get('modules', {}).get(module or '', '').lower(),
                meta.get('chapters', {}).get(chapter or '', '').lower(),
            } if t and len(t) < 40]
            items.append({
                'id': block,
                'title': title,
                'description': desc,
                'topic': topic,
                'level': LEVELS[level],
                'kind': kind,
                'duration': max(5, min(600, steps * MINUTES[kind] if kind in ('cours', 'atelier') else MINUTES[kind])),
                'tags': sorted(tags),
                'steps': steps,
                # Pas de données d'audience publiques : popularité estimée, décroissante dans le parcours.
                'views': round(1000 * math.exp(-2.2 * pos / max(1, len(order))) * (1.2 - 0.25 * base)),
                'url': f'https://www.freecodecamp.org/learn/{sb}/',
            })
    Path(dest).write_text(json.dumps(items, ensure_ascii=False, indent=0))
    print(f'{len(items)} ressources -> {dest}')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
