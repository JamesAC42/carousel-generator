// Makes a "build the sentence" video from a script: node scripts/make-build.mjs build/<slug>.json
//
// 1. Scene art: any scene whose image file is missing is drawn with the OpenAI image API from its
//    prompt, in the flat sticker style of public/build/style-ref.jpg (Sora's look comes from there too).
// 2. Narration: one ElevenLabs take per beat, with character timestamps (cached by text, so only
//    beats you edit are re-voiced). The timestamps drive the captions and when the board changes.
// 3. Sound effects: added automatically (pop, flip, swoosh, whoosh, chime) plus any the script asks
//    for; a missing effect named in sfx-prompts.json is generated with ElevenLabs sound generation.
// 4. Renders BuildSentence to out/build/<slug>.mp4 (and a cover, out/build/<slug>.jpg).
//
// Flags: --no-render (stop after the timed JSON), --redraw <scene> (draw that scene again).
// Env: BUILD_VOICE (ElevenLabs voice id), BUILD_TTS_MODEL, OPENAI_IMAGE_MODEL, OPENAI_IMAGE_QUALITY (or imageModel / imageQuality in the json).
import './env.mjs';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync } from 'child_process';

const args = process.argv.slice(2);
const scriptFile = args.find(a => a.endsWith('.json'));
if (!scriptFile) { console.error('Usage: node scripts/make-build.mjs build/<slug>.json [--no-render] [--redraw <scene>]'); process.exit(1); }
const redraw = new Set(args.flatMap((a, i) => a === '--redraw' ? [args[i + 1]] : []));
const video = JSON.parse(fs.readFileSync(scriptFile, 'utf8'));
const PUB = path.resolve('public');
const dir = path.join(PUB, 'build', video.slug);
fs.mkdirSync(dir, { recursive: true });

const VOICE = process.env.BUILD_VOICE || video.voice || 'iP95p4xoKVk53GoZ742B'; // "Chris": calm, dry narrator
const TTS_MODEL = process.env.BUILD_TTS_MODEL || 'eleven_v4';
// gpt-image-2.5-flare at low quality with 512px references looks the same as gpt-image-2 medium in these panels
// and costs about a sixth as much (~$0.01 a panel against ~$0.06, Dec 2026 prices).
const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || video.imageModel || 'gpt-image-2.5-flare';
const IMAGE_QUALITY = process.env.OPENAI_IMAGE_QUALITY || video.imageQuality || 'low';
const REF_MAX = 512; // references are shrunk to this many pixels on the long side: they only need to show the character
const ELEVEN = { 'xi-api-key': process.env.ELEVENLABS_API_KEY || 'proxy' };
const OPENAI = { Authorization: `Bearer ${process.env.OPENAI_API_KEY || 'proxy'}` };

const STYLES = {
  // flat chibi stickers (the first two samples)
  sticker: {
    refs: ['build/style-ref.jpg'],
    text: 'Match the first reference image exactly: the same cute flat-vector chibi style, thick soft dark outlines, flat colors, ' +
      'simple shapes, big heads, rosy cheeks, clean sticker look, flat pastel background with minimal simple shapes and lots of clean empty space. ' +
      'The girl is the same character (short black bob with bangs, cream jeogori with a slate-blue collar and bow, slate-blue chima) unless the scene says otherwise. ' +
      'Comedic and expressive. No text, no letters, no logos anywhere.'
  },
  // painted anime: clean cel-shaded characters over softly painted backgrounds
  anime: {
    refs: ['build/refs/sora-neutral.png'],
    text: 'When the scene has the girl, she is the character in the first reference image: keep her exact look (short black bob with bangs, cream jeogori with a slate-blue collar and bow, ' +
      'slate-blue chima) unless the scene says otherwise. Draw a polished anime illustration in the same clean cel-shaded style, over a softly painted, ' +
      'detailed background with warm natural light, like a frame from a slice-of-life anime film. Expressive face and body language. ' +
      'Any other reference images show characters or objects that must look exactly the same. No text, no letters, no captions, no speech bubbles, no logos anywhere.'
  }
};
  // color gag manga: ink lines, flat colors, screentone, deformed reaction faces
