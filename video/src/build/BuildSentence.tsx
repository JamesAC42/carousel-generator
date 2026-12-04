import React, { useEffect, useMemo, useState } from 'react';
import {
  AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig
} from 'remotion';
import { measureText } from '@remotion/layout-utils';
import type { Beat, BuildVideo, Token, TokenKind } from './types';
import { MangaPage } from './MangaPage';

const W = 1080;
const H = 1920;
const PANEL_H = 800;            // scene height while the board is up
const INK = '#1D2433';
const PAPER = '#FFF8EC';
const HANGUL = /[ㄱ-ㆎ가-힣]/;

export const KIND_COLOR: Record<TokenKind, string> = {
  noun: '#FFFFFF',
  pronoun: '#D9CCFF',
  verb: '#FF9E7A',
  ending: '#FFD34E',
  particle: '#8FD0FF',
  adverb: '#A9E38E',
  number: '#A9E38E',
  counter: '#A9E38E'
};

const FONTS: [string, string][] = [
  ['TikTokSans', 'fonts/TikTokSans.ttf'],
  ['Jua', 'fonts/Jua.ttf'],
  ['LilitaOne', 'fonts/LilitaOne.ttf']
];

function useFontsLoaded() {
  const [handle] = useState(() => delayRender('Loading fonts'));
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    Promise.all(FONTS.map(([family, file]) => new FontFace(family, `url(${staticFile(file)})`).load().then(f => document.fonts.add(f))))
      .then(() => { setLoaded(true); continueRender(handle); });
  }, [handle]);
  return loaded;
}

// ---------- board layout ----------

type Box = { x: number; y: number; w: number; h: number; fs: number; glossFs: number };
type Layout = { boxes: Record<string, Box>; height: number };

const BOARD_W = 960;
const tw = (text: string, fontFamily: string, fontSize: number, fontWeight = 'normal') =>
  measureText({ text, fontFamily, fontSize, fontWeight }).width;

function layoutTokens(tokens: Token[], maxH = 700): Layout {
  for (let fs = 128; ; fs -= 4) {
    const glossFs = Math.max(30, Math.round(fs * 0.3));
    const padX = fs * 0.3, tileH = fs * 1.3, wordGap = fs * 0.34, joinGap = 6;
    const lineH = tileH + glossFs + 40;
    const widths = tokens.map(t => Math.max(tw(t.ko, 'Jua', fs) + padX * 2, t.en ? tw(t.en, 'TikTokSans', glossFs, '800') + 16 : 0, fs * 1.1));
    // words: a tile plus the tiles joined to it stay on one line
    const words: number[][] = [];
    tokens.forEach((t, i) => { if ((t.join || t.keep) && words.length) words[words.length - 1].push(i); else words.push([i]); });
    const gapBefore = (i: number) => tokens[i].join ? joinGap : wordGap;
    const wordW = words.map(ws => ws.reduce((s, i, k) => s + widths[i] + (k ? gapBefore(i) : 0), 0));
    const lines: number[][] = [[]];
    let lineW = 0;
    words.forEach((_, wi) => {
      const add = (lines[lines.length - 1].length ? wordGap : 0) + wordW[wi];
      if (lineW + add > BOARD_W && lines[lines.length - 1].length) { lines.push([wi]); lineW = wordW[wi]; }
      else { lines[lines.length - 1].push(wi); lineW += add; }
    });
    if ((lines.length > 3 || lines.length * lineH - 40 > maxH) && fs > 56) continue;
    const boxes: Record<string, Box> = {};
    lines.forEach((line, li) => {
      const total = line.reduce((s, wi, k) => s + wordW[wi] + (k ? wordGap : 0), 0);
      let x = (W - total) / 2;
      line.forEach(wi => {
        words[wi].forEach((ti, k) => {
          if (k) x += gapBefore(ti);
          boxes[tokens[ti].id] = { x, y: li * lineH, w: widths[ti], h: tileH, fs, glossFs };
          x += widths[ti];
        });
        x += wordGap;
      });
    });
    return { boxes, height: lines.length * lineH - 40 };
  }
}

