// "Build the sentence" videos: a silly scene, then a Korean sentence built one fix at a time.
// The author writes a script (build/<slug>.json, see BUILD.md); scripts/make-build.mjs adds the
// timings, audio and art paths and passes the result to the BuildSentence composition.

export type TokenKind = 'noun' | 'verb' | 'particle' | 'ending' | 'adverb' | 'number' | 'counter' | 'pronoun';

export type Token = {
  id: string;        // the same id across steps = the same tile (it moves, or flips when its text changes)
  ko: string;
  en?: string;       // small gloss under the tile
  kind: TokenKind;
  join?: boolean;    // stuck to the tile before it (particles, endings): no space
  keep?: boolean;    // a space before it, but never on a new line (e.g. 사 오다)
};

export type Sfx = { name: string; at: number | 'change'; volume?: number };

export type Beat = {
  scene?: string;          // key in video.scenes; omitted = keep the previous scene
  layout?: 'full' | 'split'; // default: split once the board has tokens, full before
  say: string;             // narration. A "|" marks when the board changes (default: right away)
  tokens?: Token[];        // the sentence after this beat's fix; omitted = unchanged
  hi?: string[];           // tile ids to highlight (default: new and changed tiles)
  merge?: Record<string, string>; // removed tile id -> tile id it slides into
  note?: string;           // short sticky note under the board
  shake?: number;          // seconds of camera shake at the start of the beat
  sfx?: Sfx[];
  panels?: string[];       // manga mode: scene keys shown as panels, appearing one by one
  page?: string;           // panel layout, see PAGES in MangaPage.tsx (1, 2h, 2v, 3L, 3T, 3v)
  panelAt?: number[];      // seconds into the beat each panel appears (default: spread out)
  ask?: boolean;           // shows the "How do you say ... in Korean?" card over the picture
  open?: boolean;          // cold open (first beat only): the question card and the finished sentence are on screen from frame 0
  final?: boolean;         // the "and now you've said..." beat
  // added by make-build.mjs
  start?: number;          // seconds from the start of the video
  duration?: number;
  change?: number;         // seconds into the beat when the board changes
  audio?: string;          // public/ path of the narration
  words?: { text: string; start: number; end: number }[]; // relative to the beat start
};

export type SceneArt = { prompt?: string; shape?: 'tall' | 'wide' | 'square'; image?: string; focus?: string; sora?: string; kkachi?: boolean; refs?: string[] };

export type BuildVideo = {
  slug: string;
  hook: string;            // big text over the first beat
  target: { ko: string; en: string };
  scenes: Record<string, SceneArt>;
  beats: Beat[];
  music?: string;          // public/ path
  musicVolume?: number;
  sfx?: { name: string; start: number; volume?: number }[]; // added by make-build.mjs, absolute
  endCard?: number;        // seconds of the hanbokstudy.com card at the end (default 2.2)
  duration?: number;
};
