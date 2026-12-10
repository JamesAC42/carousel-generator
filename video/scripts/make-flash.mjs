#!/usr/bin/env node
// Makes a "flash" video (src/flash/types.ts): draws each item's picture, voices it, times it and renders.
//   node scripts/make-flash.mjs flash/<slug>.json [--no-render] [--redraw key,key] [--beats-only]
// Beat mode needs a music file with a steady beat; its beat times are found with librosa (pip install librosa).
// Env: OPENAI_IMAGE_MODEL / OPENAI_IMAGE_QUALITY (default gpt-image-2.5-flare, low), FLASH_VOICE.
import './env.mjs';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--'));
const redraw = new Set((args[args.indexOf('--redraw') + 1] ?? '').split(',').filter(Boolean));
const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const PUB = path.join(ROOT, 'public');
const video = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
const dir = path.join(PUB, 'flash', video.slug);
fs.mkdirSync(dir, { recursive: true });

const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || video.imageModel || 'gpt-image-2.5-flare';
const IMAGE_QUALITY = process.env.OPENAI_IMAGE_QUALITY || video.imageQuality || 'low';
const VOICE = process.env.FLASH_VOICE || video.voice || 'PStJ2DzQnh8zxG5PDf1s'; // Lyan: warm, casual (James's pick, Dec 9)
const OPENAI = { Authorization: `Bearer ${process.env.OPENAI_API_KEY || 'proxy'}` };
const ELEVEN = { 'xi-api-key': process.env.ELEVENLABS_API_KEY || 'proxy' };

const STYLE = 'A single Japanese comedy manga panel in full color, in an original style: clean confident brush-pen ink outlines with varied line weight, ' +
  'flat cel colors with a light halftone screentone dot texture, simple loose backgrounds, soft pastel palette on off-white paper. Goofy, cute slice-of-life gag comedy, ' +
  'expressive deformed reaction faces where it is funny. Not glossy, not painterly, no 3D look. ' +
  'The girl is the character in the first reference (short black bob with bangs) drawn in this manga style; she is spacey, sweet and deadpan. ' +
  'ONE single image, not a comic page. No text, no letters, no speech bubbles, no sound-effect lettering, no panel borders.';
const KKACHI = ' Kkachi, the magpie, is in this picture, drawn exactly like the magpie on the character sheet reference: very round body, round black head with a small feather tuft, ' +
  'white face and belly, small grey beak, pink cheeks, NO long tail, a short scarf striped red, yellow and blue. Only one magpie. It never talks.';

async function ok(res) {
  if (!res.ok) throw new Error(`${res.url}: ${res.status} ${(await res.text()).slice(0, 400)}`);
  return res;
}

function small(ref) {
  const out = path.join(os.tmpdir(), `ref512-${process.pid}-${Math.random().toString(36).slice(2)}.png`); // unique: parallel runs must not share it
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(PUB, ref), '-vf', 'scale=512:512:force_original_aspect_ratio=decrease', out]);
  return out;
}

async function draw(key, it) {
  console.log(`Drawing ${key}...`);
  const form = new FormData();
  form.append('model', IMAGE_MODEL);
  form.append('quality', IMAGE_QUALITY);
  form.append('size', '1024x1024');
  form.append('prompt', `${STYLE}${it.kkachi ? KKACHI : ' No magpie, no penguin, no mascot bird.'} ${it.prompt}`);
  for (const ref of [`build/refs/sora-${it.sora ?? 'neutral'}.png`, ...(it.kkachi ? ['build/refs/kkachi-manga.jpg'] : [])])
    form.append('image[]', new Blob([fs.readFileSync(small(ref))], { type: 'image/png' }), `${path.basename(ref)}.png`);
  const res = await ok(await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: OPENAI, body: form }));
  const png = path.join(dir, `${key}.png`);
  fs.writeFileSync(png, Buffer.from((await res.json()).data[0].b64_json, 'base64'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', png, '-q:v', '3', path.join(dir, `${key}.jpg`)]);
  fs.rmSync(png);
}

const dur = f => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

async function tts(text, lang) {
  const settings = { stability: 0.5, similarity_boost: 0.75, style: 0.3, speed: lang === 'ko' ? 0.95 : 1.1, ...(video.voiceSettings ?? {}) };
  const hash = crypto.createHash('sha1').update(`${VOICE}|${lang}|${JSON.stringify(settings)}|${text}`).digest('hex').slice(0, 10);
  const out = path.join(dir, `vo-${hash}.mp3`);
  if (!fs.existsSync(out)) {
    console.log(`Voicing (${lang}): ${text}`);
    const res = await ok(await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
      method: 'POST', headers: { ...ELEVEN, 'content-type': 'application/json' },
      body: JSON.stringify({ text, model_id: 'eleven_v4', language_code: lang, voice_settings: settings })
    }));
    const raw = out.replace('.mp3', '.raw.mp3');
    fs.writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
    // trim the silence the voice leaves at both ends, so the word lands on the beat
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-af',
      'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', '-b:a', '160k', out]);
    fs.rmSync(raw);
  }
  return { src: path.relative(PUB, out), len: dur(out) };
}