STYLES.manga = {
  refs: ['build/refs/sora-neutral.png'],
  text: 'A single Japanese comedy manga panel in full color, in an original style: clean confident brush-pen ink outlines with varied line weight, ' +
    'flat cel colors with a light halftone screentone dot texture, simple loose backgrounds, soft pastel palette on off-white paper. Goofy, cute slice-of-life gag comedy. ' +
    'Reaction shots and close-ups use deformed comedic faces (dot eyes, blank stares, tiny or huge mouths, sweat drops, speed lines); in normal shots faces are drawn normally. ' +
    'Not glossy, not painterly, no airbrushed gradients, no 3D look, not generic digital art. ' +
    'When the scene has the girl, she is the character in the first reference (short black bob with bangs, cream jeogori with a slate-blue collar and bow, slate-blue chima) drawn in this manga style; ' +
    'she is spacey, airheaded, sweet and deadpan. ' +
    'Other reference images show characters that must look the same. ' +
    'ONE single image, not a comic page: no grid, no inset panels, no small extra heads or reaction faces around the edges. Only the characters the scene describes, each drawn once. ' +
    'No text, no letters, no speech bubbles, no sound-effect lettering, no panel borders or frames.'
};
const STYLE = STYLES[video.style || 'sticker'];

async function ok(res) {
  if (!res.ok) throw new Error(`${res.url}: ${res.status} ${(await res.text()).slice(0, 400)}`);
  return res;
}

// ---------- 1. scene art ----------
// Scenes that use another scene as a reference wait for it; the rest are drawn in parallel.
async function draw(key, art) {
  const file = path.join(PUB, art.image);
  if (!art.prompt) throw new Error(`Scene "${key}" has no image at ${art.image} and no prompt to draw it from`);
  console.log(`Drawing scene "${key}"...`);
  // The girl's reference only goes in when the scene has her; otherwise the model puts her in other people's panels.
  const hasGirl = Boolean(art.sora) || /\bthe girl\b/i.test(art.prompt.replace(/the girl is NOT in this panel/i, ''));
  const form = new FormData();
  form.append('model', IMAGE_MODEL);
  // Kkachi, the magpie, only where a scene asks for it, locked to its manga sheet; elsewhere no mascot birds
  // (the image model otherwise invents look-alike birds).
  const kkachi = art.kkachi
    ? ' Kkachi, the magpie, is in this panel, drawn exactly like the magpie on the character sheet reference: very round body, round black head with a small feather tuft, white face and belly, small grey beak, pink cheeks, NO long tail, a short scarf striped red, yellow and blue. Only one magpie. It never talks; it is the exasperated straight man.'
    : ' No magpie, no penguin, no mascot bird in this panel.';
  form.append('prompt', `${STYLE.text}${video.style === 'manga' ? kkachi : ''}${hasGirl ? '' : ' The black-haired girl is NOT in this picture.'} ${art.prompt}`);
  form.append('size', art.shape === 'wide' ? '1536x1024' : art.shape === 'square' ? '1024x1024' : '1024x1536');
  form.append('quality', IMAGE_QUALITY);
  // art.refs: extra references, e.g. an earlier scene so a creature or room stays the same
  const refs = [...(art.sora ? [`build/refs/sora-${art.sora}.png`] : hasGirl ? STYLE.refs : []), ...(art.kkachi ? ['build/refs/kkachi-manga.jpg'] : []), ...(art.refs ?? [])];
  for (const ref of refs) {
    const small = path.join(os.tmpdir(), `ref${REF_MAX}-${process.pid}-${key}-${ref.replace(/[\/]/g, '_')}.png`); // per process and scene: parallel runs must not share it
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(PUB, ref), '-vf', `scale=${REF_MAX}:${REF_MAX}:force_original_aspect_ratio=decrease`, small]);
    form.append('image[]', new Blob([fs.readFileSync(small)], { type: 'image/png' }), `${path.basename(ref)}.png`);
    fs.rmSync(small);
  }
  // no references (a scene without our characters): plain generation
  const res = await ok(refs.length
    ? await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: OPENAI, body: form })
    : await fetch('https://api.openai.com/v1/images/generations', { method: 'POST', headers: { ...OPENAI, 'content-type': 'application/json' },
      body: JSON.stringify({ model: IMAGE_MODEL, prompt: form.get('prompt'), size: form.get('size'), quality: IMAGE_QUALITY }) }));
  const png = path.join(dir, `${key}.png`);
  fs.writeFileSync(png, Buffer.from((await res.json()).data[0].b64_json, 'base64'));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', png, '-q:v', '3', file]);
  fs.rmSync(png);
}
const todo = Object.entries(video.scenes).filter(([key, art]) => redraw.has(key) || !fs.existsSync(path.join(PUB, art.image)));
const drawnLater = new Set(todo.map(([, art]) => art.image));
const first = todo.filter(([, art]) => !(art.refs ?? []).some(r => drawnLater.has(r)));
const second = todo.filter(x => !first.includes(x));
await Promise.all(first.map(([k, a]) => draw(k, a)));
await Promise.all(second.map(([k, a]) => draw(k, a)));

