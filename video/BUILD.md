# "Build the sentence" videos

A vertical short where something silly happens to Sora, and a narrator builds the Korean sentence
for it one fix at a time: "you want to say X, so you take these words... but it already happened,
so you change the ending to..." The characters never talk. The sound is the narration, a few sound
effects and a quiet music bed. It ends with the scene paying off and "and now you've said X in
Korean", then a short hanbokstudy.com card.

```
node scripts/make-build.mjs build/<slug>.json
```

That draws any missing scene art, voices each beat, adds sound effects, and renders
`out/build/<slug>.mp4`. Run it from `video/`. Keys: `OPENAI_API_KEY` (scene art) and
`ELEVENLABS_API_KEY` (narration, sound effects), in the environment or `.env`
(see AGENTS.md). With keys injected by a proxy, run node with `NODE_USE_ENV_PROXY=1`.
Set `CHROME_PATH` if Remotion can't download its own Chrome.

`--no-render` stops after writing the timed JSON (`public/build/<slug>/video.json`), so you can
check it in `npm run studio` (composition `BuildSentence`) first. `--redraw <scene>` draws a scene
again. Narration is cached by its text, so editing one beat re-voices only that beat.

## Writing a script

See `build/seagull.json` and `build/cat-chicken.json`.

- `hook`: the big text over the first two seconds. Short and lowercase, like a TikTok caption.
- `target`: the sentence you end on, in Korean and in English. The English is shown on the board
  the whole time ("You want to say...").
- `scenes`: 2 or 3 pictures. `tall` ones (1024×1536) fill the screen for the opening and the
  payoff; `wide` ones (1536×1024) sit above the board while the sentence is built. Each has a
  `prompt` (drawn in the sticker style of `public/build/style-ref.jpg`, which is also where Sora's
  look comes from) and an `image` path under `public/`. `focus` is a CSS object-position for
  when a tall picture is shown above the board.
- `beats`: one narration line each.
  - `say`: what the narrator says. Put a `|` where the board should change; the tiles move as the
    narrator reaches that word.
  - `tokens`: the whole sentence after this beat's fix. Each tile has an `id`, `ko`, an English
    gloss `en`, a `kind` (noun, pronoun, verb, ending, particle, adverb, number, counter: this sets
    the color) and `join: true` for a particle or ending that sticks to the tile before it.
    Keep a tile's `id` across beats and it slides to its new place, or flips when its text changes.
    New ids pop in. To squish two tiles into one, drop one and add `"merge": { "gone-id": "kept-id" }`.
  - `hi`: tile ids to highlight. By default the new and changed tiles light up and the rest dim.
  - `note`: one short line under the board. Korean in it is shown in orange.
  - `scene`, `layout` (`full` for a picture beat, otherwise the board stays up), `shake`
    (seconds of camera shake), `sfx` (`[{ "name": "seagull", "at": 1.6 }]`, `at` can be seconds,
    `"change"` or `"end"`).
  - The last beat has `"final": true` and says "And now you've said, ..., in Korean." The tiles
    light up one by one while the Korean is read.

Sound effects live in `public/sfx/`. A name that isn't there yet is generated from its prompt in
`public/sfx/sfx-prompts.json`, so add a prompt there for a new one.

### Manga mode (the current look)

See `build/subway.json` and the batch scripts (`bangs`, `microwave`, `popular`, `tomorrow`, `spicy`).

- Top-level `style: "manga"` draws every scene as a color gag-manga panel. Other styles: `sticker`
  (flat chibi) and `anime` (painted).
- `voice` (ElevenLabs voice id; James picked Jessica `cgSgspJ2msm6clMCkdW9`), `voiceSettings`
  (merged into the TTS settings, e.g. `{ "stability": 0.35, "style": 0.3, "speed": 1.12 }`),
  `tempo` (ffmpeg speed-up after TTS, 1.0 = none), `sfxScale` (multiplies every sound effect,
  0.35 is about right), `music` + `musicVolume` (the music ducks under the narration on its own).
  Audio tags like `[deadpan]` in `say` steer the voice and aren't spoken.
- A scene can set `sora: "<expr>"` to use `public/build/refs/sora-<expr>.png` as the reference, and
  `kkachi: true` to add Kkachi's reference sheet. Scenes without `kkachi` are told to draw no bird.
  For a Kkachi-only panel, say in the prompt that the girl is not in it.
