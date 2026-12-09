// "Flash" videos: a short list of Korean forms, one picture each.
//   mode "beat": one verb and its forms, cut hard to a music beat (each item lasts beatsPerItem beats).
//   mode "list": one list ("how to say hi, depending on who"), the character in a new outfit for each item, paced by the narration.
// The author writes flash/<slug>.json; scripts/make-flash.mjs draws the art, voices it, adds timings and renders.

export type FlashItem = {
  ko: string;            // the Korean shown big
  hl?: string;           // part of ko to color (the ending that changed)
  en: string;            // meaning under it
  label?: string;        // list mode: who or when, shown above the Korean and read first ("To a friend")
  prompt?: string;       // picture to draw
  sora?: string;         // Sora reference expression (build/refs/sora-<x>.png)
  kkachi?: boolean;      // Kkachi is in the picture
  image?: string;        // public/ path (set by make-flash.mjs when drawn)
  // added by make-flash.mjs
  start?: number;
  end?: number;
  audio?: { src: string; at: number }[]; // absolute seconds
};

export type FlashVideo = {
  slug: string;
  mode: 'beat' | 'list';
  title: string;         // hook line at the top from frame 0 ("1 verb, 7 ways")
  base?: { ko: string; en: string }; // beat mode: the dictionary form pinned at the top
  intro?: string;        // narration over the title card
  items: FlashItem[];
  outro?: string;        // last card's line ("Follow for more verbs")
  music?: string;
  musicVolume?: number;
  bpm?: number;
  beats?: number[];      // beat times in the music (librosa), seconds
  beatsPerItem?: number;
  introBeats?: number;
  // added by make-flash.mjs
  introAudio?: { src: string; at: number }[];
  outroStart?: number;
  duration?: number;
};
