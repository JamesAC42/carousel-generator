// "Contrast" reels: a short story told in shots, one word (or one casual/polite pair) per shot,
// with a counter (3/8), in the style of the opposites and polite-vs-casual reels that do well on Instagram.
//   mode "words": one word per shot (opposites come in pairs of shots: 커요, then 작아요).
//   mode "pairs": one meaning per shot, said two ways (labels from pairLabels: "To a friend", "To your boss").
// The author writes contrast/<slug>.json; scripts/make-contrast.mjs draws the stills, voices them, adds timings and renders.
// A shot can carry an animated clip (clip: public/ path, e.g. made from the still with MiniMax H3); without one the still slowly zooms.

export type ContrastWord = {
  ko: string;            // Korean shown big
  en: string;            // meaning under it
};

export type ContrastShot = {
  caption: string;       // one line of story at the top ("She asked for a small coffee.")
  say?: string;          // narration before the word(s); the first shot's hook line
  prompt?: string;       // still to draw (the 3D cast sheet is always the reference)
  motion?: string;       // image-to-video prompt for the shot's clip (for the PC's MiniMax H3)
  image?: string;        // public/ path (set by make-contrast.mjs)
  clip?: string;         // public/ path of an animated clip for this shot
  words: ContrastWord[]; // "words" mode: one; "pairs" mode: two (casual, polite)
  // added by make-contrast.mjs
  start?: number;
  end?: number;
  wordAt?: number[];     // when each word appears (absolute seconds)
  audio?: { src: string; at: number }[];
};

export type ContrastVideo = {
  slug: string;
  mode: 'words' | 'pairs';
  title: string;         // end card heading ("8 opposites from one bad coffee order")
  pairLabels?: [string, string];
  shots: ContrastShot[];
  outro?: string;        // end card line ("Save this for later")
  music?: string;
  musicVolume?: number;
  sfx?: { src: string; shot: number; at?: number; volume?: number }[];
  // added by make-contrast.mjs
  outroStart?: number;
  duration?: number;
};
