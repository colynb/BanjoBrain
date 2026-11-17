#!/usr/bin/env python3
"""Turn a Guitar Pro file of a banjo break (.gp from Guitar Pro 7/8, or .gp3/.gp4/.gp5) into a timed note list for the app.

Usage:
  .venv/bin/python -I scripts/gp-to-break.py <break.gp|.gp5> [-o break.json] [--legato-slides] [--track NAME|NUMBER]

By default the first five-string track (the banjo) is used, or else the first six-string one. --track picks another
track by name or number. A six-string track is read as a guitar in standard tuning (EADGBE) and played with the
app's guitar notes; its output has "instrument": "guitar".

Needs PyGuitarPro for .gp3-.gp5 (`python3 -m venv .venv && .venv/bin/pip install -r scripts/requirements.txt`).
.gp files are a zip holding the score as XML (Content/score.gpif) and need nothing extra.
Guitar Pro 6 files (.gpx) can't be read; save them as .gp from Guitar Pro 7/8, or export MusicXML.

Writes the same format as musicxml-to-break.py, with the same rules: pitch comes from standard open-G
tuning (gDGBD, short 5th string starting at fret 5), and the file's own tuning is only checked against it.
Guitar Pro marks a hammer-on, pull-off or slide on the note it leaves; here it moves to the note it arrives
at, which is how the app plays it.
"""
import argparse
import importlib.util
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from types import SimpleNamespace as NS

# Shared rules live in the MusicXML converter, so both read files the same way.
_spec = importlib.util.spec_from_file_location('mx', Path(__file__).with_name('musicxml-to-break.py'))
mx = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(mx)

# A file read into one shape for both formats:
#   song: title, tempo, tuning {string: midi}, capo, skipped (other track names), unsupported (set), bars
#   bar:  number, time (numerator, denominator), isRepeatOpen, repeatClose (extra plays, -1 if none),
#         repeatAlternative (bit n-1 set for ending n), tempos (tempo marks in the bar), beats
#   beat: (onset in quarter notes into the bar, duration in quarter notes, notes); grace notes are a beat of length 0
#   note: string, fret, tie, dead, grace, leaves ('hammer', 'slide', 'shift' or None: how it moves to the next note
#         on its string), bend ({'semitones', 'releaseAt'?} or None)


def note(string, fret, *, tie=False, dead=False, grace=False, leaves=None, bend=None):
    return NS(string=string, fret=fret, tie=tie, dead=dead, grace=grace, leaves=leaves, bend=bend)


def bend_from(points, held):
    """points: (position 0-1 across the note, semitones). Peak, and when it comes back down if it does."""
    top = max(v for _, v in points)
    if top <= 0:
        return None
    out = {'semitones': top}
    peak = next(k for k, (_, v) in enumerate(points) if v == top)
    back = next((p for p, v in points[peak:] if v < top), None)
    if back is not None:
        out['releaseAt'] = round(back * held, 4)
    return out


# Guitar tracks: standard tuning, string 1 the high E. Notes play from the app's guitar set (test recordings for now).
GUITAR = {1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40}
GUITAR_DIR = mx.REPO / 'apps/mobile/assets/audio/guitar'


def guitar_event(number, play, onset, start, duration, string, fret, warnings):
    if string not in GUITAR or not 0 <= fret <= 24:
        warnings.append(f'Bar {number}: no guitar string {string} fret {fret}.')
        return None
    midi = GUITAR[string] + fret
    sample = f'{mx.FLATS[midi % 12]}{midi // 12 - 1}.mp3'
    if not (GUITAR_DIR / sample).exists():
        warnings.append(f'Bar {number}: no guitar sample for {mx.label(midi)} ({sample}).')
    return {'measure': int(number), **({'pass': play} if play > 1 else {}), 'beat': round(onset + 1, 4), 'start': round(start, 4),
            'duration': duration, 'string': string, 'fret': fret, 'midi': midi, 'note': mx.label(midi), 'sample': f'assets/audio/guitar/{sample}'}


def pick_track(tracks, strings, name, want):
    """The track asked for (by name or 1-based number), else the first five-string, else the first six-string one."""
    if want:
        hit = [t for i, t in enumerate(tracks) if want == str(i + 1) or want.lower() in (name(t) or '').lower()]
        if not hit:
            raise SystemExit(f'No track matches {want!r}. Tracks: {[name(t) for t in tracks]}')
        return hit[0]
    for n in (5, 6):
        t = next((t for t in tracks if strings(t) == n), None)
        if t is not None:
            return t
    raise SystemExit('No five- or six-string track found.')


