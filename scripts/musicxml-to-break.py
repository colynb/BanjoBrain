#!/usr/bin/env python3
"""Turn a Guitar Pro MusicXML export of a banjo break into a timed note list for the app.

Usage:
  python3 -I scripts/musicxml-to-break.py <export.xml> [-o break.json]

Reads only the TAB staff, because it carries string + fret on every note. Pitch is worked out
from standard open-G banjo tuning (gDGBD, short 5th string starting at fret 5), not trusted from
the file, and any disagreement with the pitch Guitar Pro wrote is reported as a warning.

Output events are note onsets: tied notes merge into one longer note, and notes in a chord share
an onset. Hammer-ons, pull-offs and legato slides are marked `legato` (no new pick); a shift slide is
marked `shift` (glide, then pick); grace notes are marked `grace`. Each event names the banjo sample
file the app already ships for that pitch.
"""
import argparse
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SAMPLE_DIR = REPO / 'apps/mobile/assets/audio/banjo'

# Open-string MIDI notes, matching apps/mobile/src/pitch-model.ts.
OPEN = {1: 62, 2: 59, 3: 55, 4: 50, 5: 67}
FIFTH_STRING_START = 5
SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']  # sample file names
STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
# Things this proof of concept does not turn into sound yet; reported so nothing is dropped silently.
UNSUPPORTED = ['ending', 'segno', 'coda', 'harmonic', 'tremolo', 'time-modification']
# Left-hand notes the string sounds without a new pick. MusicXML marks them on the arriving note with type="stop".
LEGATO = {'hammer-on': 'hammer', 'pull-off': 'pull'}


def label(midi):
    return f'{SHARPS[midi % 12]}{midi // 12 - 1}'


def banjo_midi(string, fret):
    """Pitch for a string/fret. The 5th string counts frets on the full neck: 0 is open g, 7 is A."""
    if string == 5:
        if fret == 0:
            return OPEN[5]
        if fret <= FIFTH_STRING_START:
            raise ValueError(f'5th string has no fret {fret}; it starts at fret {FIFTH_STRING_START}')
        return OPEN[5] + fret - FIFTH_STRING_START
    return OPEN[string] + fret


def xml_midi(note):
    p = note.find('pitch')
    if p is None:
        return None
    alter = float(p.findtext('alter') or 0)
    return (int(p.findtext('octave')) + 1) * 12 + STEP[p.findtext('step')] + round(alter)


def tab_staff(part):
    """The staff number whose clef is TAB (Guitar Pro writes notation on 1 and TAB on 2)."""
    for clef in part.iter('clef'):
        if clef.findtext('sign') == 'TAB':
            return clef.get('number') or '1'
    raise SystemExit('No TAB staff found. Export the track with tablature visible in Guitar Pro.')


def banjo_part(root):
    """The banjo track: the first part with a five-line tab staff. Other tracks (rhythm guitar, bass) are skipped."""
    parts = root.findall('part')
    for part in parts:
        if any(sd.findtext('staff-lines') == '5' for sd in part.iter('staff-details')):
            return part, [p for p in parts if p is not part]
    return parts[0], parts[1:]


def playback_order(measures):
    """Measure indexes in the order they are played, following repeat signs (|: ... :| with a play count)."""
    order, i, start, passes = [], 0, 0, {}
    while i < len(measures):
        m = measures[i]
        if any(r.get('direction') == 'forward' for r in m.iter('repeat')):
            start = i
        order.append(i)
        back = next((r for r in m.iter('repeat') if r.get('direction') == 'backward'), None)
        if back is not None:
            done = passes.get(i, 0) + 1
            if done < int(back.get('times') or 2):
                passes[i] = done
                i = start
                continue
            passes[i] = 0
            start = i + 1
        i += 1
    return order


def make_event(number, play, onset, start, duration, string, fret, warnings):
    """One note onset in the app's break format, or None if the banjo has no such fret.
    onset is quarter notes into the bar (for the beat label); start is quarter notes from the top of the break."""
    try:
        midi = banjo_midi(string, fret)
    except ValueError as e:
        warnings.append(f'Bar {number}: {e}')
        return None
    sample = f'{FLATS[midi % 12]}{midi // 12 - 1}.mp3'
    if not (SAMPLE_DIR / sample).exists():
        warnings.append(f'Bar {number}: no banjo sample for {label(midi)} ({sample}).')
    return {
        'measure': int(number),
        **({'pass': play} if play > 1 else {}),
        'beat': round(onset + 1, 4),
        'start': round(start, 4),
        'duration': duration,
        'string': string,
        'fret': fret,
        'midi': midi,
        'note': label(midi),
        'sample': f'assets/audio/banjo/{sample}',
    }


