"""Tab 40 (QS vs Tantra, Consolidated Funnel doc) sync for the webinar deck.
usage:
  python3 tools/doc/tab40.py text [N ...]      rewrite the "Tantra transcript" of QS entries N (all if none) from tools/script_build.py
  python3 tools/doc/tab40.py images N [N ...]  re-shoot the slide states mapped to entries N (tools/qs_map.py) and replace their images
Needs: ~/CEO/.secrets/token.json (Google, adi@growthclub.org) read by gapi.py; Playwright in /tmp/node_pw (npm i playwright gsap@3.12.5 there)."""
import json, os, re, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE); sys.path.insert(0, ROOT + '/tools')
import gapi
from qs_map import M
D = '1p7-I7hMaHE3uJYw1oKz8VsJdpBwPi4hjzuZ_hgOnx-Q'; TAB = 't.lidyvc3busf8'
GSAP = '/tmp/node_pw/node_modules/gsap/dist/gsap.min.js'

def body():
    d = gapi.call(f'https://docs.googleapis.com/v1/documents/{D}?includeTabsContent=true')
    def find(tabs):
        for t in tabs:
            if t['tabProperties']['tabId'] == TAB: return t
            r = find(t.get('childTabs', []))
            if r: return r
    b = find(d['tabs'])['documentTab']['body']['content']
    P = [(el['startIndex'], el['endIndex'], ''.join(e.get('textRun', {}).get('content', '') for e in el['paragraph']['elements']), [e['inlineObjectElement']['inlineObjectId'] for e in el['paragraph']['elements'] if 'inlineObjectElement' in e]) for el in b if el.get('paragraph')]
    slides = [(i, int(re.match(r'Slide (\d+): ', t).group(1))) for i, (s, e, t, o) in enumerate(P) if re.match(r'Slide (\d+): ', t) and s > 8000]
    return P, slides

def text(nums):
    import script_build as SB
    P, slides = body(); reqs = []
    for k, (i, n) in reversed(list(enumerate(slides))):
        if nums and n not in nums: continue
        j = slides[k + 1][0] if k + 1 < len(slides) else None
        heads = [h for h in range(i, j or len(P)) if P[h][2].startswith('Tantra transcript')]
        t = SB.entry_text(n)
        if not heads or not t: continue
        hs, he, ht, _ = P[heads[-1]]; nxt = P[j][0] if j is not None else P[-1][1]
        lab = 'Tantra transcript (updated 19 Nov, from your edit)' if 'your edit' in ht else 'Tantra transcript (updated 19 Nov)'
        if nxt - 1 > he: reqs.append({'deleteContentRange': {'range': {'startIndex': he, 'endIndex': nxt - 1, 'tabId': TAB}}})
        reqs += [{'insertText': {'location': {'index': he, 'tabId': TAB}, 'text': t.replace('\n\n', '\n')}},
                 {'deleteContentRange': {'range': {'startIndex': hs, 'endIndex': he - 1, 'tabId': TAB}}},
                 {'insertText': {'location': {'index': hs, 'tabId': TAB}, 'text': lab}}]
    for a in range(0, len(reqs), 200):
        gapi.call(f'https://docs.googleapis.com/v1/documents/{D}:batchUpdate', {'requests': reqs[a:a + 200]})
    print('text updated', len(reqs) // 3, 'entries')

def images(nums):
    out = tempfile.mkdtemp(); states = sorted({s for n in nums for s in M[n]})
    json.dump(states, open(out + '/list.json', 'w'))
    subprocess.run(['node', HERE + '/shoot_states.js', ROOT + '/deck', out, GSAP, out + '/list.json'], check=True, env=dict(os.environ, NODE_PATH='/tmp/node_pw/node_modules'))
    P, slides = body(); todo = {}
    for k, (i, n) in enumerate(slides):
        if n not in nums: continue
        j = slides[k + 1][0] if k + 1 < len(slides) else len(P)
        h = [x for x in range(i, j) if P[x][2].startswith('Tantra slide')]
        if not h: continue
        ids = []
        for x in range(h[0] + 1, j):
            ids += P[x][3]
            if len(ids) >= len(M[n]): break
        todo[n] = ids[:len(M[n])]
    up = {}
    for sid, st in states:
        f = f'{out}/{sid}-{st}.jpg'; fid = gapi.upload(f, 'deck-' + os.path.basename(f))
        gapi.call(f'https://www.googleapis.com/drive/v3/files/{fid}/permissions', {'role': 'reader', 'type': 'anyone'}); up[(sid, st)] = fid
    reqs = [{'replaceImage': {'imageObjectId': oid, 'uri': f'https://drive.google.com/uc?export=download&id={up[s]}', 'imageReplaceMethod': 'CENTER_CROP', 'tabId': TAB}}
            for n in todo for s, oid in zip(M[n], todo[n])]
    for a in range(0, len(reqs), 20):
        gapi.call(f'https://docs.googleapis.com/v1/documents/{D}:batchUpdate', {'requests': reqs[a:a + 20]})
    for fid in up.values():
        gapi.call(f'https://www.googleapis.com/drive/v3/files/{fid}', {'trashed': True}, method='PATCH')
    print('images replaced', len(reqs))

if __name__ == '__main__':
    cmd, nums = sys.argv[1], [int(x) for x in sys.argv[2:]]
    text(nums) if cmd == 'text' else images(nums)
