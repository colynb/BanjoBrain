export const C = {
  cream: '#F6EEDF', card: '#FFFBF3', ink: '#1C3A40', ink2: '#56676A', body: '#34494D', forest: '#3F6B4C', rust: '#BC4728', rustd: '#8E3519',
  mustard: '#E5B04A', navy: '#2E4A5E', sky: '#D6E3E3', sage: '#E2EADB', line: '#E6DBC6', wood: '#DCA866', woodline: '#8A5A2C', fret: '#7B4F27',
  inlay: '#B9C6D0', grey: '#9A9585', faint: '#8A8577', goodBg: '#E3EDE0', goodLine: '#BFD3BA', white: '#FFFFFF',
  // Fretboard (slate board, light frets and strings)
  boardTop: '#374555', boardMid: '#2D3744', boardBottom: '#242C36', fretHi: '#F3F6FB', fretLo: '#AAB7C8', string: '#C8D5E8', boardInk: '#E7EDF7',
};
export const DISPLAY = 'Caprasimo';
export const DEGC = [C.rust, C.mustard, C.forest]; // chord tones 1, 3, 5
export const NUMC = [C.forest, C.mustard, C.navy, C.rust];
export const SEVC = C.navy;
export const degText = (k: number) => (k === 1 ? C.ink : C.white);

// Bold look: solid color blocks. Only things you can tap get the chunky bottom edge (no shadows or gradients).
export const shade = (hex: string, amt = 0.24) => {
  const n = parseInt(hex.slice(1), 16), f = (v: number) => Math.round(v * (1 - amt));
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join('')}`;
};
// Text and icons on a solid chapter color: ink on mustard, cream on everything darker.
export const onColor = (bg: string) => (bg === C.mustard ? C.ink : C.cream);
export const softOn = (bg: string) => (bg === C.mustard ? 'rgba(28,58,64,.78)' : 'rgba(246,238,223,.82)');
export const EDGE = '#DCCBA9'; // bottom edge under cream cards
export const chunky = { borderWidth: 2, borderColor: C.line, borderBottomWidth: 4, borderBottomColor: EDGE } as const; // tappable only
export const flat = { borderWidth: 2, borderColor: C.line } as const; // information cards