def settle_legato(event, events, warnings):
    """Check a hammer-on, pull-off or slide against the note it comes from on the same string."""
    number, string, fret = event['measure'], event['string'], event['fret']
    prev = next((p for p in reversed(events) if p['string'] == string), None)
    if prev is None:
        for flag in ('legato', 'shift'):
            if flag in event:
                name = 'shift slide' if flag == 'shift' else event['legato']
                warnings.append(f'Bar {number}: {name} on string {string} has no earlier note on that string to come from.')
                del event[flag]
        return
    up = 'hammer' if event['midi'] > prev['midi'] else 'pull'
    # Guitar Pro writes every slur between two frets as a hammer-on; the frets say which way it went.
    if event.get('legato') in ('hammer', 'pull'):
        event['legato'] = up
    # A slide can't start or land on an open string; the transcriber almost always meant a hammer-on or pull-off.
    if (event.get('legato') == 'slide' or event.get('shift')) and 0 in (fret, prev['fret']):
        warnings.append(f'Bar {number}: slide on string {string} from fret {prev["fret"]} to {fret} touches an open '
                        f'string, which can\'t be slid; playing it as a {"hammer-on" if up == "hammer" else "pull-off"}.')
        event.pop('shift', None)
        event['legato'] = up


def finish(events, warnings, tempo, time_signature, length, title, source, legato_slides=False, skipped=()):
    """Add millisecond timings, sort, and wrap the events in the break file format."""
    warnings = list(dict.fromkeys(warnings))  # a repeated bar would otherwise warn once per pass
    tempo = tempo or 120
    ms = 60000 / tempo
    for e in events:
        e['startMs'] = round(e['start'] * ms)
        e['durationMs'] = round(e['duration'] * ms)
    events.sort(key=lambda e: (e['start'], not e.get('grace'), -e['string']))
    return {
        'title': title,
        'source': source,
        'tempo': tempo,
        'timeSignature': list(time_signature),
        'lengthBeats': length,
        'timing': 'start, duration and releaseAt are in quarter-note beats; startMs/durationMs use the tempo.',
        'events': events,
        'warnings': warnings,
        **({'legatoSlides': True} if legato_slides else {}),  # made with --legato-slides; regenerate the same way
        **({'skippedTracks': list(skipped)} if skipped else {}),
    }


def report(data, out):
    text = json.dumps(data, indent=1)
    if out:
        Path(out).write_text(text + '\n')
    else:
        print(text)
    if data.get('skippedTracks'):
        print(f"Using the {data.get('instrument', 'banjo')} track; skipped:", ', '.join(data['skippedTracks']), file=sys.stderr)
    for w in data['warnings']:
        print('warning:', w, file=sys.stderr)
    print(f"{len(data['events'])} notes over {data['lengthBeats']:g} beats at {data['tempo']:g} bpm", file=sys.stderr)


