// The score. Every tune here is composed note by note for this game (nothing generated, nothing borrowed).
//
// Notation (see music.js): a line is bars separated by '|'; each bar is divided evenly into its symbols.
//   1-7  scale degree in the tune's mode (prefix # or b to bend it, suffix ' = octave up, , = octave down)
//   -    hold the previous note        .   rest
// Chords: one token per bar, or two joined by a comma for a half-bar change. A token is a scale degree,
//   optionally forced Major/minor and with a 7th: 5  2  5M  5M7.
// Patterns (bass, comp) use the same symbols, but relative to the current chord: 1 root, 3 third, 5 fifth, 7 seventh.
// Drums: x hit, X accent, o ghost, . rest.
//
// CINDER is the hero's motif: mi-sol-la, do'-la-sol. It opens the title, returns in every hub, and crowns the victory tune.
export const CINDER = "356-1'65-";

const hubBase = {
  // Windmill Green: a lilting 6/8 with the motif tucked into the fifth bar.
  bpm: 132, bpb: 3, root: 67, mode: 'major', form: ['A', 'A2', 'B', 'A2'],
  inst: { mel: 'flute', harm: 'mallet', comp: 'pluck', pad: 'pad', bass: 'bass' }, oct: { mel: 0, comp: -1, bass: -2, pad: -1 },
  mix: { mel: 0.95, comp: 0.5, pad: 0.55, bass: 0.7, drums: 0.5 },
  pats: {
    a: { bass: "1--5--", comp: "1 5 3' 5 1' 5", drums: { shaker: "x.ox.o" } },
    b: { bass: "1--1-5", comp: "1 3 5 1' 5 3", drums: { shaker: "x.ox.o", conga: "x..o.x" } },
  },
  sec: {
    A: { pat: 'a', ch: "1|4,1|2|5|1|6,5|4,5|1",
      mel: "1-35-3|6-53--|2-46-4|5--2--|3-56-1'|6-53-2|1-23-2|1-----" },
    A2: { pat: 'b', harm: 1, ch: "1|4,1|2|5|1|2,5|4,5|1",
      mel: "1-35-3|6-53--|2-46-4|5--2--|3-56-1'|2'-1'6-5|6-1'7-2'|1'-----" },
    B: { pat: 'a', ch: "6|5|4|1|6|5|4|5",
      mel: "6-71'-6|5-67-5|4-56-4|3--5--|6-71'-3'|2'-1'7-5|4-61'-6|7--2'--" },
  },
};