// ---------- 2. narration ----------
const PAD = video.pad ?? 0.3;
// ElevenLabs caps speed at 1.2; ffmpeg speeds the take up a little more (pitch kept), to the pace these videos need.
const TEMPO = Number(process.env.BUILD_TEMPO || video.tempo || 1.1);
// video.voiceSettings: lower stability and a little style make the read more natural and expressive.
// Audio tags like [deadpan] or [amused] in a line steer the delivery; they aren't spoken or captioned.
const VOICE_SETTINGS = { stability: 0.5, similarity_boost: 0.75, speed: 1.2, ...(video.voiceSettings ?? {}) };
// video.sfxScale turns every sound effect down (or up) together
const SFX_SCALE = video.sfxScale ?? 1;
const clean = s => s.replace(/\|/g, '').replace(/\s+/g, ' ').trim();

async function tts(text, lang) {
  const hash = crypto.createHash('sha1').update(`${VOICE}|${TTS_MODEL}|${TEMPO}|${JSON.stringify(VOICE_SETTINGS)}|${lang ?? ''}|${text}`).digest('hex').slice(0, 10);
  const base = path.join(dir, `vo-${hash}`);
  if (!fs.existsSync(`${base}.json`)) {
    console.log(`Voicing${lang ? ` (${lang})` : ''}: ${text}`);
    const body = { text, model_id: TTS_MODEL, voice_settings: VOICE_SETTINGS };
    if (lang) body.language_code = lang;
    const res = await ok(await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST', headers: { ...ELEVEN, 'content-type': 'application/json' }, body: JSON.stringify(body)
    }));
    const out = await res.json();
    fs.writeFileSync(`${base}.raw.mp3`, Buffer.from(out.audio_base64, 'base64'));
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${base}.raw.mp3`, '-filter:a', `atempo=${TEMPO}`, '-b:a', '160k', `${base}.mp3`]);
    fs.rmSync(`${base}.raw.mp3`);
    const scale = x => x / TEMPO;
    const a = out.alignment;
    fs.writeFileSync(`${base}.json`, JSON.stringify({ ...a,
      character_start_times_seconds: a.character_start_times_seconds.map(scale),
      character_end_times_seconds: a.character_end_times_seconds.map(scale) }));
  }
  const a = JSON.parse(fs.readFileSync(`${base}.json`, 'utf8'));
  const length = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `${base}.mp3`]).toString());
  return { file: `${base}.mp3`, alignment: a, length };
}

// One take of a line that mixes English and Korean makes the model slip into Korean sounds on English
// words ("four words" came out "four wols"). So each English run and each Korean run is voiced on its
// own with its language set, and the takes are joined with short pauses (longer after a full stop).
const HANGUL_RUN = /[\u3131-\u318E\uAC00-\uD7A3]+(?:[\s,.!?:~]*[\u3131-\u318E\uAC00-\uD7A3]+)*[,.!?:~]*/g;
function segments(text) {
  const segs = [];
  let last = 0, m;
  const pushEn = (from, to) => {
    const raw = text.slice(from, to);
    const lead = raw.length - raw.trimStart().length;
    const t = raw.trim();
    if (t && !/^\[[^\]]*\]$/.test(t)) segs.push({ text: t, lang: 'en', at: from + lead });
  };
  HANGUL_RUN.lastIndex = 0;
  while ((m = HANGUL_RUN.exec(text))) { pushEn(last, m.index); segs.push({ text: m[0], lang: 'ko', at: m.index }); last = m.index + m[0].length; }
  pushEn(last, text.length);
  return segs;
}
const GAP_SHORT = video.gapShort ?? 0.12, GAP_STOP = video.gapStop ?? 0.4;

async function narrate(text) {
  if (video.splitLanguages === false || !/[\u3131-\u318E\uAC00-\uD7A3]/.test(text) || !/[A-Za-z]/.test(text.replace(/\[[^\]]*\]/g, ''))) {
    const { file, alignment, length } = await tts(text, video.splitLanguages === false ? undefined : /[A-Za-z]/.test(text) ? 'en' : 'ko');
    return { audio: path.relative(PUB, file), alignment, length };
  }
  const segs = segments(text);
  // an audio tag right before a segment steers that segment
  for (const sg of segs) {
    const before = text.slice(0, sg.at).match(/(\[[^\]]*\])\s*$/);
    if (before) sg.say = `${before[1]} ${sg.text}`;
  }
  const takes = [];
  for (const sg of segs) takes.push(await tts(sg.say ?? sg.text, sg.lang));
  const hash = crypto.createHash('sha1').update(takes.map(x => x.file).join('|') + `|${GAP_SHORT}|${GAP_STOP}`).digest('hex').slice(0, 10);
  const out = path.join(dir, `vo-${hash}-joined.mp3`);
  const starts = [];
  let t = 0;
  const parts = [];
  takes.forEach((tk, i) => {
    starts.push(t);
    parts.push(tk.file);
    t += tk.length;
    if (i < takes.length - 1) {
      const gap = /[.?!:]$/.test(segs[i].text) ? GAP_STOP : GAP_SHORT;
      parts.push(gap);
      t += gap;
    }
  });
  if (!fs.existsSync(out)) {
    const inputs = [], filters = [];
    parts.forEach((p, i) => {
      if (typeof p === 'number') inputs.push('-f', 'lavfi', '-t', String(p), '-i', 'anullsrc=r=44100:cl=mono');
      else inputs.push('-i', p);
      filters.push(`[${i}:a]aformat=sample_rates=44100:channel_layouts=mono[a${i}]`);
    });
    const graph = filters.join(';') + ';' + parts.map((_, i) => `[a${i}]`).join('') + `concat=n=${parts.length}:v=0:a=1[out]`;
    execFileSync('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', graph, '-map', '[out]', '-b:a', '160k', out]);
  }
  // the alignment for the whole line: each segment's characters keep their own timings, shifted
  const n = text.length;
  const cs = new Array(n).fill(null), ce = new Array(n).fill(null);
  segs.forEach((sg, i) => {
    const a = takes[i].alignment;
    const skip = (sg.say ?? sg.text).length - sg.text.length; // a leading audio tag isn't in sg.text
    for (let c = 0; c < sg.text.length; c++) {
      cs[sg.at + c] = starts[i] + (a.character_start_times_seconds[c + skip] ?? 0);
      ce[sg.at + c] = starts[i] + (a.character_end_times_seconds[c + skip] ?? 0);
    }
  });
  let prev = 0;
  for (let c = 0; c < n; c++) { if (cs[c] === null) { cs[c] = prev; ce[c] = prev; } prev = ce[c]; }
  const length = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).toString());
  return { audio: path.relative(PUB, out), alignment: { characters: [...text], character_start_times_seconds: cs, character_end_times_seconds: ce }, length };
}

function words(text, a) {
  // the alignment is per character of the text we sent; group characters into words
  const out = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(text))) {
    const s = m.index, e = m.index + m[0].length - 1;
    if (/^\[[^\]]*\]$/.test(m[0])) continue; // audio tag, not spoken
    out.push({ text: m[0], start: a.character_start_times_seconds[s] ?? 0, end: a.character_end_times_seconds[e] ?? 0 });
  }
  return out;
}

// a cold open starts on frame 0 with the finished sentence already on the board
let t = video.beats[0]?.open ? 0 : 0.15;
const sfx = [];
let prevTokens = [];
let prevScene = null;
for (const beat of video.beats) {
  const text = clean(beat.say);
  const { audio, alignment, length } = await narrate(text);
  beat.audio = audio;
  beat.words = words(text, alignment);
  beat.start = Number(t.toFixed(3));
  // the "|" marker: the board changes as the narrator reaches it
  const mark = beat.say.indexOf('|');
  if (mark >= 0) {
    const before = clean(beat.say.slice(0, mark));
    const idx = Math.min(text.length - 1, before.length + (before.length ? 1 : 0));
    beat.change = Number((alignment.character_start_times_seconds[idx] ?? 0).toFixed(3));
  } else beat.change = beat.open ? 0 : 0.15;
  const speechEnd = alignment.character_end_times_seconds.at(-1) ?? length;
  beat.duration = Number((Math.max(speechEnd, length - 0.1) + (beat.final ? 0.9 : PAD)).toFixed(3));

  // automatic sound effects
  const scene = beat.scene ?? prevScene;
  if (prevScene && scene !== prevScene) sfx.push({ name: 'whoosh', start: t, volume: 0.18 });
  if (beat.tokens) {
    const before = new Map(prevTokens.map(x => [x.id, x]));
    const ids = beat.tokens.map(x => x.id);
    const added = beat.tokens.filter(x => !before.has(x.id));
    const flipped = beat.tokens.filter(x => before.has(x.id) && before.get(x.id).ko !== x.ko);
    const at = t + beat.change;
    if (added.length) sfx.push({ name: 'pop', start: at, volume: 0.22 });
    if (flipped.length) sfx.push({ name: 'flip', start: at, volume: 0.22 });
    const kept = prevTokens.map(x => x.id).filter(id => ids.includes(id));
    if (!added.length && !flipped.length && kept.join() !== ids.filter(id => before.has(id)).join()) sfx.push({ name: 'swoosh', start: at, volume: 0.2 });
    if (beat.merge) sfx.push({ name: 'squish', start: at, volume: 0.22 });
    prevTokens = beat.tokens;
  }
  for (const s of beat.sfx ?? []) {
    const at = s.at === 'change' ? beat.change : s.at === 'end' ? speechEnd : s.at;
    sfx.push({ name: s.name, start: Number((t + at).toFixed(3)), volume: s.volume ?? 0.3 });
  }
  prevScene = scene;
  t += beat.duration;
}
const END_CARD = video.endCard ?? 2.2;
video.duration = Number((t + END_CARD).toFixed(3));
video.sfx = sfx.map(s => ({ ...s, start: Number(s.start.toFixed(3)) }));
video.music ??= `music/bed-${1 + (crypto.createHash('md5').update(video.slug).digest()[0] % 5)}.mp3`;

// ---------- 3. sound effects ----------
const prompts = JSON.parse(fs.readFileSync(path.join(PUB, 'sfx/sfx-prompts.json'), 'utf8'));
for (const name of new Set(sfx.map(s => s.name))) {
  const file = path.join(PUB, 'sfx', `${name}.mp3`);
  if (fs.existsSync(file)) continue;
  const p = prompts[name];
  if (!p) throw new Error(`No sound effect "${name}": add public/sfx/${name}.mp3 or a prompt for it in public/sfx/sfx-prompts.json`);
  console.log(`Making sound effect "${name}"...`);
  const res = await ok(await fetch('https://api.elevenlabs.io/v1/sound-generation', {
    method: 'POST', headers: { ...ELEVEN, 'content-type': 'application/json' },
    body: JSON.stringify({ text: p.text, duration_seconds: p.seconds, prompt_influence: 0.6 })
  }));
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

video.sfx = video.sfx.map(x => ({ ...x, volume: Number(((x.volume ?? 0.3) * SFX_SCALE).toFixed(3)) }));
const timed = path.join(dir, 'video.json');
fs.writeFileSync(timed, JSON.stringify(video, null, 2));
console.log(`Wrote ${path.relative('.', timed)} (${video.duration.toFixed(1)}s)`);

// ---------- 4. render ----------
if (!args.includes('--no-render')) {
  const out = `out/build/${video.slug}.mp4`;
  execFileSync('node', ['render.mjs', timed, out], { stdio: 'inherit', env: { ...process.env, RENDER_COMPOSITION: 'BuildSentence' } });
  // TikTok-ish loudness (about -14 LUFS); the picture is copied untouched
  const tmp = out.replace(/\.mp4$/, '.tmp.mp4');
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', out, '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp]);
  fs.renameSync(tmp, out);
  console.log(`Wrote ${out}`);
}
