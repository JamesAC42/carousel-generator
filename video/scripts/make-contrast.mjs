#!/usr/bin/env node
// Makes a "contrast" reel (src/contrast/types.ts): draws each shot's still in the 3D cast look, voices it, times it and renders.
//   node scripts/make-contrast.mjs contrast/<slug>.json [--no-render] [--redraw shot-1,shot-3] [--shots-md]
// Stills: Gemini image (GEMINI_IMAGE_MODEL, default gemini-nano-banana-3) with public/contrast/refs/cast-3d.jpg as the reference.
// Clips: a shot with "clip" (a public/ path, e.g. contrast/<slug>/shot-1.mp4 made from the still with MiniMax H3) plays that clip
// instead of the zooming still. --shots-md writes public/contrast/<slug>/SHOTS.md, the still + motion prompt list for the PC.
import './env.mjs';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--'));
const redraw = new Set((args[args.indexOf('--redraw') + 1] ?? '').split(',').filter(Boolean));
const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const PUB = path.join(ROOT, 'public');
const video = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
const dir = path.join(PUB, 'contrast', video.slug);
fs.mkdirSync(dir, { recursive: true });

const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || video.imageModel || 'gemini-nano-banana-3';
const VOICE = process.env.CONTRAST_VOICE || video.voice || 'PStJ2DzQnh8zxG5PDf1s'; // Lyan (James's pick, Dec 9)
const GEMINI = { 'x-goog-api-key': process.env.GEMINI_API_KEY || 'proxy' };
const ELEVEN = { 'xi-api-key': process.env.ELEVENLABS_API_KEY || 'proxy' };
const CAST = path.join(PUB, 'contrast', 'refs', 'cast-3d.jpg');

const STYLE = 'A single still frame from an original 3D animated family movie, vertical 9:16. Polished 3D feature-animation look: soft rounded shapes, ' +
  'big expressive eyes, warm cinematic lighting, gentle depth of field, rich but soft colors, a clear readable composition with the characters in the middle of the frame ' +
  'and calm space at the top and in the lower third. The characters look exactly like the 3D character sheet in the reference: ' +
  'Sora is the young woman with a short straight black bob and full bangs, wearing her cream hanbok jacket with a dark blue bow and long dark blue skirt; ' +
  'Kkachi is the tiny round magpie with a striped red, yellow and blue scarf (no long tail, it never talks); Horang is the small round tiger with round glasses and a pink and blue scarf. ' +
  'Only the characters the shot names appear; nobody else looks like Sora. No text, no letters, no signs with writing, no subtitles, no logos.';

async function ok(res) {
  if (!res.ok) throw new Error(`${res.url}: ${res.status} ${(await res.text()).slice(0, 400)}`);
  return res;
}

async function draw(key, shot) {
  console.log(`Drawing ${key}...`);
  const body = {
    contents: [{ role: 'user', parts: [
      { text: `${STYLE}\n\nThis shot: ${shot.prompt}` },
      { inline_data: { mime_type: 'image/jpeg', data: fs.readFileSync(CAST).toString('base64') } }
    ] }],
    generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '9:16' } }
  };
  const res = await ok(await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${IMAGE_MODEL}:generateContent`, {
    method: 'POST', headers: { ...GEMINI, 'content-type': 'application/json' }, body: JSON.stringify(body)
  }));
  const j = await res.json();
  const part = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData || p.inline_data);
  if (!part) throw new Error(`${key}: no image came back (${JSON.stringify(j).slice(0, 300)})`);
  const png = path.join(dir, `${key}.png`);
  fs.writeFileSync(png, Buffer.from((part.inlineData || part.inline_data).data, 'base64'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', png, '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920', '-q:v', '3', path.join(dir, `${key}.jpg`)]);
  fs.renameSync(png, path.join(dir, `${key}-full.png`)); // full size, for the image-to-video step
}

const dur = f => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

async function tts(text, lang) {
  const settings = { stability: 0.5, similarity_boost: 0.75, style: 0.3, speed: lang === 'ko' ? 0.92 : 1.08, ...(video.voiceSettings ?? {}) };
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
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-af',
      'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', '-b:a', '160k', out]);
    fs.rmSync(raw);
  }
  return { src: path.relative(PUB, out), len: dur(out) };
}

// ---------- stills ----------
const queue = video.shots.map((s, i) => [`shot-${i + 1}`, s]);
for (const [key, s] of queue) s.image = `contrast/${video.slug}/${key}.jpg`;
const todo = queue.filter(([key, s]) => s.prompt && (redraw.has(key) || !fs.existsSync(path.join(PUB, s.image))));
for (let i = 0; i < todo.length; i += 3) await Promise.all(todo.slice(i, i + 3).map(([key, s]) => draw(key, s)));

if (args.includes('--shots-md')) {
  const md = [`# ${video.slug}: stills and motion prompts`, '',
    'One clip per shot, made from the still (image to video), about 5 seconds, 9:16, no camera cuts, no text. Save it as `shot-N.mp4` next to the still.', ''];
  video.shots.forEach((s, i) => md.push(`## shot-${i + 1}`, '', `Still: shot-${i + 1}-full.png`, '', `Motion: ${s.motion ?? 'Gentle idle motion, the characters blink and breathe, slight camera push in.'}`, ''));
  fs.writeFileSync(path.join(dir, 'SHOTS.md'), md.join('\n'));
}

// ---------- timing ----------
let t = 0;
for (const s of video.shots) {
  s.start = t;
  s.audio = [];
  s.wordAt = [];
  let at = t + 0.3;
  if (s.say) { const a = await tts(s.say, 'en'); s.audio.push({ src: a.src, at }); at += a.len + 0.35; }
  for (const w of s.words) {
    s.wordAt.push(at);
    const k = await tts(w.ko, 'ko'); s.audio.push({ src: k.src, at }); at += k.len + 0.25;
    if (video.mode === 'words') { const e = await tts(w.en, 'en'); s.audio.push({ src: e.src, at }); at += e.len + 0.2; }
    else at += 0.25;
  }
  t = s.end = at + 0.55;
}
video.outroStart = t;
if (video.outroSay) { const a = await tts(video.outroSay, 'en'); video.shots.at(-1).audio.push({ src: a.src, at: t + 0.5 }); t += 0.5 + a.len; }
video.duration = t + 2.6;

const timed = path.join(dir, 'video.json');
fs.writeFileSync(timed, JSON.stringify(video, null, 2));
console.log(`Wrote ${path.relative(ROOT, timed)} (${video.duration.toFixed(1)}s)`);

if (!args.includes('--no-render')) {
  const out = path.join(ROOT, 'out', 'contrast', `${video.slug}.mp4`);
  execFileSync('node', ['render.mjs', timed, out], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, RENDER_COMPOSITION: 'Contrast' } });
}