# ---------- Guitar Pro 7/8 (.gp) ----------
NOTE_VALUE = {'Whole': 4, 'Half': 2, 'Quarter': 1, 'Eighth': 0.5, '16th': 0.25, '32nd': 0.125, '64th': 0.0625, '128th': 0.03125}
SLIDE_SHIFT, SLIDE_LEGATO, SLIDE_NOWHERE = 1, 2, 4 | 8 | 16 | 32  # GPIF slide flags; 4-32 slide out of or into nowhere


def read_gp(path, want=None):
    with zipfile.ZipFile(path) as z:
        root = ET.fromstring(z.read('Content/score.gpif'))
    by_id = lambda tag: {e.get('id'): e for e in (root.find(tag) if root.find(tag) is not None else [])}
    bars_x, voices_x, beats_x, notes_x, rhythms_x = (by_id(t) for t in ('Bars', 'Voices', 'Beats', 'Notes', 'Rhythms'))
    prop = lambda el, name: el.find(f".//Property[@name='{name}']")
    first = lambda el: None if el is None or not len(el) else (el[0].text or '').strip()  # a property's value

    tracks = list(root.find('Tracks'))
    pitches = lambda t: [int(x) for x in (t.findtext(".//Property[@name='Tuning']/Pitches") or '').split()]
    track = pick_track(tracks, lambda t: len(pitches(t)), lambda t: (t.findtext('Name') or '').strip(), want)
    ti, tp = tracks.index(track), pitches(track)
    lines = len(tp)  # GPIF numbers strings from the lowest line of the tab: index 0 is the banjo's 5th string
    unsupported = set()

    tempo_marks = {}
    for a in root.iterfind('MasterTrack/Automations/Automation'):
        if a.findtext('Type') == 'Tempo':
            tempo_marks.setdefault(int(a.findtext('Bar')), []).append(float(a.findtext('Value').split()[0]))
    tempo = tempo_marks.get(0, [120])[0]

    def read_note(n):
        val = lambda name: first(prop(n, name))
        flags = int(val('Slide') or 0)
        if flags & SLIDE_NOWHERE:
            unsupported.add('slides into or out of nowhere')
        if prop(n, 'HarmonicType') is not None:
            unsupported.add('harmonics')
        if n.find('Trill') is not None:
            unsupported.add('trills')
        leaves = ('slide' if flags & SLIDE_LEGATO else 'shift' if flags & SLIDE_SHIFT
                  else 'hammer' if prop(n, 'HopoOrigin') is not None else None)
        tie = n.find('Tie')
        return note(lines - int(val('String')), int(val('Fret')), leaves=leaves, dead=prop(n, 'Muted') is not None,
                    tie=tie is not None and tie.get('destination') == 'true', bend=read_bend(n) if prop(n, 'Bended') is not None else None)

    def read_bend(n):
        # Bend values are in hundredths of a whole tone (100 = full bend = 2 frets); offsets run 0-100 across the note.
        num = lambda name, default=None: float(first(prop(n, name))) if prop(n, name) is not None else default
        pts = [(num('BendOriginOffset', 0), num('BendOriginValue', 0))]
        if prop(n, 'BendMiddleValue') is not None:
            pts.append((num('BendMiddleOffset1', 50), num('BendMiddleValue')))
        pts.append((num('BendDestinationOffset', 100), num('BendDestinationValue', 0)))
        return [(p / 100, v / 50) for p, v in pts]

    bars = []
    for k, mb in enumerate(root.find('MasterBars')):
        num, den = (int(x) for x in mb.findtext('Time').split('/'))
        rep = mb.find('Repeat')
        alt = mb.findtext('AlternateEndings') or ''
        if mb.find('Directions') is not None:
            unsupported.add('jumps (D.S., D.C., coda)')
        bar = bars_x[mb.findtext('Bars').split()[ti]]
        if bar.findtext('SimileMark'):
            unsupported.add('bar repeat signs')
        beats = []
        for vid in (bar.findtext('Voices') or '').split():
            if vid == '-1':
                continue
            pos = 0.0
            for bid in (voices_x[vid].findtext('Beats') or '').split():
                be = beats_x[bid]
                r = rhythms_x[be.find('Rhythm').get('ref')]
                dur = NOTE_VALUE[r.findtext('NoteValue')]
                dots = r.find('AugmentationDot')
                if dots is not None:
                    dur *= 2 - 0.5 ** int(dots.get('count'))
                tup = r.find('PrimaryTuplet')
                if tup is not None:
                    dur *= int(tup.get('den')) / int(tup.get('num'))
                if be.find('Tremolo') is not None:
                    unsupported.add('tremolo picking')
                grace = be.find('GraceNotes') is not None
                ns = [read_note(notes_x[i]) for i in (be.findtext('Notes') or '').split()]
                for n in ns:
                    n.grace = grace
                    if n.bend:
                        n.bend = bend_from(n.bend, dur)
                # Grace notes take no time: they land just before the next beat.
                beats.append((pos, 0 if grace else dur, ns))
                pos += 0 if grace else dur
        beats.sort(key=lambda b: (b[0], b[1] > 0))
        bars.append(NS(number=k + 1, time=(num, den), beats=beats, tempos=tempo_marks.get(k, []) if k else tempo_marks.get(0, [])[1:],
                       isRepeatOpen=rep is not None and rep.get('start') == 'true',
                       repeatClose=int(rep.get('count')) - 1 if rep is not None and rep.get('end') == 'true' else -1,
                       repeatAlternative=sum(1 << (int(x) - 1) for x in alt.split())))

    capo = int(root.findtext(f".//Tracks/Track[@id='{track.get('id')}']//Property[@name='CapoFret']/Fret") or 0)
    return NS(title=(root.findtext('Score/Title') or '').strip(), tempo=tempo, capo=capo, bars=bars, unsupported=unsupported,
              tuning={lines - i: p for i, p in enumerate(tp)}, skipped=[(t.findtext('Name') or '').strip() for t in tracks if t is not track])