// ---------- timeline helpers ----------

const ease = (frame: number, fps: number, delay = 0, damping = 14) =>
  spring({ frame: frame - delay, fps, config: { damping, stiffness: 170, mass: 0.7 } });

type BoardStep = { beat: number; tokens: Token[]; changeAt: number; hi: Set<string>; merge: Record<string, string>; note?: string };

function boardSteps(video: BuildVideo, fps: number): BoardStep[] {
  const steps: BoardStep[] = [];
  video.beats.forEach((b, i) => {
    if (!b.tokens) return;
    const prev = steps[steps.length - 1]?.tokens ?? [];
    const prevById = new Map(prev.map(t => [t.id, t]));
    // the first step brings in every tile at once; there the narration pops each tile instead
    const hi = new Set(b.hi ?? (prev.length === 0 ? [] : b.tokens).filter(t => {
      const p = prevById.get(t.id);
      return !p || p.ko !== t.ko || p.kind !== t.kind;
    }).map(t => t.id));
    steps.push({ beat: i, tokens: b.tokens, changeAt: Math.round(((b.start ?? 0) + (b.change ?? 0)) * fps), hi, merge: b.merge ?? {}, note: b.note });
  });
  return steps;
}

// ---------- pieces ----------

const KoText: React.FC<{ text: string; ko?: React.CSSProperties }> = ({ text, ko }) => (
  <>{text.split(/([ㄱ-ㆎ가-힣]+(?:[\s,.!?~]*[ㄱ-ㆎ가-힣]+)*)/).map((part, i) =>
    HANGUL.test(part) ? <span key={i} style={{ fontFamily: 'Jua', ...ko }}>{part}</span> : <span key={i}>{part}</span>)}</>
);

