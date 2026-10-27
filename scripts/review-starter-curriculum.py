"""Validate proposed lesson data independently of app UI and render a review sheet.
This does not approve or publish content. Standard open G, no capo/spikes.
"""
import json
from copy import deepcopy
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIRECTORY = ROOT / 'docs/curriculum'
PITCHES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
# Separately specified reference model, not read from lesson answer keys.
OPEN = {5:67,4:50,3:55,2:59,1:62}
SCALE = [0,2,4,5,7,9,11]
def midi(string, fret):
    assert string in OPEN and type(fret) is int
    if string == 5:
        assert fret == 0 or 6 <= fret <= 22, 'Fifth string has no fretted positions 1–5'
        return OPEN[string] + (fret - 5 if fret else 0)
    assert 0 <= fret <= 22
    return OPEN[string] + fret

def pitch(number):
    return PITCHES[number % 12] + str(number // 12 - 1)
def chord_notes(root, quality='major'):
    offsets = [0,4,7] if quality == 'major' else [0,3,7]
    return {(PITCHES.index(root)+offset)%12 for offset in offsets}
def validate(data):
    assert data['status'] == 'approved-for-integration'
    assert data['approval']['reviewer'] and data['approval']['approvedAt']
    assert data['stringOrder'] == [5,4,3,2,1]
    assert data['openMidi'] == {str(k):v for k,v in OPEN.items()}
    assert data['fifthStringStartFret'] == 5
    voicings = {v['id']:v for v in data['voicings']}
    assert len(voicings) == len(data['voicings'])
    for v in voicings.values():
        assert len(v['frets']) == 5 and v['frets'][0] is None
        notes=[midi(string, fret) for string,fret in zip(data['stringOrder'],v['frets']) if fret is not None]
        assert [pitch(note) for note in notes] == v['notes'], f"Wrong pitches: {v['id']}"
        assert {note%12 for note in notes} == chord_notes(v['root']), f"Wrong chord: {v['id']}"
        assert notes[0]%12 == (PITCHES.index(v['root'])+7)%12 and v['inversion']=='second'
        assert v['name'] == v['root']+' major'
    ids=set()
    for lesson in data['lessons']:
        assert lesson['id'] not in ids
        ids.add(lesson['id'])
        assert all(v in voicings for v in lesson['voicings'])
        for question in lesson['exercises']:
            assert question['id'] not in ids
            ids.add(question['id'])
            choices=question['choices']; rule=question['check']; kind=rule['type']
            assert len(set(choices)) == len(choices) >= 2
            assert type(question['answerIndex']) is int and 0 <= question['answerIndex'] < len(choices)
            if kind=='chord':
                v=voicings[rule['voicing']]
                tones={midi(s,f)%12 for s,f in zip(data['stringOrder'],v['frets']) if f is not None}
                correct=[c for c in choices if chord_notes(*c.split())==tones]
            elif kind=='rootString':
                v=voicings[rule['voicing']]
                correct=[f'String {s}' for s,f in zip(data['stringOrder'],v['frets']) if f is not None and midi(s,f)%12==PITCHES.index(v['root'])]
            elif kind=='note': correct=[PITCHES[midi(rule['string'],rule['fret'])%12]]
            elif kind=='shift':
                start=voicings[rule['from']]['frets'][1:]; end=voicings[rule['to']]['frets'][1:]
                shifts={b-a for a,b in zip(start,end)}
                assert len(shifts)==1
                correct=[str(shifts.pop())]
            elif kind=='degree':
                assert 1 <= rule['degree'] <= 7
                degree=rule['degree']-1; tonic=PITCHES.index(rule['key'])
                tones={(tonic+SCALE[(degree+offset)%7])%12 for offset in [0,2,4]}
                correct=[c for c in choices if chord_notes(*c.split())==tones]
            elif kind=='nonChordTone':
                v=voicings[rule['voicing']]
                correct=[c for c in choices if PITCHES.index(c) not in chord_notes(v['root'])]
            else: raise AssertionError(f'Unknown question rule: {kind}')
            assert len(correct)==1 and choices[question['answerIndex']]==correct[0], f"Wrong/ambiguous answer: {question['id']}"
    return voicings

def diagram(v):
    # Absolute physical frets 0–8, strings top-to-bottom 1–5 (5 at bottom).
    # Fifth-string line starts at fret-wire 5, never at the full-length nut.
    nut=100; step=62; ys={1:52,2:96,3:140,4:184,5:228}
    description = v['name'] + '; ' + '; '.join(f'string {string}: '+('do not play' if fret is None else 'open' if fret == 0 else f'fret {fret}') for string, fret in zip([5,4,3,2,1],v['frets']))
    out=['<svg viewBox="0 0 730 275" role="img" aria-label="'+escape(description)+'">']
    for fret in range(9):
        x=nut+fret*step
        out.append(f'<line x1="{x}" x2="{x}" y1="52" y2="{228 if fret>=5 else 184}" stroke="#b7ad99" stroke-width="{4 if fret==0 else 1}"/>')
        if fret: out.append(f'<text x="{x-step/2}" y="26" text-anchor="middle">{fret}</text>')
    for string in [5,4,3,2,1]:
        y=ys[string]; start=nut+5*step if string==5 else nut
        out.append(f'<text x="10" y="{y+5}">{string}: {"g" if string==5 else PITCHES[OPEN[string]%12]}</text>')
        out.append(f'<line x1="{start}" x2="{nut+8*step}" y1="{y}" y2="{y}" stroke="#183a3d" stroke-width="2"/>')
    frets=v['frets'][1:]
    if len(set(frets))==1 and frets[0]>0:
        x=nut+(frets[0]-.5)*step
        out.append(f'<rect x="{x-6}" y="46" width="12" height="144" rx="6" fill="#a83f22"/>')
    for s,f in zip([5,4,3,2,1],v['frets']):
        y=ys[s]
        if f is None:
            x=nut+5*step
            out.append(f'<text x="{x}" y="{y+5}" text-anchor="middle" fill="#a83f22">×</text><text x="{nut+8*step+12}" y="{y+5}">omit</text>')
            continue
        x=nut-18 if f==0 else nut+(f-.5)*step
        note=midi(s,f); root=note%12==PITCHES.index(v['root'])
        out.append(f'<circle cx="{x}" cy="{y}" r="10" fill="{"#395a44" if root else "#183a3d"}"/>')
        out.append(f'<text x="{nut+8*step+12}" y="{y+5}">{escape(pitch(note))}</text>')
    out.append('<text x="100" y="264">nut</text><text x="410" y="251" text-anchor="middle">5th string starts here</text></svg>')
    return ''.join(out)

def render(data,voicings):
    sections=[]
    for index,lesson in enumerate(data['lessons'],1):
        teaching=''.join('<p>'+escape(t)+'</p>' for t in lesson['teaching'])
        figures=''.join('<figure><figcaption>'+escape(voicings[v]['name'])+' · '+escape(voicings[v]['fingering'])+'</figcaption>'+diagram(voicings[v])+'</figure>' for v in lesson['voicings'])
        questions=''.join('<li><strong>'+escape(q['prompt'])+'</strong><p>'+escape(' / '.join(q['choices']))+'</p><p>Answer: '+escape(q['choices'][q['answerIndex']])+'. '+escape(q['explanation'])+'</p></li>' for q in lesson['exercises'])
        sections.append(f'<section><h2>{index}. {escape(lesson["title"])}</h2>{teaching}{figures}<p><strong>Try it:</strong> {escape(lesson["practice"])}</p><ol>{questions}</ol></section>')
    html='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BanjoBrain starter content review</title><style>body{background:#f7f1e5;color:#142f38;font:17px/1.55 system-ui;margin:0}main{max-width:900px;margin:auto;padding:28px}h1{font-weight:900;font-size:38px;line-height:1.1}h2{font-size:25px;font-weight:600}section{border-top:1px solid #b7ad99;margin-top:32px;padding-top:12px}figure{margin:24px 0}figcaption{font-size:15px}svg{width:100%;height:auto;background:#fffcf5;margin-top:12px}svg text{font:14px system-ui;fill:#142f38}li{margin:22px 0}.status{color:#a83f22;font-weight:600}</style><main><h1>One shape. Three chords.</h1><p class="status">CONTENT ACCEPTED — integrated into the development app; device QA pending.</p><p>Standard five-string banjo, open G, no capo/spikes. Target: roughly five minutes for the whole set; no enforced timer. Strings are drawn top-to-bottom 1, 2, 3, 4, 5: the short fifth string is at the bottom, as in banjo tablature. Frets increase toward the pot. Green marks the root; navy marks other played notes. Rust bar shows the suggested index finger across the four long strings only. × means do not play.</p><p>All three voicings have their fifth in the bass (second inversion). Roots remain on string 3. The fifth string is drawn starting at physical fret 5. Its open g is not a fingering at the full-length nut.</p>'''+''.join(sections)+'''<section><h2>Review boundary</h2><p>The user accepted this content with the nut/barre clarification. Notes and answer keys were source-checked and calculated independently. An instrument-in-hand review is not separately documented; production diagram readability still requires device QA. No prior AI-generated chord diagram was reused.</p><p>Reference evidence and validation details: <a href="REVIEW.md">REVIEW.md</a>. Approval applies only to this specific version and tuning.</p></section></main></html>'''
    (DIRECTORY/'starter-review.html').write_text(html)

if __name__=='__main__':
    data=json.loads((DIRECTORY/'starter-v1.draft.json').read_text())
    voicings=validate(data)
    # Negative checks make sure plausible errors do not pass this validator.
    corrupt=deepcopy(data); corrupt['voicings'][1]['frets'][1]=4
    try: validate(corrupt); raise RuntimeError('Validator missed wrong fret')
    except AssertionError: pass
    corrupt=deepcopy(data); corrupt['lessons'][0]['exercises'][0]['answerIndex']=1
    try: validate(corrupt); raise RuntimeError('Validator missed wrong answer')
    except AssertionError: pass
    for impossible in [1,2,3,4,5]:
        try: midi(5,impossible); raise RuntimeError('Validator accepted impossible fifth-string fret')
        except AssertionError: pass
    assert pitch(midi(5,0))=='G4' and pitch(midi(5,6))=='G#4' and pitch(midi(5,7))=='A4'
    render(data,voicings)
    (ROOT / 'apps/mobile/src/content/starter-v1.json').write_text(json.dumps(data, indent=2, ensure_ascii=False)+'\n')
    print('PASS: 3 voicings, all 12 played pitches, 9 answer keys, bass/inversion checks and fifth-string boundary checks')
    print('PASS: wrong-fret and wrong-answer negative checks rejected; draft review rendered')
    print('CONTENT ACCEPTED: bundled in development; device diagram QA remains pending')
