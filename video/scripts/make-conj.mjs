#!/usr/bin/env node
// Makes a "conjugate" video (src/conj/types.ts): draws two pictures per verb, voices it, times each step and renders.
//   node scripts/make-conj.mjs conj/<slug>.json [--no-render] [--redraw w1-dict,w2-final]
import './env.mjs';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--'));
const redraw = new Set(args.flatMap((a, i) => args[i - 1] === '--redraw' ? a.split(',') : []));
const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const PUB = path.join(ROOT, 'public');
const video = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
const dir = path.join(PUB, 'conj', video.slug);
fs.mkdirSync(dir, { recursive: true });

const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || video.imageModel || 'gpt-image-2.5-flare';
const IMAGE_QUALITY = process.env.OPENAI_IMAGE_QUALITY || video.imageQuality || 'low';
const VOICE = process.env.CONJ_VOICE || video.voice || 'PStJ2DzQnh8zxG5PDf1s'; // Lyan: warm, casual (James's pick, Dec 9)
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

// lang 'mix': one take with no language code, so English and Korean flow as one sentence
// ("Add 어요 to make it polite"). Separate takes per language sounded spliced ("Add. 어요.").
// A mixed take can anglicize a Korean word, so Gemini transcribes it and the take is redone (new seed)
// until every Korean piece comes back in Hangul.
const KO_RUN = /[가-힣]+(?:\s+[가-힣]+)*/g;
async function heard(file) {
  const body = { contents: [{ role: 'user', parts: [
    { inline_data: { mime_type: 'audio/mp3', data: fs.readFileSync(file).toString('base64') } },
    { text: 'Transcribe this clip exactly. It mixes English and Korean: write every Korean word in Hangul as it is pronounced, and English in English. Only the transcript.' }] }] };
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY || 'proxy' }, body: JSON.stringify(body) });
  return (await r.json()).candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}
async function tts(text, lang) {
  const settings = { stability: 0.5, similarity_boost: 0.75, style: 0.3, speed: lang === 'ko' ? 0.95 : lang === 'mix' ? 1.0 : 1.1, ...(video.voiceSettings ?? {}) };
  const hash = crypto.createHash('sha1').update(`${VOICE}|${lang}|${JSON.stringify(settings)}|${text}`).digest('hex').slice(0, 10);
  const out = path.join(dir, `vo-${hash}.mp3`);
  if (!fs.existsSync(out)) {
    const want = lang === 'mix' ? [...text.matchAll(KO_RUN)].map(m => m[0].replace(/\s/g, '')) : [];
    for (let attempt = 0; ; attempt++) {
      console.log(`Voicing (${lang}${attempt ? `, try ${attempt + 1}` : ''}): ${text}`);
      const res = await ok(await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
        method: 'POST', headers: { ...ELEVEN, 'content-type': 'application/json' },
        body: JSON.stringify({ text, model_id: 'eleven_v4', ...(lang === 'mix' ? { seed: 1000 + attempt } : { language_code: lang }), voice_settings: settings })
      }));
      const raw = out.replace('.mp3', '.raw.mp3');
      fs.writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
      // trim the silence the voice leaves at both ends, so the word lands on the beat
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-af',
        'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', '-b:a', '160k', out]);
      fs.rmSync(raw);
      if (!want.length) break;
      const got = (await heard(out)).replace(/\s/g, '');
      const missing = want.filter(k => !got.includes(k));
      if (!missing.length) break;
      console.log(`  heard "${got}", missing ${missing.join(', ')}`);
      if (attempt >= 4) { console.log('  keeping the last take; check it by ear'); break; }
    }
  }
  if (lang === 'mix') {
    // the voice leaves 0.15-0.2 s gaps around each Korean word even in one take; cap gaps at about 0.07 s so it runs on
    const tight = out.replace('.mp3', '-t.mp3');
    if (!fs.existsSync(tight)) execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', out, '-af',
      'silenceremove=stop_periods=-1:stop_duration=0.07:stop_silence=0.07:stop_threshold=-34dB', '-b:a', '160k', tight]);
    return { src: path.relative(PUB, tight), len: dur(tight) };
  }
  return { src: path.relative(PUB, out), len: dur(out) };
}


// ---------- art: two pictures per word (dictionary meaning, finished meaning) ----------
const jobs = [];
video.words.forEach((w, i) => w.pics.forEach((pic, j) => {
  const key = `w${i + 1}-${j ? 'final' : 'dict'}`;
  pic.image = `conj/${video.slug}/${key}.jpg`;
  if (redraw.has(key) || !fs.existsSync(path.join(PUB, pic.image))) jobs.push(() => draw(key, pic));
}));
for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(f => f()));

// ---------- timing ----------
const ANIM = 1.65; // must match ANIM in src/conj/Conj.tsx
const sfx = [];
const dot = s => /[.?!]$/.test(s) ? s : `${s}.`;
let t = 0.15;
const intro = await tts(video.intro, 'en');
video.introAudio = [{ src: intro.src, at: t }];
t = video.hookEnd = Math.max(3, t + intro.len + 0.5);
for (const w of video.words) {
  w.start = t;
  w.audio = [];
  let at = t + 0.35;
  const d = await tts(`${w.dict}, ${dot(w.en)}`, 'mix'); w.audio.push({ src: d.src, at }); at += d.len + 0.25;
  for (const s of w.steps) {
    s.start = at;
    if (!s.add) sfx.push({ src: 'sfx/flip.mp3', at: at + ANIM * 0.1, volume: 0.25 });
    else { sfx.push({ src: 'sfx/whoosh.mp3', at, volume: 0.22 }); sfx.push({ src: 'sfx/pop.mp3', at: at + ANIM * 0.35, volume: 0.32 }); sfx.push({ src: 'sfx/chime.mp3', at: at + ANIM * 0.58, volume: 0.14 }); }
    // the narrator reads the step while it moves: "먹 is the stem", "Add 고 싶다 to mean want to"
    let say = at + 0.15;
    if (s.say) {
      const a = await tts(s.say, 'mix');
      w.audio.push({ src: a.src, at: say });
      say += a.len;
    }
    at = Math.max(at + ANIM + 0.5, say + 0.35);
  }
  w.done = w.steps.at(-1).start + ANIM + 0.15;
  sfx.push({ src: 'sfx/ding.mp3', at: w.done, volume: 0.25 });
  at = Math.max(at, w.done + 0.3);
  const f = await tts(w.final, 'ko'); w.audio.push({ src: f.src, at }); at += f.len + 0.7;
  t = w.end = at;
}
video.sheetStart = t;
const o = await tts(video.outro, 'en');
video.words.at(-1).audio.push({ src: o.src, at: t + 0.6 });
video.duration = t + Math.max(5.5, 0.6 + o.len + 1.8);
video.sfx = sfx;

const timed = path.join(dir, 'video.json');
fs.writeFileSync(timed, JSON.stringify(video, null, 2));
console.log(`Wrote ${path.relative(ROOT, timed)} (${video.duration.toFixed(1)}s)`);

if (!args.includes('--no-render')) {
  const out = path.join(ROOT, 'out', 'conj', `${video.slug}.mp4`);
  execFileSync('node', ['render.mjs', timed, out], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, RENDER_COMPOSITION: 'Conj' } });
}