// ---------- art ----------
await Promise.all(video.items.map((it, i) => {
  const key = `item-${i + 1}`;
  it.image = `flash/${video.slug}/${key}.jpg`;
  return (redraw.has(key) || !fs.existsSync(path.join(PUB, it.image))) && it.prompt ? draw(key, it) : null;
}));

// ---------- timing ----------
if (video.mode === 'beat') {
  if (!video.beats) {
    const py = `import librosa,json,sys\ny,sr=librosa.load(sys.argv[1])\nt,b=librosa.beat.beat_track(y=y,sr=sr,units='time')\nprint(json.dumps([round(float(x),3) for x in b]))`;
    video.beats = JSON.parse(execFileSync('python3', ['-c', py, path.join(PUB, video.music)]).toString());
  }
  const B = video.beats, per = video.beatsPerItem ?? 4;
  let intro = video.introBeats ?? 4;
  if (video.intro) {
    const a = await tts(video.intro, 'en');
    video.introAudio = [{ src: a.src, at: 0.1 }];
    // leave a breath (about 0.6s) after the intro line before the first form, rounded up to the next half bar
    while (B[intro] < 0.1 + a.len + 0.6) intro += 2;
  }
  for (const [i, it] of video.items.entries()) {
    it.start = B[intro + i * per];
    it.end = B[intro + (i + 1) * per];
    const a = await tts(it.ko, 'ko');
    it.audio = [{ src: a.src, at: it.start + 0.04 }];
  }
  video.outroStart = video.items.at(-1).end;
  const endBeat = intro + video.items.length * per + (video.outroBeats ?? 8);
  if (!B[endBeat]) throw new Error(`The music has ${B.length} beats; this video needs ${endBeat + 1}. Use longer music or fewer beats per item.`);
  video.duration = B[endBeat];
} else {
  let t = 0;
  if (video.intro) { const a = await tts(video.intro, 'en'); video.introAudio = [{ src: a.src, at: 0.15 }]; t = 0.15 + a.len + 0.35; }
  for (const it of video.items) {
    it.start = t;
    it.audio = [];
    let at = t + 0.3;
    if (it.label) { const a = await tts(`${it.label}:`, 'en'); it.audio.push({ src: a.src, at }); at += a.len + 0.3; }
    const k = await tts(it.ko, 'ko'); it.audio.push({ src: k.src, at }); at += k.len;
    t = it.end = at + 0.8;
  }
  video.outroStart = t;
  if (video.outro) { const a = await tts(video.outroSay ?? video.outro, 'en'); video.items.at(-1).audio.push({ src: a.src, at: t + 0.6 }); t += 0.6 + a.len; }
  video.duration = t + 2.2;
}

const timed = path.join(dir, 'video.json');
fs.writeFileSync(timed, JSON.stringify(video, null, 2));
console.log(`Wrote ${path.relative(ROOT, timed)} (${video.duration.toFixed(1)}s)`);

if (!args.includes('--no-render')) {
  const out = path.join(ROOT, 'out', 'flash', `${video.slug}.mp4`);
  execFileSync('node', ['render.mjs', timed, out], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, RENDER_COMPOSITION: 'Flash' } });
}