# ---------- Guitar Pro 3-5 (.gp3, .gp4, .gp5) ----------
def read_gp5(path, want=None):
    import guitarpro as gp
    QUARTER, SLIDE, GRACE = gp.Duration.quarterTime, gp.SlideType, gp.GraceEffectTransition
    song = gp.parse(str(path))
    pitched = [t for t in song.tracks if not t.isPercussionTrack]
    track = pick_track(pitched, lambda t: len(t.strings), lambda t: t.name, want)
    unsupported = set()

    def bend_of(n, held):
        b = n.effect.bend
        if not b or not b.points:
            return None
        # Bend values count quarter tones; positions run 0-12 across the note.
        return bend_from([(p.position / gp.BendEffect.maxPosition, p.value / 2) for p in b.points], held)

    bars = []
    for h, m in zip(song.measureHeaders, track.measures):
        beats, tempos = [], []
        for b in sorted((b for v in m.voices for b in v.beats if b.notes), key=lambda b: b.start):
            mix = b.effect.mixTableChange
            if mix and mix.tempo:
                tempos.append(mix.tempo.value)
            onset, dur = (b.start - h.start) / QUARTER, b.duration.time / QUARTER
            graces, mains = [], []
            for n in sorted(b.notes, key=lambda n: -n.string):
                e = n.effect
                for flag, name in [(e.isHarmonic, 'harmonics'), (e.isTremoloPicking, 'tremolo picking'), (e.isTrill, 'trills')]:
                    if flag:
                        unsupported.add(name)
                if any(x in e.slides for x in (SLIDE.intoFromAbove, SLIDE.intoFromBelow, SLIDE.outDownwards, SLIDE.outUpwards)):
                    unsupported.add('slides into or out of nowhere')
                if e.grace:
                    if e.grace.transition == GRACE.bend:
                        unsupported.add('grace-note bends')
                    graces.append(note(n.string, e.grace.fret, grace=True,
                                       leaves={GRACE.slide: 'slide', GRACE.hammer: 'hammer'}.get(e.grace.transition)))
                leaves = ('slide' if SLIDE.legatoSlideTo in e.slides else 'shift' if SLIDE.shiftSlideTo in e.slides
                          else 'hammer' if e.hammer else None)
                mains.append(note(n.string, n.value, tie=n.type == gp.NoteType.tie, dead=n.type == gp.NoteType.dead,
                                  leaves=leaves, bend=bend_of(n, dur)))
            if graces:
                beats.append((onset, 0, graces))
            beats.append((onset, dur, mains))
        ts = h.timeSignature
        bars.append(NS(number=h.number, time=(ts.numerator, ts.denominator.value), beats=beats, tempos=tempos,
                       isRepeatOpen=h.isRepeatOpen, repeatClose=h.repeatClose, repeatAlternative=h.repeatAlternative))
    return NS(title=song.title, tempo=song.tempo, capo=getattr(track, 'offset', 0), bars=bars, unsupported=unsupported,
              tuning={s.number: s.value for s in track.strings},
              skipped=[o.name or f'Track {o.number}' for o in song.tracks if o is not track])