const Tile: React.FC<{ token: Token; box: Box; flip?: number; oldToken?: Token; glow: number; dim: number; scale: number; opacity: number; dy?: number; rot?: number }> =
  ({ token, box, flip = 1, oldToken, glow, dim, scale, opacity, dy = 0, rot = 0 }) => {
    // flip: 0..1 (0.5 = edge-on). Before the middle we show the old face.
    const showOld = oldToken && flip < 0.5;
    const face = showOld ? oldToken! : token;
    const angle = oldToken ? (flip < 0.5 ? flip * 180 : (flip - 1) * 180) : 0;
    return (
      <div style={{ position: 'absolute', left: box.x, top: box.y + dy, width: box.w, opacity: opacity * dim, transform: `scale(${scale}) rotate(${rot}deg)`, transformOrigin: '50% 60%' }}>
        <div style={{
          height: box.h, borderRadius: box.fs * 0.28, background: KIND_COLOR[face.kind], border: `5px solid ${INK}`,
          boxShadow: `0 ${box.fs * 0.1}px 0 ${INK}${glow > 0 ? `, 0 0 0 ${14 * glow}px rgba(255,200,0,${glow}), 0 0 ${40 * glow}px ${12 * glow}px rgba(255,190,0,${0.55 * glow})` : ''}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box',
          transform: `perspective(800px) rotateX(${angle}deg)`
        }}>
          <span style={{ fontFamily: 'Jua', fontSize: box.fs, color: INK, lineHeight: 1, marginTop: box.fs * 0.06, whiteSpace: 'nowrap' }}>{face.ko}</span>
        </div>
        {face.en && <div style={{ marginTop: 12, textAlign: 'center', fontFamily: 'TikTokSans', fontWeight: 800, fontSize: box.glossFs, color: '#5B6275', whiteSpace: 'nowrap', lineHeight: 1 }}>{face.en}</div>}
      </div>
    );
  };

const Board: React.FC<{ video: BuildVideo; steps: BoardStep[]; frame: number; fps: number; finalBeat?: Beat; beat: Beat }> = ({ video, steps, frame, fps, finalBeat, beat }) => {
  const twoLinesPill = tw(video.target.en, 'LilitaOne', 46) > 940;
  const layouts = useMemo(() => steps.map(s => layoutTokens(s.tokens, twoLinesPill ? 600 : 680)), [steps, twoLinesPill]);
  let k = -1;
  steps.forEach((s, i) => { if (frame >= s.changeAt) k = i; });
  if (k < 0) k = 0;
  const cur = steps[k], prev = steps[k - 1];
  const L = layouts[k], P = prev ? layouts[k - 1] : undefined;
  const since = frame - cur.changeAt;
  const p = since < 0 ? 0 : ease(since, fps, 0, 15);
  const flipP = since < 0 ? 0 : Math.min(1, since / 10);
  // a long English line wraps onto two lines in the pill, and the tiles move down to make room
  const twoLines = tw(video.target.en, 'LilitaOne', 46) > 940;
  const AREA_TOP = twoLines ? 290 : 230, AREA_H = twoLines ? 650 : 700;
  const top = (lay: Layout) => AREA_TOP + (AREA_H - lay.height) / 2;
  const curTop = top(L), prevTop = P ? top(P) : curTop;
  const prevById = new Map((prev?.tokens ?? []).map(t => [t.id, t]));
  const curIds = new Set(cur.tokens.map(t => t.id));

  // Tiles follow the narration: when the narrator says a tile's Korean (or a whole word made of a tile
  // and the tiles joined to it, like 지하철에서), that tile jumps forward for a moment.
  const tNow = frame / fps - (beat.start ?? 0);
  const said = new Map<string, number>(); // tile id -> seconds since the narrator said it (most recent)
  const bare = (x: string) => x.replace(/[^\u3131-\u318E\uAC00-\uD7A3]/g, '');
  const groups: string[][] = [];
  cur.tokens.forEach(t => { if (t.join && groups.length) groups[groups.length - 1].push(t.id); else groups.push([t.id]); });
  const byId = new Map(cur.tokens.map(t => [t.id, t]));
  const used = new Set<string>();
  for (const w of beat.words ?? []) {
    const ww = bare(w.text);
    if (!ww || w.start > tNow) continue;
    // prefer a tile not yet matched in this beat, so a repeated word lights the next tile
    const cand: string[][] = [];
    for (const g of groups) {
      const whole = g.map(id => byId.get(id)!.ko).join('');
      if (bare(whole) === ww) cand.push(g);
      // a tile can hold two words (전 남친, 줄 알았어요): either word lights it
      else for (const id of g) { const ko = byId.get(id)!.ko; if (bare(ko) === ww || ko.split(/\s+/).some(part => bare(part) === ww)) cand.push([id]); }
    }
    const pick = cand.find(g => !g.some(id => used.has(id))) ?? cand[0];
    if (!pick) continue;
    pick.forEach(id => { used.add(id); said.set(id, tNow - w.start); });
  }
  // cold open: the finished sentence is already there, and the tiles bounce one after another
  if (beat.open) cur.tokens.forEach((t, i) => { const a = tNow - (0.25 + i * 0.14); if (a >= 0 && !said.has(t.id)) said.set(t.id, a); });
  const inFinalBeat = !!beat.final;
  const inFinal = finalBeat && finalBeat.start !== undefined && frame / fps >= finalBeat.start;

  const tiles: React.ReactNode[] = [];
  cur.tokens.forEach((t, i) => {
    const nb = L.boxes[t.id];
    const old = prevById.get(t.id);
    const ob = P?.boxes[t.id];
    const isNew = !old;
    const changed = old && old.ko !== t.ko;
    const lerp = (a: number, b: number) => a + (b - a) * p;
    const box: Box = ob
      ? { x: lerp(ob.x, nb.x), y: lerp(ob.y + prevTop, nb.y + curTop), w: lerp(ob.w, nb.w), h: lerp(ob.h, nb.h), fs: lerp(ob.fs, nb.fs), glossFs: lerp(ob.glossFs, nb.glossFs) }
      : { ...nb, y: nb.y + curTop };
    const highlighted = cur.hi.has(t.id) && since >= 0;
    let glow = highlighted && !inFinal ? 0.75 + 0.25 * Math.sin(since / 5) : 0;
    let scale = isNew ? (beat.open ? 1 : since < 0 ? 0 : ease(since, fps, 0, 9)) : 1;
    if (highlighted && !isNew && !inFinal) scale *= 1 + 0.08 * Math.sin(Math.min(1, since / 9) * Math.PI);
    let dim = 1;
    let lift = 0;
    const ago = said.get(t.id);
    if (inFinal && inFinalBeat) {
      // the finished sentence: each tile lights as it's read and stays lit
      const anySaid = said.size > 0;
      dim = !anySaid || ago !== undefined ? 1 : 0.5;
      if (ago !== undefined) glow = 1;
    } else if (since >= 0 && cur.hi.size && !highlighted && k > 0) dim = 0.7;
    if (ago !== undefined && ago < 0.9) {
      // a quick pop: up, then settle
      const pop = Math.sin(Math.min(1, ago / 0.9) * Math.PI);
      scale *= 1 + 0.16 * pop;
      lift = -18 * pop;
      glow = Math.max(glow, 1);
      dim = 1;
    }
    tiles.push(<Tile key={t.id} token={t} box={box} oldToken={changed ? old : undefined} flip={changed ? flipP : 1} glow={glow} dim={dim} scale={scale} opacity={1} dy={lift} />);
  });
  // tiles that left: slide into their merge target or drop off
  (prev?.tokens ?? []).filter(t => !curIds.has(t.id)).forEach(t => {
    const ob = P!.boxes[t.id];
    const into = cur.merge[t.id] && L.boxes[cur.merge[t.id]];
    const box: Box = into
      ? { ...ob, x: ob.x + (into.x + into.w / 2 - ob.w / 2 - ob.x) * p, y: ob.y + prevTop + (into.y + curTop - ob.y - prevTop) * p }
      : { ...ob, y: ob.y + prevTop };
    if (p >= 0.98) return;
    tiles.push(<Tile key={`gone-${t.id}`} token={t} box={box} glow={0} dim={1} scale={into ? 1 - 0.5 * p : 1} opacity={1 - p} dy={into ? 0 : 260 * p * p} rot={into ? 0 : 25 * p} />);
  });

  const pillFs = twoLines ? 46 : Math.min(54, Math.floor(54 * 940 / tw(video.target.en, 'LilitaOne', 54)));
  const noteP = cur.note && since >= 0 ? ease(since, fps, 4, 11) : 0;
  return (
    <AbsoluteFill style={{ background: PAPER, backgroundImage: `radial-gradient(${INK}14 2.5px, transparent 2.5px)`, backgroundSize: '36px 36px' }}>
      <div style={{ position: 'absolute', top: 54, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div style={{ fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 30, color: '#5B6275', letterSpacing: 2, textTransform: 'uppercase' }}>You want to say</div>
        <div style={{ background: INK, color: '#fff', fontFamily: 'LilitaOne', fontSize: pillFs, padding: twoLines ? '12px 40px' : '14px 34px', borderRadius: twoLines ? 40 : 999, whiteSpace: twoLines ? 'normal' : 'nowrap', maxWidth: 960, textAlign: 'center', lineHeight: 1.1 }}>{video.target.en}</div>
      </div>
      {tiles}
      {cur.note && noteP > 0 && !inFinal && (
        <div style={{ position: 'absolute', top: Math.max(AREA_TOP + AREA_H + 20, curTop + L.height + 40), left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
          <div style={{ transform: `scale(${noteP}) rotate(-1.5deg)`, background: '#fff', border: `5px solid ${INK}`, borderRadius: 26, padding: '18px 34px', boxShadow: `0 8px 0 ${INK}`, fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 50, color: INK, maxWidth: 940, textAlign: 'center', lineHeight: 1.2 }}>
            <KoText text={cur.note} ko={{ color: '#E0531F', fontSize: 58 }} />
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

type Chunk = { words: { text: string; start: number; end: number }[]; start: number; end: number };
function chunkWords(words: NonNullable<Beat['words']>): Chunk[] {
  const chunks: Chunk[] = [];
  let cur: Chunk | null = null;
  for (const w of words) {
    const len = cur ? cur.words.map(x => x.text).join(' ').length : 0;
    if (!cur || cur.words.length >= 4 || len + w.text.length > 20 || /[.,!?]$/.test(cur.words[cur.words.length - 1].text)) {
      cur = { words: [], start: w.start, end: w.end };
      chunks.push(cur);
    }
    cur.words.push(w);
    cur.end = w.end;
  }
  return chunks;
}

const Captions: React.FC<{ beat: Beat; t: number; y: number }> = ({ beat, t, y }) => {
  const chunks = useMemo(() => chunkWords(beat.words ?? []), [beat]);
  const c = [...chunks].reverse().find(ch => t >= ch.start - 0.05);
  if (!c) return null;
  const pop = Math.min(1, (t - c.start + 0.05) / 0.08);
  return (
    <div style={{ position: 'absolute', top: y, left: 40, right: 40, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 18px', transform: `scale(${0.92 + 0.08 * pop})` }}>
      {c.words.map((w, i) => {
        const on = t >= w.start && t < (c.words[i + 1]?.start ?? c.end + 0.4);
        const ko = HANGUL.test(w.text);
        return (
          <span key={i} style={{
            fontFamily: ko ? 'Jua' : 'TikTokSans', fontWeight: ko ? 'normal' : 900, fontSize: ko ? 76 : 68, lineHeight: 1.15,
            color: on ? '#FFE14D' : '#fff', WebkitTextStroke: `14px ${INK}`, paintOrder: 'stroke fill',
            textShadow: `0 6px 0 ${INK}`
          }}>{w.text}</span>
        );
      })}
    </div>
  );
};

// ---------- the video ----------

export const BuildSentence: React.FC<{ video: BuildVideo }> = ({ video }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const loaded = useFontsLoaded();
  const t = frame / fps;
  const beats = video.beats;
  const steps = useMemo(() => boardSteps(video, fps), [video, fps]);

  let bi = 0;
  beats.forEach((b, i) => { if (t >= (b.start ?? 0)) bi = i; });
  const beat = beats[bi];

  // which scene and layout each beat uses (both carry over from the beat before)
  const resolved = useMemo(() => {
    let scene = beats[0].scene ?? '';
    let hasBoard = false;
    let pageBeat = -1;
    return beats.map((b, i) => {
      if (b.scene) scene = b.scene;
      if (b.tokens) hasBoard = true;
      if (b.panels) pageBeat = i;
      return { scene: pageBeat >= 0 ? `page-${pageBeat}` : scene, pageBeat, split: (b.layout ?? (hasBoard ? 'split' : 'full')) === 'split' };
    });
  }, [beats]);
  const r = resolved[bi];
  const pr = resolved[bi - 1] ?? r;
  const beatFrame = frame - Math.round((beat.start ?? 0) * fps);
  const lp = ease(beatFrame, fps, 0, 16);
  const splitNow = pr.split === r.split ? (r.split ? 1 : 0) : (r.split ? lp : 1 - lp);
  const panelH = interpolate(splitNow, [0, 1], [H, PANEL_H]);

  // scene art with a slow push-in that runs across consecutive beats on the same scene
  let runStart = bi;
  while (runStart > 0 && resolved[runStart - 1].scene === r.scene) runStart--;
  const runT = t - (beats[runStart].start ?? 0);
  const fade = pr.scene !== r.scene ? Math.min(1, beatFrame / 10) : 1;
  const shakeLeft = (beat.shake ?? 0) - beatFrame / fps;
  const shake = shakeLeft > 0 ? Math.min(1, shakeLeft * 3) * 22 : 0;
  const sx = shake * Math.sin(frame * 2.1), sy = shake * Math.cos(frame * 2.7);
  const sceneArt = (key: string) => video.scenes[key];
  // a slow drift that changes direction every beat, so the picture never sits still
  const drift = (i: number) => {
    const b = beats[i];
    const p = Math.min(1, Math.max(0, (t - (b.start ?? 0)) / Math.max(1, b.duration ?? 1)));
    return (i % 2 ? 1 : -1) * (p - 0.5) * 50;
  };
  const SceneImg: React.FC<{ k: string; z: number; o: number; dx?: number }> = ({ k, z, o, dx = 0 }) => {
    const art = sceneArt(k);
    if (!art?.image) return null;
    const pos = art.focus ?? (art.shape === 'wide' ? '50% 50%' : r.split ? '50% 30%' : '50% 50%');
    return <Img src={staticFile(art.image)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, opacity: o, transform: `scale(${z}) translateX(${dx}px)` }} />;
  };
  const zoom = 1.08 + Math.min(runT, 12) * 0.008;

  const finalBeat = beats.find(b => b.final);
  const showBoard = steps.length > 0 && splitNow > 0.001 && loaded;
  const hookP = bi === 0 ? ease(frame, fps, 4, 10) : 0;
  // music sits under the narration: full level in the gaps, ducked while someone is talking
  const speech = useMemo(() => beats.filter(b => b.words?.length).map(b => [(b.start ?? 0) + b.words![0].start - 0.15, (b.start ?? 0) + b.words![b.words!.length - 1].end + 0.2]), [beats]);
  const musicVolume = (f: number) => {
    const ft = f / fps;
    const near = speech.reduce((m, [a, b]) => Math.min(m, ft < a ? a - ft : ft > b ? ft - b : 0), 9);
    const duck = Math.min(1, near / 0.25); // 0 while talking, 1 a quarter second away
    const base = video.musicVolume ?? 0.07;
    return base * (0.35 + 0.65 * duck) * Math.min(1, (durationInFrames - f) / 20) * Math.min(1, f / 10);
  };
  const endT = finalBeat ? t - ((finalBeat.start ?? 0) + (finalBeat.duration ?? 0)) : -1;

  return (
    <AbsoluteFill style={{ background: INK }}>
      {/* scene */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: panelH, overflow: 'hidden', transform: `translate(${sx}px, ${sy}px)` }}>
        {r.pageBeat >= 0 ? (() => {
          const pb = beats[r.pageBeat];
          const n = pb.panels!.length;
          const gap = Math.min(1.6, ((pb.duration ?? 3) * 0.75) / n);
          // the cold open's picture is already there on frame 0
          const appearAt = pb.panels!.map((_, i) => pb.open ? -15 : Math.round((pb.panelAt?.[i] ?? i * gap) * fps));
          return <MangaPage width={W} height={panelH} page={pb.page ?? '1'} panels={pb.panels!} scenes={video.scenes}
            frame={frame - Math.round((pb.start ?? 0) * fps)} fps={fps} appearAt={appearAt} />;
        })() : <>
          {pr.scene !== r.scene && fade < 1 && <SceneImg k={pr.scene} z={zoom} o={1} dx={drift(Math.max(0, bi - 1))} />}
          <SceneImg k={r.scene} z={zoom} o={fade} dx={drift(bi)} />
        </>}
      </div>
      {/* board slides up under the scene */}
      {showBoard && (
        <div style={{ position: 'absolute', left: 0, top: panelH, width: W, height: H - PANEL_H, borderTop: `8px solid ${INK}` }}>
          <Board video={video} steps={steps} frame={frame} fps={fps} finalBeat={finalBeat} beat={beat} />
        </div>
      )}
      {/* small brand tag */}
      <div style={{ position: 'absolute', top: 40, left: 36, display: 'flex', alignItems: 'center', gap: 10, opacity: 0.9 }}>
        <Img src={staticFile('cast/kkachi/head-2.png')} style={{ width: 54, height: 54 }} />
        <span style={{ fontFamily: 'LilitaOne', fontSize: 34, color: '#fff', WebkitTextStroke: `8px ${INK}`, paintOrder: 'stroke fill' }}>hanbokstudy.com</span>
      </div>
      {/* hook */}
      {bi === 0 && !beat.open && loaded && (
        <div style={{ position: 'absolute', top: 1430, left: 50, right: 50, textAlign: 'center', transform: `scale(${hookP}) rotate(-2deg)` }}>
          <span style={{ fontFamily: 'LilitaOne', fontSize: 96, lineHeight: 1.05, color: '#fff', WebkitTextStroke: `18px ${INK}`, paintOrder: 'stroke fill' }}>{video.hook}</span>
        </div>
      )}
      {/* captions */}
      {loaded && beat.words && !beat.ask && !beat.open && (
        <Captions beat={beat} t={t - (beat.start ?? 0)} y={r.split && splitNow > 0.5 ? PANEL_H - 150 : 1240} />
      )}
      {(beat.ask || beat.open) && loaded && (() => {
        // the cold open card is up from frame 0 (it's the first thing a scroller sees), the ask card pops in
        const p = beat.open ? 1 + 0.025 * Math.sin(beatFrame / 6) : ease(beatFrame, fps, 2, 11);
        return (
          <div style={{ position: 'absolute', left: 60, right: 60, ...(beat.open ? { bottom: H - PANEL_H + 34 } : { top: 560 }), display: 'flex', justifyContent: 'center', transform: `scale(${p}) rotate(-1.5deg)` }}>
            <div style={{ background: '#fff', border: `7px solid ${INK}`, borderRadius: 36, boxShadow: `0 14px 0 ${INK}`, padding: '34px 44px', textAlign: 'center' }}>
              <div style={{ fontFamily: 'LilitaOne', fontSize: 56, color: '#E0531F' }}>How do you say</div>
              <div style={{ fontFamily: 'LilitaOne', fontSize: beat.open ? 64 : 74, color: INK, lineHeight: 1.08, margin: '10px 0' }}>"{video.target.en}"</div>
              <div style={{ fontFamily: 'LilitaOne', fontSize: 56, color: '#E0531F' }}>in Korean?</div>
            </div>
          </div>
        );
      })()}
      {endT > 0 && (
        <AbsoluteFill style={{ background: `rgba(29,36,51,${Math.min(0.8, endT * 2)})`, alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ transform: `scale(${ease(Math.round(endT * fps), fps, 0, 10)})`, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
            <Img src={staticFile('cast/kkachi/wave.png')} style={{ width: 240 }} />
            <div style={{ fontFamily: 'LilitaOne', fontSize: 64, color: '#fff' }}>Break down any sentence</div>
            <div style={{ fontFamily: 'LilitaOne', fontSize: 80, color: '#FFE14D' }}>hanbokstudy.com</div>
          </div>
        </AbsoluteFill>
      )}
      {/* sound */}
      {beats.map((b, i) => b.audio ? (
        <Sequence key={`vo-${i}`} from={Math.round((b.start ?? 0) * fps)}><Audio src={staticFile(b.audio)} /></Sequence>
      ) : null)}
      {(video.sfx ?? []).map((s, i) => (
        <Sequence key={`sfx-${i}`} from={Math.max(0, Math.round(s.start * fps))}><Audio src={staticFile(`sfx/${s.name}.mp3`)} volume={s.volume ?? 0.6} /></Sequence>
      ))}
      {video.music && <Audio src={staticFile(video.music)} volume={(f) => musicVolume(f)} loop />}
    </AbsoluteFill>
  );
};