export const TUNES = {
  // ---- title: the motif, plainly stated on a flute over a plucked arpeggio
  title: {
    bpm: 84, root: 60, mode: 'major', form: ['A', 'A2', 'B'],
    inst: { mel: 'flute', harm: 'bell', comp: 'pluck', pad: 'pad', bass: 'bass' }, oct: { mel: 1, comp: 0, bass: -2, pad: 0 },
    mix: { mel: 1, comp: 0.5, pad: 0.6, bass: 0.6, drums: 0.4 },
    pats: { a: { bass: "1---5---", comp: "1 5 1' 3' 5 3' 1' 5" }, b: { bass: "1---5-3-", comp: "1 5 1' 3' 5 3' 1' 5", drums: { shaker: "..x...x." } } },
    sec: {
      A: { pat: 'a', ch: "1|1,5|4|5|1|6|4,5|1",
        mel: "356-1'65-|35653-2-|461'-2'1'6-|5-652--.|356-1'65-|61'2'-3'2'1'-|6-1'65-32|1---...." },
      A2: { pat: 'b', harm: 1, ch: "1|1,5|4|5|1|6|4,5|1",
        mel: "356-1'65-|35653-2-|461'-2'1'6-|5-7-2'--.|356-1'65-|61'2'-3'2'1'-|4'-3'2'7-2'-|1'---5-1-" },
      B: { pat: 'b', ch: "6|5|4|5|6|2|5|5",
        mel: "6--71'---|7--1'2'---|1'--2'3'-1'-|2'---7-5-|6--71'-3'-|4'-3'-2'-1'-|7-1'-2'-5'-|2'-----.." },
    },
  },

  hub: hubBase,
  // the same tune re-voiced for each realm's hub
  hub_forge: { ...hubBase, bpm: 120, root: 62, inst: { mel: 'brass', harm: 'mallet', comp: 'mallet', pad: 'strings', bass: 'bass' }, pats: { a: { bass: "1--5--", comp: "1 5 3' 5 1' 5", drums: { taiko: "x.....", clank: "...x.." } }, b: { bass: "1--1-5", comp: "1 3 5 1' 5 3", drums: { taiko: "x..o..", clank: "...x.o" } } } },
  hub_sky: { ...hubBase, bpm: 126, root: 65, inst: { mel: 'bell', harm: 'flute', comp: 'glass', pad: 'pad', bass: 'bass' }, pats: { a: { bass: "1-----", comp: "1 5 3' 5 1' 5" }, b: { bass: "1--5--", comp: "1 3 5 1' 5 3", drums: { shaker: "x.ox.o" } } } },
  hub_deep: { ...hubBase, bpm: 108, root: 64, inst: { mel: 'glass', harm: 'bell', comp: 'glass', pad: 'pad', bass: 'bass' }, pats: { a: { bass: "1-----", comp: "1 5 3' 5 1' 5" }, b: { bass: "1--5--", comp: "1 3 5 1' 5 3" } } },
  hub_night: { ...hubBase, bpm: 124, root: 63, inst: { mel: 'vibes', harm: 'pizz', comp: 'pizz', pad: 'strings', bass: 'bass' }, pats: { a: { bass: "1--5-3", comp: ". 5 3' . 1' 5", drums: { brush: "x.xx.x" } }, b: { bass: "1-35-3", comp: ". 5 3' . 1' 5", drums: { brush: "x.xx.x", rim: "...x.." } } } },

  // ---- Mossgate 1: pastoral flute and plucked strings, a bouncing step
  meadow: {
    bpm: 116, root: 62, mode: 'major', form: ['A', 'A2', 'B', 'A2'],
    inst: { mel: 'flute', harm: 'pluck', comp: 'pluck', pad: 'strings', bass: 'bass' }, oct: { mel: 1, comp: 0, bass: -2, pad: 0 },
    mix: { mel: 1, comp: 0.55, pad: 0.4, bass: 0.75, drums: 0.6 },
    pats: {
      a: { bass: "1--15-3-", comp: ".5.3'.5.1'", drums: { kick: "x.......", conga: "..x..xx.", shaker: "x.xxx.xx" } },
      b: { bass: "1-5-1-5-", comp: "151'5 3'51'5", drums: { shaker: "x.x.x.x." } },
    },
    sec: {
      A: { pat: 'a', ch: "1|4,1|2,5|5|1|4,1|2,5|1",
        mel: "13536-5-|46543-1-|24645-43|2--.5,-7,-|13536-5-|461'65-3-|43243217,|1---...." },
      A2: { pat: 'a', harm: 1, ch: "1|4,1|2,5|5|1|4,1|4,5|1",
        mel: "13536-5-|46543-1-|24645-43|2-5-7-2'-|13536-5-|461'65-3-|461'6752'7|1'---5-1-" },
      B: { pat: 'b', ch: "4|1|2|1,5|4|1|2,5|5",
        mel: "6--1'--6-|5--1'--5-|4--6--4-|3-5-2---|6--1'--2'-|3'--1'--5-|45671'2'3'4'|2'---..5-" },
    },
  },

  // ---- Mossgate 2 (Standing Stones): slow dorian, mallets in the mist
  mist: {
    bpm: 78, root: 57, mode: 'dorian', form: ['A', 'A', 'B', 'A'],
    inst: { mel: 'mallet', harm: 'bell', comp: 'glass', pad: 'pad', bass: 'bass' }, oct: { mel: 1, comp: 1, bass: -2, pad: 0 },
    mix: { mel: 1, comp: 0.4, pad: 0.75, bass: 0.6, drums: 0.4 },
    pats: { a: { bass: "1-------", comp: "1.5.3'.5." }, b: { bass: "1---5---", comp: "1.5.3'.5.", drums: { shaker: "....x..." } } },
    sec: {
      A: { pat: 'a', ch: "1|7|1,4|4,5|1,7|4,1|4,7|1",
        mel: "1-5-4-3-|2---..7,-|1-5-6-5-|4---3-2-|1-5-7-2'-|1'--65-3-|4-3-2-7,-|1-----.." },
      B: { pat: 'b', harm: 1, ch: "1|7|4|1|1|7|4|5",
        mel: "5'-4'-3'-1'-|2'---7---|4'-3'-1'-6-|5-----..|5'-4'-3'-1'-|2'-4'-7-2'-|1'-6-4-6-|5---2---" },
    },
  },

  // ---- Mossgate 3 (Clockwork Mill): ticking mixolydian, staccato mallet over a cog-wheel arpeggio
  mill: {
    bpm: 124, root: 55, mode: 'mixo', form: ['A', 'A', 'B', 'A'],
    inst: { mel: 'mallet', harm: 'flute', comp: 'pluck', pad: 'strings', bass: 'bass' }, oct: { mel: 1, comp: 1, bass: -1, pad: 0 },
    mix: { mel: 1, comp: 0.45, pad: 0.35, bass: 0.75, drums: 0.6 },
    pats: {
      a: { bass: "1.1.5.1.", comp: "1353135313531353", drums: { rim: "..x...x.", shaker: "x.x.x.x.x.x.x.x.", kick: "x...x..." } },
      b: { bass: "1---5---", comp: "1353135313531353", drums: { rim: "..x...x.", shaker: "x...x...x...x..." } },
    },
    sec: {
      A: { pat: 'a', ch: "1|4,1|7|4,1|1|5|4|1",
        mel: "1.135.3.|4.465...|7.72'4'.2'.|1'.765--.|1.135.6.|7.572'.7.|6.461'.76|5-3-1-.." },
      B: { pat: 'b', inst: 'flute', ch: "4|1|7|1|4|1|7|5",
        mel: "6---1'-6-|5---3-5-|4---7-4-|3-2-1---|6---1'-2'-|3'---1'-5-|4'-2'-7-2'-|2'---7-5-" },
    },
  },

  // ---- Mossgate 4 (Old Quarry): a low dorian riff with hand drums
  quarry: {
    bpm: 100, root: 52, mode: 'dorian', form: ['A', 'A', 'B', 'A'],
    inst: { mel: 'flute', harm: 'pluck', comp: 'pluck', pad: 'strings', bass: 'bass' }, oct: { mel: 1, comp: 0, bass: -1, pad: 0 },
    mix: { mel: 1, comp: 0.5, pad: 0.4, bass: 0.8, drums: 0.75 },
    pats: {
      a: { bass: "1-.1-.5-", comp: "..5.3'.5.", drums: { taiko: "x..x....", conga: "..x..xx.", shaker: "x.x.x.x." } },
      b: { bass: "1---1-5-", comp: "1.5.3'.5.", drums: { conga: "x..x..x.", shaker: "x.x.x.x." } },
    },
    sec: {
      A: { pat: 'a', ch: "1|1|4|5|1|4,1|7|1",
        mel: "1-134-5-|5-431-..|1-134-6-|5--45-7-|1'-754-5-|6-543-1-|2-4-7,-2-|1---..5,-" },
      B: { pat: 'b', harm: 1, ch: "3|1|4|5|3|1|7|5",
        mel: "3'--2'1'-7-|1'---5---|6--54-6-|5---2---|3'--2'1'-7-|1'-2'-3'-5'-|4'-3'-2'-7-|2'---7-5-" },
    },
  },

  // ---- Brightforge: pounding drums, anvil on the off beats, low brass
  forge: {
    bpm: 104, root: 50, mode: 'minor', form: ['A', 'A', 'B', 'A'],
    inst: { mel: 'brass', harm: 'brass', comp: 'mallet', pad: 'strings', bass: 'bass' }, oct: { mel: 1, comp: 1, bass: -1, pad: 0 },
    mix: { mel: 1, comp: 0.35, pad: 0.45, bass: 0.9, drums: 1 },
    pats: {
      a: { bass: "1.11.1.5", comp: "..5...3'.", drums: { taiko: "x..x..x.", clank: "....x...|....x.x.", kick: "x...x...", hat: "..x...x." } },
      b: { bass: "11.11.15", comp: "1.5.3'.5.", drums: { taiko: "x.xx..x.", clank: "....x...", kick: "x...x...", hat: "x.x.x.x." } },
    },
    sec: {
      A: { pat: 'a', ch: "1|1|6|5|1|4|7|1",
        mel: "1--13-21|5---4-3-|6--61'-76|5---2---|1--13-45|6--54-3-|2-4-7,-2-|1---...." },
      B: { pat: 'b', harm: 1, ch: "3|4|5|1|3|4|5|5",
        mel: "3-5-7-5-|4-6-1'-6-|5-7-2'-7-|1'---5---|3'-2'-1'-7-|6-1'-4'-3'-|2'-7-5-7-|2'---7-5-" },
    },
  },

  // ---- Mistral Heights: lydian bells and a long, floating line
  gale: {
    bpm: 100, root: 53, mode: 'lydian', form: ['A', 'A', 'B', 'A'],
    inst: { mel: 'flute', harm: 'bell', comp: 'bell', pad: 'pad', bass: 'bass' }, oct: { mel: 1, comp: 1, bass: -1, pad: 0 },
    mix: { mel: 0.95, comp: 0.32, pad: 0.8, bass: 0.55, drums: 0.4 },
    pats: {
      a: { bass: "1-------", comp: "1 5 1' 3' 5' 3' 1' 5", drums: { shaker: "..x...x." } },
      b: { bass: "1---5---", comp: "1 5 1' 3' 5' 3' 1' 5", drums: { shaker: "x.x.x.x.", kick: "x......." } },
    },
    sec: {
      A: { pat: 'a', ch: "1|2|1|2|1|2|5|1",
        mel: "1-5---43|2-6---4-|3-5-1'-7-|6---2---|1-5---43|2-6-2'-1'-|7-5-3-2-|1-----.." },
      B: { pat: 'b', harm: 1, ch: "6|2|5|1|6|2|5|1,5",
        mel: "6-1'-3'---|2'--1'6---|5-7-2'---|1'--75---|6-1'-3'-5'-|4'--2'6---|7-2'-5'-4'-|3'---2'---" },
    },
  },

  // ---- Glimmerdeep: slow glass arpeggios, a melody of long held notes
  crystal: {
    bpm: 72, root: 52, mode: 'minor', form: ['A', 'A', 'B', 'A'],
    inst: { mel: 'bell', harm: 'glass', comp: 'glass', pad: 'pad', bass: 'bass' }, oct: { mel: 1, comp: 1, bass: -1, pad: 0 },
    mix: { mel: 0.9, comp: 0.42, pad: 0.85, bass: 0.5, drums: 0.3 },
    pats: { a: { bass: "1-------", comp: "1 3 5 1' 3' 1' 5 3" }, b: { bass: "1---5---", comp: "1 5 3' 5 1' 5 3' 5", drums: { shaker: "......x." } } },
    sec: {
      A: { pat: 'a', ch: "1|4|6|7|1|4|3,7|1",
        mel: "5-----3-|4-----1-|3---2-1-|2-----..|5-----7-|1'-----6-|5---4-2-|1-----.." },
      B: { pat: 'b', harm: 1, ch: "6|3|4|1|6|7|1|5",
        mel: "3'---2'-1'-|7-----5-|1'---7-6-|5-----..|3'---2'-1'-|2'---4'-2'-|3'---5'-3'-|2'-----7-" },
    },
  },

  // ---- Duskmarket: a swinging night market (12 to the bar), walking bass and vibes
  night: {
    bpm: 112, root: 57, mode: 'dorian', form: ['A', 'A', 'B', 'A'],
    inst: { mel: 'vibes', harm: 'pizz', comp: 'pizz', pad: 'strings', bass: 'bass' }, oct: { mel: 1, comp: 0, bass: -1, pad: 0 },
    mix: { mel: 1, comp: 0.5, pad: 0.35, bass: 0.9, drums: 0.7 },
    pats: {
      a: { bass: "1--3--5--6--|8--6--5--3--", comp: "...5-3'...5-3'", drums: { brush: "x--x-xx--x-x", rim: "...x.....x..", kick: "x.....o....." } },
      b: { bass: "1--5--1--5--", comp: "...5-3'......", drums: { brush: "x--x-xx--x-x", rim: ".........x.." } },
    },
    sec: {
      A: { pat: 'a', ch: "1|1|1,4|5|1|4,1|2,5|1",
        mel: "1-35-36-53--|4-31--.....5,|1-35-36-51'--|7-65--......|1-35-36-53--|4-61'-65-43--|2-46-47-52--|1--........." },
      B: { pat: 'b', harm: 1, ch: "4|1|4|5|4|1|7,5|5",
        mel: "6----54----6|5----31-----|6----54----1'|7----52-----|1'----76----5|3'----1'5-----|2'-1'7-54-27,--|2-----7,-----" },
    },
  },

  // ---- Gloam's Keep: phrygian, driving sixteenths, low brass
  keep: {
    bpm: 120, root: 50, mode: 'phryg', form: ['A', 'A', 'B', 'A'],
    inst: { mel: 'brass', harm: 'lead', comp: 'pluck', pad: 'strings', bass: 'bass' }, oct: { mel: 1, comp: 0, bass: -1, pad: 0 },
    mix: { mel: 1, comp: 0.35, pad: 0.5, bass: 0.95, drums: 0.95 },
    pats: {
      a: { bass: "1.111.111.111.15", comp: "..5...3'.", drums: { kick: "x.....x.x.......", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x.", taiko: "x.......x......." } },
      b: { bass: "1.111.111.111.15", comp: "1.5.3'.5.", drums: { kick: "x...x...x...x...", snare: "....x.......x.xx", hat: "x.x.x.x.x.x.x.x." } },
    },
    sec: {
      A: { pat: 'a', ch: "1|2,1|1|4,2|1|6|2|1",
        mel: "1--5--43|2---1---|1--5--65|4-3-2-1-|1'--7--5-|6--5--3-|4-6-2'-1'7|1'---..5-" },
      B: { pat: 'b', harm: 1, ch: "3|6|4|2|3|4|2|5",
        mel: "3-5-7-5-|6-1'-3'-1'-|4-6-1'-6-|2-4-6-4-|3'--2'1'-7-|6--54-3-|2---4-6-|5-----2-" },
    },
  },

  // ---- bosses: fast minor with a major dominant, a stabbing lead
  boss: {
    bpm: 150, root: 52, mode: 'minor', form: ['A', 'A', 'B', 'A'],
    inst: { mel: 'lead', harm: 'brass', comp: 'pluck', pad: 'strings', bass: 'bass' }, oct: { mel: 1, comp: 0, bass: -1, pad: 0 },
    mix: { mel: 0.95, comp: 0.35, pad: 0.45, bass: 1, drums: 1 },
    pats: {
      a: { bass: "1.111.151.111.17", comp: "1.5.3'.5.", drums: { kick: "x..x..x.x..x..x.", snare: "....x.......x...", hat: "x.xxx.xxx.xxx.xx" } },
      b: { bass: "11.11.1511.11.15", comp: "1.5.3'.5.", drums: { kick: "x...x...x...x...", snare: "....x.......x.xx", hat: "x.x.x.x.x.x.x.x.", taiko: "x.....x........." } },
    },
    sec: {
      A: { pat: 'a', ch: "1|4,1|6|5M|1|4|5M7|1",
        mel: "11.3.15-|44.3.21-|11.3.16-|5-#7-2'-#7-|1'1'.7.53-|66.5.43-|2-4-#7,-2-|1---5-1-" },
      B: { pat: 'b', harm: 1, ch: "3|7|6|5M|3|7|6|5M",
        mel: "3--57-5-|2--47-4-|1--36-3-|#7,-2-5---|3'--2'1'-7-|2'--1'7-5-|6-1'-3'-1'-|#7-2'-5'-#7-" },
    },
  },

  // ---- flight levels: a soaring line over racing arpeggios
  flight: {
    bpm: 144, root: 62, mode: 'major', form: ['A', 'A', 'B', 'A'],
    inst: { mel: 'flute', harm: 'bell', comp: 'pluck', pad: 'strings', bass: 'bass' }, oct: { mel: 1, comp: 1, bass: -1, pad: 0 },
    mix: { mel: 1, comp: 0.4, pad: 0.5, bass: 0.85, drums: 0.85 },
    pats: {
      a: { bass: "1.1.1.1.5.5.1.1.", comp: "1351'3'1'53 1351'3'1'53", drums: { kick: "x...x...x...x...", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x." } },
      b: { bass: "1...1...5...1...", comp: "1351'3'1'53 1351'3'1'53", drums: { kick: "x.......x.......", hat: "x.x.x.x.x.x.x.x.", shaker: "..x...x...x...x." } },
    },
    sec: {
      A: { pat: 'a', ch: "1|1,5|4|5|1|6|4,5|1",
        mel: "5-----35|1'---7-5-|6-----46|2'---1'-7-|5-----35|3'---2'-1'-|6-1'-4'-3'2'|1'-----.." },
      B: { pat: 'b', harm: 1, ch: "6|5|4|5|6|2,5|1,5|5",
        mel: "3'-2'1'6---|2'-1'75---|1'-764---|5-672'---|3'-2'1'6-1'-|4'-3'2'7-2'-|3'-5'-4'-2'-|2'---7-5-" },
    },
  },

  // ---- victory and credits: the motif at full height
  victory: {
    bpm: 126, root: 60, mode: 'major', form: ['A', 'B', 'A'],
    inst: { mel: 'brass', harm: 'flute', comp: 'pluck', pad: 'strings', bass: 'bass' }, oct: { mel: 1, comp: 0, bass: -1, pad: 0 },
    mix: { mel: 1, comp: 0.5, pad: 0.55, bass: 0.85, drums: 0.8 },
    pats: {
      a: { bass: "1-1-5-1-", comp: "151'5 3'51'5", drums: { kick: "x...x...", snare: "..x...x.", hat: "x.x.x.x.", conga: ".x...x.x" } },
      b: { bass: "1---5---", comp: "151'5 3'51'5", drums: { kick: "x.......", shaker: "x.x.x.x.", conga: "..x..xx." } },
    },
    sec: {
      A: { pat: 'a', harm: 1, ch: "1|1,5|4|5|1|6|4,5|1",
        mel: "356-1'65-|35653-2-|461'-2'1'6-|7-2'-5'---|356-1'65-|61'2'-3'2'1'-|4'-3'2'7-2'-|1'---551'-" },
      B: { pat: 'b', ch: "4,1|2,1|4,1|5|4,1|2|1,5|1",
        mel: "6-1'65-3-|4-643-1-|6-1'65-1'-|2'--1'7-5-|6-1'65-3-|4-61'2'-4'-|3'-1'-2'-7-|1'---...." },
    },
  },
};
// aliases so every level's `music` key resolves
TUNES.hub_moss = TUNES.hub;

// Short stingers, all cut from the motif. { bpm, root, mode, inst, line, duck (seconds the music dips) }
export const JINGLES = {
  rescue: { bpm: 168, root: 72, mode: 'major', inst: 'bell', line: "3561'-3'-", pad: [1, 3, 5], duck: 1.7 },
  dragon: { bpm: 152, root: 67, mode: 'major', inst: 'flute', line: "356-1'65-|3'-----..", second: 'bell', pad: [1, 3, 5], duck: 2.6 },
  sunstone: { bpm: 150, root: 67, mode: 'major', inst: 'bell', line: "51'3'5'-1''-", pad: [1, 5], duck: 1.8 },
  mission: { bpm: 160, root: 64, mode: 'major', inst: 'pluck', line: "135-", duck: 0.8 },
  missionDone: { bpm: 150, root: 64, mode: 'major', inst: 'mallet', line: "5671'-3'-1'---", second: 'bell', pad: [1, 3, 5], duck: 2.0 },
  secret: { bpm: 176, root: 76, mode: 'lydian', inst: 'glass', line: "5364-1'-", duck: 1.0 },
  exit: { bpm: 138, root: 60, mode: 'major', inst: 'brass', line: "356-1'65-|1'-----..", second: 'bell', pad: [1, 3, 5], duck: 2.6 },
  milestone: { bpm: 120, root: 62, mode: 'major', inst: 'brass', line: "356-1'65-|61'2'-3'2'1'-|4'-3'2'7-2'-|1'-------", second: 'bell', pad: [1, 3, 5], duck: 4.2 },
};