- A beat can show `panels` (scene keys) on a manga `page` (`1`, `2h`, `2v`, `3L`, `3T`, `3v`, see
  `src/build/MangaPage.tsx`). Panels appear one by one; `panelAt` sets when, in seconds.
- Order (since Dec 4): a cold open, then the build, then the final beat, 30 to 40 seconds in all.
  The first beat has `"open": true`, one panel (the funniest picture) and the finished sentence as
  its `tokens`, and says "How do you say, ..., in Korean?". The question card and the Korean are on
  screen from frame 0, because TikTok viewers of the first batch left at 0:02, before the old
  story intro said it was about Korean. The next beat breaks the sentence back into dictionary words.
  The story plays out in the panels behind the build. `endCard` shortens the closing card (1.6).
  See `build/liked.json` or `build/spicy-short.json`. The older `"ask": true` beat (card after a
  narrated situation) still works.
- Narration: English and Korean runs in a line are voiced as separate takes with `language_code`
  set (one mixed take made the voice say English words with Korean sounds), joined with pauses:
  `gapShort` (0.12s) and `gapStop` (0.3-0.4s, after a full stop). `pad` is the gap between beats.
  `splitLanguages: false` turns this off. Start each fix with what it's about ("Now the particles.",
  "Next, the tense.") so a viewer can follow; James found a bare "it happened, so..." too fast.
- A tile with `keep: true` gets a space before it but never starts a new line (사 오다).
- Tiles pop as the narrator says them (matched by the Hangul in `say`), so name each word in the
  narration when it first appears.

## Rules for the content

- One silly situation that reads with no cultural context, then a sentence a learner would
  really want to say about it. 6 to 9 fixes is about a minute.
- Every fix is one idea: word order, a particle, politeness, tense, an adverb, a counter, an
  auxiliary verb. Say why in plain words ("it already happened, so...").
- Check the final sentence and each in-between gloss with Hanbok's analysis before rendering. The
  in-between sentences don't have to be correct Korean (that's the point of the fixes), but every
  claim the narrator makes does.
- Plain copy. No "let's dive in", no AI-sounding lines.

## Image cost

Panels are drawn with `gpt-image-2.5-flare` at `low` quality, and the reference images are shrunk to 512px first. In side-by-side tests this looked the same as `gpt-image-2` at medium, at about $0.01 a panel instead of $0.06 (December 2026 prices). Set `OPENAI_IMAGE_MODEL` / `OPENAI_IMAGE_QUALITY`, or `imageModel` / `imageQuality` in the json, to change it. Nano Banana 3 costs about $0.05 a panel once its thinking tokens are counted, so it isn't the cheaper option.

## Flash videos (`scripts/make-flash.mjs`, composition `Flash`)

These are short list videos, written as `flash/<slug>.json` (see `src/flash/types.ts`):
- `mode: "beat"`: one verb and its forms, cut hard to a music beat. Beat times come from librosa (`pip install librosa`); each form lasts `beatsPerItem` beats, and the part that changed (`hl`) is shown in red.
- `mode: "list"`: one list, with the character in a new outfit for each item, paced by the narration (an English `label`, then the Korean).

Both open on a grid of every picture and end on a recap card. Run `node scripts/make-flash.mjs flash/meokda.json` to make one.

## Conjugate videos

`node scripts/make-conj.mjs conj/<slug>.json [--no-render] [--redraw w1-dict,w2-final]` renders the Conj composition (src/conj/) to out/conj/<slug>.mp4.
A themed set of verbs, each built from its dictionary form one piece at a time with the breakdown page's own word build (src/conj/wb/ is a copy of hanbok app/src/lib/{hangulStrokes,wordBuild,wordBuildDraw,conjugationText}.js; recopy when the site changes): letters are strokes, so ㅏ and ㅆ slide into 오, 다 tips and falls, one colour per step. The English meaning changes as each piece lands; a path with Kkachi as the knob and a numbered note follow the steps. `hookWord` picks which finished word the cold open shows. It opens on the first verb's finished form (cold open) and ends on a cheat sheet of the theme's verbs. Each verb gets two pictures, one for the dictionary meaning and one for the finished form, drawn with the cheap model. Lyan's voice, caper-1 music. Colors are Bright Path from the Hanbok app.