def convert(path, title=None, legato_slides=False):
    root = ET.parse(path).getroot()
    part, others = banjo_part(root)
    names = {sp.get('id'): sp.findtext('part-name') or sp.get('id') for sp in root.iter('score-part')}
    staff = tab_staff(part)
    warnings = []
    for tag in UNSUPPORTED:
        if part.find(f'.//{tag}') is not None:
            warnings.append(f'File uses <{tag}>, which this script does not handle yet.')

    # Divisions and time signature in force at the start of each written bar, so a repeat can jump back safely.
    measures, state, d, bt, btype = part.findall('measure'), [], 1, 4, 4
    for m in measures:
        state.append((d, bt, btype))
        for a in m.findall('attributes'):
            d = int(a.findtext('divisions') or d)
            if a.find('time') is not None:
                bt, btype = int(a.findtext('time/beats')), int(a.findtext('time/beat-type'))

    tempo = None
    measure_start = 0.0          # in quarter notes from the top of the break
    events, open_ties = [], {}   # open_ties: (string, fret) -> event waiting for its tie to end
    plays = {}                   # written bar -> times played so far

    for index in playback_order(measures):
        measure = measures[index]
        divisions, beats, beat_type = state[index]
        number = measure.get('number')
        plays[number] = plays.get(number, 0) + 1
        cursor = 0                # in divisions, inside this measure
        last_onset = 0
        for el in measure:
            if el.tag == 'attributes':
                divisions = int(el.findtext('divisions') or divisions)
                if el.find('time') is not None:
                    beats = int(el.findtext('time/beats'))
                    beat_type = int(el.findtext('time/beat-type'))
            elif el.tag == 'sound' or (el.tag == 'direction' and el.find('sound') is not None):
                sound = el if el.tag == 'sound' else el.find('sound')
                if sound.get('tempo'):
                    t = float(sound.get('tempo'))
                    if tempo is not None and t != tempo:
                        warnings.append(f'Tempo changes to {t} in bar {number}; only the first tempo is used for ms timings.')
                    tempo = tempo or t
            elif el.tag == 'backup':
                cursor -= int(el.findtext('duration'))
            elif el.tag == 'forward':
                cursor += int(el.findtext('duration'))
            elif el.tag == 'note':
                dur = int(el.findtext('duration') or 0)
                is_chord = el.find('chord') is not None
                # A grace note takes no time in the bar; it is played just before the note that follows it.
                is_grace = el.find('grace') is not None
                onset = last_onset if is_chord else cursor
                if not is_chord and not is_grace:
                    last_onset = cursor
                    cursor += dur
                if el.findtext('staff', '1') != staff or el.find('rest') is not None:
                    continue
                string, fret = int(el.findtext('notations/technical/string')), int(el.findtext('notations/technical/fret'))
                key = (string, fret)
                tie_types = {t.get('type') for t in el.findall('tie')}
                if 'stop' in tie_types and key in open_ties:
                    held = open_ties[key]
                    held['duration'] += dur / divisions
                    bend = el.find('notations/technical/bend')
                    if bend is not None and bend.find('release') is not None:
                        held.setdefault('bend', {})['releaseAt'] = round(measure_start + onset / divisions - held['start'], 4)
                    if 'start' not in tie_types:
                        del open_ties[key]
                    continue
                event = make_event(number, plays[number], onset / divisions * beat_type / 4, measure_start + onset / divisions,
                                   dur / divisions, string, fret, warnings)
                if event is None:
                    continue
                midi, written = event['midi'], xml_midi(el)
                if written is not None and written != midi:
                    warnings.append(f'Bar {number}: string {string} fret {fret} is {label(midi)} on a gDGBD banjo, '
                                    f'but Guitar Pro wrote {label(written)}. Check the track tuning.')
                bend = el.find('notations/technical/bend')
                if bend is not None:
                    # MusicXML bend-alter is in semitones; 0.5 is a quarter-tone "choke".
                    event['bend'] = {'semitones': float(bend.findtext('bend-alter'))}
                if is_grace:
                    event['grace'] = True
                    event['duration'] = 0
                tech = el.find('notations/technical')
                for tag, kind in LEGATO.items():
                    if tech is not None and any(t.get('type') == 'stop' for t in tech.findall(tag)):
                        event['legato'] = kind
                # Guitar Pro marks a legato slide (no new pick) with a slur as well as the slide; a shift slide has
                # no slur, so the arriving note is picked again after the glide.
                if any(t.get('type') == 'stop' for t in el.findall('notations/slide') + el.findall('notations/glissando')):
                    if legato_slides or any(t.get('type') == 'stop' for t in el.findall('notations/slur')):
                        event['legato'] = 'slide'
                    else:
                        event['shift'] = True
                settle_legato(event, events, warnings)
                events.append(event)
                if 'start' in tie_types:
                    open_ties[key] = event
        measure_start += beats * 4 / beat_type

    return finish(events, warnings, tempo, (beats, beat_type), measure_start,
                  title or root.findtext('work/work-title') or root.findtext('movement-title') or Path(path).stem,
                  Path(path).name, legato_slides, [names.get(p.get('id'), p.get('id')) for p in others])


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('xml')
    ap.add_argument('-o', '--out')
    ap.add_argument('--title', help='name to show when the file has no title')
    ap.add_argument('--legato-slides', action='store_true',
                    help='play every slide without a new pick, even ones the tab marks as shift slides (no slur)')
    args = ap.parse_args()
    report(convert(args.xml, args.title, args.legato_slides), args.out)


if __name__ == '__main__':
    main()
