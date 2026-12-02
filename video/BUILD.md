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

## Rules for the content

- One silly situation that reads with no cultural context, then a sentence a learner would
  really want to say about it. 6 to 9 fixes is about a minute.
- Every fix is one idea: word order, a particle, politeness, tense, an adverb, a counter, an
  auxiliary verb. Say why in plain words ("it already happened, so...").
- Check the final sentence and each in-between gloss with Hanbok's analysis before rendering. The
  in-between sentences don't have to be correct Korean (that's the point of the fixes), but every
  claim the narrator makes does.
- Plain copy. No "let's dive in", no AI-sounding lines.