# ---------- Shared ----------
def playback_order(bars):
    """(bar index, pass through the repeat) in the order played, following repeats and 1st/2nd endings."""
    order, i, start, play, jumped, after_ending = [], 0, 0, 1, False, False
    while i < len(bars):
        h = bars[i]
        # A numbered ending (bit n-1 set for ending n) is only played on that pass. Endings after the repeat
        # sign are checked against the pass that just finished, before any new repeat starts.
        if h.repeatAlternative and not h.repeatAlternative & (1 << (play - 1)):
            i, jumped, after_ending = i + 1, False, True
            continue
        if h.isRepeatOpen and not jumped:
            start, play = i, 1
        elif not h.repeatAlternative and after_ending:
            start, play = i, 1  # past the repeat and its endings: a new section
        jumped, after_ending = False, bool(h.repeatAlternative)
        order.append((i, play))
        if len(order) > 100 * len(bars):
            raise SystemExit('Repeat signs never finish; check the repeats in Guitar Pro.')
        if h.repeatClose > -1:  # extra times through: 1 means play twice
            if play <= h.repeatClose:
                play, i, jumped, after_ending = play + 1, start, True, False
                continue
            start, play = i + 1, 1  # a bar after the repeat with no repeat sign starts the next section
        i += 1
    return order


def convert(path, title=None, legato_slides=False, want=None):
    path = Path(path)
    ext = path.suffix.lower()
    if ext == '.gp':
        song = read_gp(path, want)
    elif ext in ('.gp3', '.gp4', '.gp5'):
        song = read_gp5(path, want)
    else:
        raise SystemExit(f'Can\'t read {ext} files. Use .gp (Guitar Pro 7/8) or .gp3-.gp5; save .gpx files as .gp first.')

    warnings = []
    guitar = len(song.tuning) == 6
    make = guitar_event if guitar else mx.make_event
    if guitar and song.tuning != GUITAR:
        warnings.append(f'Track tuning is {[mx.label(song.tuning[n]) for n in sorted(song.tuning)]}, not standard EADGBE; '
                        'pitches are worked out as if it were standard.')
    elif not guitar and song.tuning != mx.OPEN:
        warnings.append(f'Track tuning is {[mx.label(song.tuning[n]) for n in sorted(song.tuning)]}, not gDGBD; '
                        'pitches are worked out as if it were standard open G.')
    if song.capo:
        warnings.append(f'Track has a capo at fret {song.capo}; pitches are worked out as tabbed, without it.')

    events = []
    held = {}     # string -> last event on it, for ties
    leaving = {}  # string -> how the last note on it moves to the next one
    plays = {}
    start = 0.0   # quarter notes from the top of the break
    for index, _ in playback_order(song.bars):
        bar = song.bars[index]
        number = bar.number
        plays[number] = plays.get(number, 0) + 1
        for t in bar.tempos:
            if t != song.tempo:
                warnings.append(f'Tempo changes to {t} in bar {number}; only the first tempo is used for ms timings.')
        for onset, dur, ns in bar.beats:
            for n in ns:
                s = n.string
                if n.tie:
                    if s in held:
                        held[s]['duration'] += dur
                        # A bent note tied into an unbent one lets the bend down there.
                        bend = held[s].get('bend')
                        if bend and 'releaseAt' not in bend and not n.bend:
                            bend['releaseAt'] = round(start + onset - held[s]['start'], 4)
                    continue
                if n.dead:
                    song.unsupported.add('dead (muted) notes')
                    continue
                event = make(number, plays[number], onset * bar.time[1] / 4, start + onset, dur, s, n.fret, warnings)
                if event is None:
                    continue
                if n.grace:
                    event['grace'] = True
                way = leaving.pop(s, None)
                if way == 'hammer':
                    event['legato'] = 'hammer'  # settle_legato turns it into a pull-off if the fret goes down
                elif way == 'slide' or (way == 'shift' and legato_slides):
                    event['legato'] = 'slide'
                elif way == 'shift':
                    event['shift'] = True
                if n.bend:
                    event['bend'] = n.bend
                mx.settle_legato(event, events, warnings)
                events.append(event)
                if not n.grace:
                    held[s] = event
                if n.leaves:
                    leaving[s] = n.leaves
        start += bar.time[0] * 4 / bar.time[1]

    for name in sorted(song.unsupported):
        warnings.append(f'File uses {name}, which this script does not play yet.')
    out = mx.finish(events, warnings, song.tempo, song.bars[-1].time, start,
                    title or song.title or path.stem, path.name, legato_slides, song.skipped)
    return {'instrument': 'guitar', **out} if guitar else out


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('file')
    ap.add_argument('-o', '--out')
    ap.add_argument('--title', help='name to show when the file has no title')
    ap.add_argument('--track', help='track name (or part of it) or 1-based number, when the file has several')
    ap.add_argument('--legato-slides', action='store_true',
                    help='play every slide without a new pick, even ones the tab marks as shift slides')
    args = ap.parse_args()
    mx.report(convert(args.file, args.title, args.legato_slides, args.track), args.out)


if __name__ == '__main__':
    main()
