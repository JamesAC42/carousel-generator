// "Conjugate" videos: a themed set of verbs, each built from its dictionary form one piece at a time
// (drop -다, add a tense, add an ending), the English meaning changing as each piece lands.
// Opens on the most useful result (cold open), ends on a dense cheat sheet of every verb in the theme.
// The author writes conj/<slug>.json; scripts/make-conj.mjs draws the art, voices it, adds timings and renders.

export type Pic = { prompt: string; sora?: string; kkachi?: boolean; image?: string };

export type ConjStep = {
  drop?: string;         // syllable(s) taken off the end (usually 다)
  add?: string;          // piece that flies in (었, 어요, ㄹ, 고 싶다...)
  result: string;        // the word after this step, contractions applied (마시 + 었 = 마셨)
  label: string;         // short tick label under the slider ("−다", "+었")
  note: string;          // one-line explanation shown in the step card
  en: string;            // meaning after this step
  say?: string;          // narration read during the step as one take, Korean in Hangul: "Add 고 싶다 to mean want to."
  start?: number;        // set by make-conj.mjs
};

export type ConjWord = {
  dict: string;          // dictionary form (앉다)
  en: string;            // its meaning (to sit)
  final: string;         // the finished form, read aloud (여기 앉아도 돼요?)
  finalEn: string;       // what it means (Can I sit here?)
  steps: ConjStep[];
  pics: [Pic, Pic];      // [dictionary meaning, finished meaning]
  // set by make-conj.mjs
  start?: number;
  end?: number;
  done?: number;         // when the last piece has merged
  audio?: { src: string; at: number }[];
};

export type SheetRow = { dict: string; en: string; forms: string[] };

export type ConjVideo = {
  slug: string;
  title: string;         // pill at the top ("4 café verbs")
  hook: string;          // big line on the cold open ("Same verb. New ending. New meaning.")
  intro: string;         // narration over the cold open
  hookWord?: number;     // which word's finished form the cold open shows (default 0); pick the funniest picture
  words: ConjWord[];
  sheet: { title: string; columns: string[]; rows: SheetRow[]; cta: string };
  outro: string;         // narration over the sheet
  music?: string;
  musicVolume?: number;
  voice?: string;
  // set by make-conj.mjs
  introAudio?: { src: string; at: number }[];
  sfx?: { src: string; at: number; volume?: number }[];
  hookEnd?: number;
  sheetStart?: number;
  duration?: number;
};
