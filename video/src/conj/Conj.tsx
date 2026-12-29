import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, interpolate, Easing, staticFile,
  useCurrentFrame, useVideoConfig
} from 'remotion';
import type { ConjVideo, ConjWord } from './types';
// The breakdown page's word build (hanbok app/src/lib, copied): same tiles, strokes and motion as the site.
// @ts-ignore plain JS
import { buildWord } from './wb/wordBuild.js';
// @ts-ignore plain JS
import { drawBuild, sceneWidth, HEIGHT, TILE } from './wb/wordBuildDraw.js';

// Bright Path colors (hanbok app/src/styles/brightpath.scss)
const INK = '#1F2433';
const MUTED = '#6A6F88';
const BG = '#F4F6FB';
const TEAL = '#13B5A6';
const TEAL_D = '#0B8C80';
const TEAL_SOFT = '#D9F3EF';
const BLUE = '#3D64E8';
const KEEP = '#FFB020';
const REV = '#FF5A5F';
const W = 1080;
const STAGE = '#FBF5EE';

const FONTS: [string, string][] = [['TikTokSans', 'fonts/TikTokSans.ttf'], ['Jua', 'fonts/Jua.ttf'], ['LilitaOne', 'fonts/LilitaOne.ttf']];
function useFonts() {
  const [handle] = useState(() => delayRender('Loading fonts'));
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    Promise.all(FONTS.map(([family, file]) => new FontFace(family, `url(${staticFile(file)})`).load().then(f => document.fonts.add(f))))
      .then(() => { setLoaded(true); continueRender(handle); });
  }, [handle]);
  return loaded;
}

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = Easing.out(Easing.cubic);
const prefix = (a: string, b: string) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };
const koSize = (s: string, max: number, width: number) => Math.min(max, Math.floor(width / Math.max(1, s.replace(/ /g, '').length + 0.4 * (s.split(' ').length - 1))));

// Seconds for one step's motion (the site uses 1.25 s); make-conj.mjs schedules the rests between steps.
export const ANIM = 1.5;

// Site tones: --tone-N in wordbuild.module.scss (Bright Path colour mixed a little toward the foreground)
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a: string, b: string, p: number) => '#' + hex(a).map((v, i) => Math.round(v * p + hex(b)[i] * (1 - p)).toString(16).padStart(2, '0')).join('');
const FG = '#171717';
const TONES: Record<string, string> = {
  0: mixHex('#3D64E8', FG, 0.9), 1: mixHex('#13B5A6', FG, 0.74), 2: mixHex('#FF8A00', FG, 0.8),
  3: mixHex('#8E6CF0', FG, 0.88), 4: mixHex('#F06CB4', FG, 0.78), drop: mixHex('#FF5A5F', FG, 0.86)
};
const LINE = mixHex(FG, '#FFFFFF', 0.13);
const TILE_BG = mixHex(FG, '#FFFFFF', 0.01);
const toneOf = (t: unknown) => TONES[String(t ?? 0)] ?? TONES[0];
const blend = (l: any) => (l.toneTo === undefined || l.toneTo === l.tone ? toneOf(l.tone) : mixHex(toneOf(l.toneTo), toneOf(l.tone), l.toneBy || 0));

const builds = new Map<string, any>();
const buildOf = (w: ConjWord) => {
  if (!builds.has(w.dict)) builds.set(w.dict, buildWord({
    text: w.final, dictionary_form: w.dict,
    grammar: { conjugation: { steps: w.steps.map(st => ({ step: st.label, explanation: st.note, form: st.result, piece: st.add ?? '', meaning: st.en })) } }
  }, 'ko'));
  return builds.get(w.dict);
};
// where the build is (0 = dictionary form, 1.5 = halfway through the second step) at time t
const buildT = (w: ConjWord, t: number) => {
  let k = -1;
  w.steps.forEach((st, i) => { if (t >= (st.start ?? Infinity)) k = i; });
  if (k < 0) return 0;
  return k + Math.min(1, (t - (w.steps[k].start ?? 0)) / ANIM);
};

// When a step's letters settle: the docking pop (adds) and the merge (all), for the glow, ring and sparkles.
const landings = (w: ConjWord) => w.steps.flatMap(st => (st.add ? [(st.start ?? 0) + ANIM * 0.45, (st.start ?? 0) + ANIM * 0.85] : [(st.start ?? 0) + ANIM * 0.55]));
const Aura: React.FC<{ t: number; at: number[]; color: string }> = ({ t, at, color }) => {
  let last = -10;
  for (const a of at) if (a <= t) last = a;
  const s = t - last;
  const glow = Math.exp(-s * 3.2);
  const ring = interpolate(s, [0, 0.55], [0, 1], clamp);
  const sparks = Array.from({ length: 10 }, (_, i) => i);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: '50%', top: '42%', width: 900, height: 420, marginLeft: -450, marginTop: -210, borderRadius: '50%', background: `radial-gradient(closest-side, ${color}55, transparent)`, opacity: 0.35 + 0.65 * glow, transform: `scale(${0.9 + 0.25 * glow})` }} />
      {s < 0.6 && (
        <div style={{ position: 'absolute', left: '50%', top: '42%', width: 520, height: 520, marginLeft: -260, marginTop: -260, borderRadius: '50%', border: `10px solid ${color}`, opacity: (1 - ring) * 0.7, transform: `scale(${0.4 + 1.1 * ring})` }} />
      )}
      {s < 0.7 && sparks.map(i => {
        const a = (i / sparks.length) * Math.PI * 2 + last;
        const d = 120 + 260 * Easing.out(Easing.cubic)(Math.min(1, s / 0.7));
        return <div key={i} style={{ position: 'absolute', left: '50%', top: '42%', width: 18, height: 18, marginLeft: -9, marginTop: -9, background: i % 2 ? color : '#FFC93C', borderRadius: 4, opacity: 1 - s / 0.7,
          transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d * 0.55}px) rotate(${45 + s * 300}deg) scale(${1 - s})` }} />;
      })}
    </AbsoluteFill>
  );
};

const Scene: React.FC<{ build: any; t: number; done: number; maxW: number; maxScale: number }> = ({ build, t, done, maxW, maxScale }) => {
  const { tiles, letters } = drawBuild(build, t, done);
  const w = sceneWidth(build);
  const scale = Math.min(maxScale, maxW / w);
  return (
    <svg width={w * scale} height={HEIGHT * scale} viewBox={`${-w / 2} 0 ${w} ${HEIGHT}`} style={{ overflow: 'visible' }}>
      {tiles.map((tile: any) => {
        const by = Math.max(tile.tintBy, tile.glow);
        const color = toneOf(tile.tint ?? 1);
        return (
          <g key={tile.key} opacity={tile.opacity} transform={`translate(${tile.x + TILE / 2} ${tile.y + TILE / 2}) rotate(${tile.rotate}) scale(${tile.scale})`}>
            <rect x="-50" y="-43" width="100" height="100" rx="24" fill={mixHex(color, LINE, by * 0.75)} />
            <rect x="-50" y="-50" width="100" height="100" rx="24" strokeWidth="3" fill={mixHex(color, TILE_BG, by * 0.16)} stroke={mixHex(color, LINE, by * 0.75)} />
          </g>
        );
      })}
      {letters.map((l: any) => {
        const turn = l.rotate ? `rotate(${l.rotate} ${l.about[0]} ${l.about[1]})` : undefined;
        if (l.text) return <text key={l.key} opacity={l.opacity} fill={blend(l)} textAnchor="middle" dominantBaseline="central" fontFamily="Jua" fontSize={58} transform={`${turn || ''} translate(${l.x} ${l.y}) scale(${l.scale ?? 1} ${(l.scale ?? 1) * (l.squash ?? 1)})`}>{l.text}</text>;
        return (
          <g key={l.key} opacity={l.opacity} transform={turn} strokeWidth={l.weight * 1.12} stroke={blend(l)} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {l.d.map((d: string, i: number) => <path key={i} d={d} />)}
          </g>
        );
      })}
    </svg>
  );
};

const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; color?: string; shade?: string }> = ({ children, style, color = 'white', shade = '#D5DAE6' }) => (
  <div style={{ background: color, border: `4px solid ${shade}`, borderBottomWidth: 12, borderRadius: 36, ...style }}>{children}</div>
);

const Picture: React.FC<{ a?: string; b?: string; mix: number; enter: number; counter?: string }> = ({ a, b, mix, enter, counter }) => (
  <div style={{ position: 'absolute', top: 200, left: (W - 760) / 2, width: 760, height: 760, transform: `translateX(${(1 - enter) * 700}px) rotate(${(1 - enter) * 8}deg)`, opacity: enter }}>
    <div style={{ position: 'absolute', inset: 0, borderRadius: 44, overflow: 'hidden', border: `8px solid white`, boxShadow: '0 14px 0 #D5DAE6, 0 20px 40px #1F243322', background: 'white' }}>
      {a && <Img src={staticFile(a)} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover' }} />}
      {b && <Img src={staticFile(b)} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', opacity: mix, transform: `scale(${1.08 - 0.08 * mix})` }} />}
    </div>
    {counter && (
      <div style={{ position: 'absolute', top: -26, right: -20, background: KEEP, borderRadius: 999, border: '4px solid white', boxShadow: '0 8px 0 #D18700', fontFamily: 'LilitaOne', fontSize: 50, color: '#3A2600', padding: '2px 26px' }}>{counter}</div>
    )}
  </div>
);

export const Conj: React.FC<{ video: ConjVideo }> = ({ video }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const loaded = useFonts();
  const t = frame / fps;
  if (!loaded) return <AbsoluteFill style={{ background: BG }} />;

  const words = video.words;
  const hookEnd = video.hookEnd ?? 3;
  const sheetStart = video.sheetStart ?? Infinity;
  const wi = t < hookEnd ? -1 : t >= sheetStart ? words.length : words.findIndex(w => t >= (w.start ?? 0) && t < (w.end ?? Infinity));
  const w = words[wi];

  const titlePill = (
    <div style={{ position: 'absolute', top: 92, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
      <div style={{ background: TEAL, color: 'white', fontFamily: 'LilitaOne', fontSize: 66, padding: '8px 40px', borderRadius: 26, boxShadow: `0 10px 0 ${TEAL_D}` }}>{video.title}</div>
    </div>
  );

  let body: React.ReactNode = null;

  if (wi < 0) {
    // cold open: the most useful result first, already built
    const h = words[video.hookWord ?? 0];
    const b = buildOf(h);
    const p = interpolate(t, [0, 0.35], [0.85, 1], { ...clamp, easing: ease });
    body = (<>
      <Picture a={h.pics[1].image} mix={0} enter={1} />
      <div style={{ position: 'absolute', top: 990, left: 60, right: 60, height: 440, borderRadius: 40, background: STAGE, border: `4px solid ${LINE}`, overflow: 'hidden' }}>
        <AbsoluteFill style={{ backgroundImage: `radial-gradient(${LINE} 2.5px, transparent 3px)`, backgroundSize: '30px 30px' }} />
        <div style={{ position: 'absolute', top: 16, left: 0, right: 0, textAlign: 'center', fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 40, color: MUTED }}>
          <span style={{ fontFamily: 'Jua', color: toneOf(0) }}>{h.dict}</span> {h.en} →
        </div>
        <div style={{ position: 'absolute', top: 28, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${p})` }}>
          <Scene build={b} t={b.steps.length} done={1} maxW={900} maxScale={1.6} />
        </div>
        <div style={{ position: 'absolute', bottom: 26, left: 0, right: 0, textAlign: 'center', fontFamily: 'TikTokSans', fontWeight: 900, fontSize: 60, color: INK }}>{h.finalEn}</div>
      </div>
      <div style={{ position: 'absolute', top: 1500, left: 60, right: 60, textAlign: 'center', fontFamily: 'TikTokSans', fontWeight: 900, fontSize: 66, color: TEAL_D, lineHeight: 1.15 }}>{video.hook}</div>
    </>);
  } else if (w) {
    const b = buildOf(w);
    const last = b.steps.length;
    const tb = buildT(w, t);
    const enter = interpolate(t - (w.start ?? 0), [0, 0.3], [0, 1], { ...clamp, easing: ease });
    const done = w.done ?? Infinity;
    const lit = interpolate(t, [done, done + 0.3], [0, 1], clamp);
    const hop = t >= done ? Math.sin(Math.PI * Math.min(1, (t - done) / 0.35)) * 34 : 0;
    const mix = interpolate(t, [done, done + 0.35], [0, 1], clamp);
    const final = t >= done;
    const sinceLand = Math.min(...[...landings(w), done].map(a => (t >= a ? t - a : 99)));
    const punch = 1 + 0.07 * Math.exp(-sinceLand * 7) * Math.cos(sinceLand * 18);
    const now = Math.min(last, Math.floor(tb + 0.7));
    const frame = b.frames[now];
    const tone = now === 0 ? 0 : b.steps[now - 1].tone;
    const meaning = final ? w.finalEn : now === 0 ? w.en : frame.meaning;
    const noteOf = (i: number) => (i === 0 ? `Dictionary form: ${w.dict}` : w.steps[i - 1]?.note ?? frame.form);
    const noteIn = interpolate(t - (now === 0 ? (w.start ?? 0) : (w.steps[now - 1].start ?? 0) + ANIM * 0.3), [0, 0.25], [0, 1], { ...clamp, easing: ease });
    const trackL = 150, trackW = 820;
    const sign: Record<string, string> = { add: '+', drop: '−', change: '' };

    body = (<>
      <Picture a={w.pics[0].image} b={w.pics[1].image} mix={mix} enter={enter} counter={`${wi + 1}/${words.length}`} />

      {/* the stage: the site's word build */}
      <div style={{ position: 'absolute', top: 990, left: 60, right: 60, height: 440, borderRadius: 40, background: STAGE, border: `4px solid ${LINE}`, overflow: 'hidden', opacity: enter }}>
        <AbsoluteFill style={{ backgroundImage: `radial-gradient(${LINE} 2.5px, transparent 3px)`, backgroundSize: '30px 30px' }} />
        <Aura t={t} at={[...landings(w), done]} color={final ? toneOf(1) : toneOf(tone)} />
        <div style={{ position: 'absolute', top: 14, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `translateY(${-hop}px) scale(${punch})` }}>
          <Scene build={b} t={tb} done={lit} maxW={960} maxScale={1.9} />
        </div>
        <div key={now} style={{ position: 'absolute', bottom: 28, left: 20, right: 20, textAlign: 'center', fontFamily: 'TikTokSans', fontWeight: 900, fontSize: 60, color: INK }}>{meaning}</div>
      </div>

      {/* the path, Kkachi as the knob */}
      <div style={{ position: 'absolute', top: 1480, left: 0, width: W, height: 150, opacity: enter }}>
        {b.steps.map((st: any, i: number) => (
          <div key={i} style={{ position: 'absolute', top: 36, left: trackL + (trackW * i) / last, width: trackW / last, height: 18, background: LINE }}>
            <div style={{ width: `${Math.min(1, Math.max(0, tb - i)) * 100}%`, height: '100%', background: toneOf(st.tone) }} />
          </div>
        ))}
        {b.frames.map((f: any, i: number) => {
          const tn = i ? b.steps[i - 1].tone : 0;
          const reached = tb >= i - 0.05;
          return (
            <React.Fragment key={i}>
              <div style={{ position: 'absolute', top: 27, left: trackL + (trackW * i) / last - 18, width: 36, height: 36, borderRadius: 18, background: reached ? toneOf(tn) : 'white', border: `5px solid ${reached ? toneOf(tn) : LINE}`, boxSizing: 'border-box' }} />
              <div style={{ position: 'absolute', top: 96, left: trackL + (trackW * i) / last - 120, width: 240, textAlign: 'center', fontFamily: 'Jua', fontSize: 40, color: toneOf(tn), opacity: i === now ? 1 : 0.75 }}>
                {i ? `${sign[b.steps[i - 1].kind]}${b.steps[i - 1].label}` : f.form}
              </div>
            </React.Fragment>
          );
        })}
        <div style={{ position: 'absolute', top: 17, left: trackL + (trackW * tb) / last - 28, width: 56, height: 56, borderRadius: 28, background: 'white', border: `10px solid ${toneOf(tone)}`, boxShadow: `0 5px 0 ${mixHex(toneOf(tone), FG, 0.7)}`, boxSizing: 'border-box', transform: `scale(${1 + 0.15 * Math.exp(-sinceLand * 6)})` }} />
      </div>

      {/* the note for this step, on a sticky note */}
      <div key={`note-${now}-${final}`} style={{ position: 'absolute', top: 1660, left: 110, right: 110, opacity: enter * noteIn, transform: `translateY(${(1 - noteIn) * 30}px) rotate(${now % 2 ? 1.2 : -1.2}deg) scale(${0.94 + 0.06 * noteIn})` }}>
        <div style={{ position: 'absolute', top: -18, left: '50%', width: 150, height: 40, marginLeft: -75, background: '#FFFFFFAA', border: '2px solid #E9E2C8', transform: 'rotate(-3deg)' }} />
        <div style={{ background: '#FFE98A', borderRadius: 10, padding: '28px 34px 26px', boxShadow: '0 12px 26px #1F243326, 0 3px 0 #E8CF5A' }}>
          <div style={{ fontFamily: 'TikTokSans', fontWeight: 900, fontSize: 32, letterSpacing: 3, color: '#8A6A00', marginBottom: 6 }}>{final ? 'FINAL FORM' : now === 0 ? 'START' : `TIP ${now}`}</div>
          <div style={{ fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 42, color: INK, lineHeight: 1.22 }}>
            {final ? <><span style={{ fontFamily: 'Jua', color: toneOf(1) }}>{w.final}</span> = {w.finalEn}</> : noteOf(now)}
          </div>
        </div>
      </div>
    </>);
  } else {
    // cheat sheet
    const sh = video.sheet;
    const st = t - sheetStart;
    body = (
      <div style={{ position: 'absolute', top: 210, left: 50, right: 50 }}>
        <Card style={{ padding: '28px 26px 20px' }}>
          <div style={{ fontFamily: 'LilitaOne', fontSize: 64, color: INK, textAlign: 'center', marginBottom: 18 }}>{sh.title}</div>
          <div style={{ display: 'grid', gridTemplateColumns: `250px repeat(${sh.columns.length}, 1fr)`, rowGap: 10, columnGap: 10 }}>
            <div />
            {sh.columns.map((c, i) => (
              <div key={i} style={{ background: [TEAL, BLUE, KEEP][i % 3], color: i % 3 === 2 ? '#3A2600' : 'white', borderRadius: 16, textAlign: 'center', fontFamily: 'TikTokSans', fontWeight: 900, fontSize: 38, padding: '8px 0' }}>{c}</div>
            ))}
            {sh.rows.map((r, ri) => {
              const p = interpolate(st, [0.1 + ri * 0.09, 0.3 + ri * 0.09], [0, 1], { ...clamp, easing: ease });
              const cell: React.CSSProperties = { background: ri % 2 ? '#F4F6FB' : '#EAF7F5', borderRadius: 16, height: 128, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: p, transform: `translateY(${(1 - p) * 40}px)` };
              return (
                <React.Fragment key={ri}>
                  <div style={{ ...cell, alignItems: 'flex-start', paddingLeft: 18 }}>
                    <span style={{ fontFamily: 'Jua', fontSize: r.dict.length > 3 ? 46 : 52, color: INK, lineHeight: 1 }}>{r.dict}</span>
                    <span style={{ fontFamily: 'TikTokSans', fontWeight: 700, fontSize: 30, color: MUTED }}>{r.en}</span>
                  </div>
                  {r.forms.map((f, fi) => <div key={fi} style={cell}><span style={{ fontFamily: 'Jua', fontSize: f.length > 4 ? 44 : 50, color: INK }}>{f}</span></div>)}
                </React.Fragment>
              );
            })}
          </div>
        </Card>
        <div style={{ marginTop: 34, display: 'flex', justifyContent: 'center', opacity: interpolate(st, [1, 1.3], [0, 1], clamp) }}>
          <div style={{ background: TEAL, color: 'white', fontFamily: 'TikTokSans', fontWeight: 900, fontSize: 42, padding: '18px 34px', borderRadius: 26, boxShadow: `0 10px 0 ${TEAL_D}`, textAlign: 'center' }}>{sh.cta}</div>
        </div>
      </div>
    );
  }

  const audio = [...(video.introAudio ?? []), ...words.flatMap(x => x.audio ?? [])];
  return (
    <AbsoluteFill style={{ background: BG, overflow: 'hidden' }}>
      <AbsoluteFill style={{ backgroundImage: 'radial-gradient(#1F243314 2px, transparent 2.5px)', backgroundSize: '30px 30px' }} />
      {titlePill}
      {body}
      {!w && <div style={{ position: 'absolute', bottom: 62, left: 0, right: 0, textAlign: 'center', fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 36, color: MUTED }}>hanbokstudy.com</div>}
      {audio.map((a, i) => <Sequence key={`a${i}`} from={Math.round(a.at * fps)}><Audio src={staticFile(a.src)} /></Sequence>)}
      {(video.sfx ?? []).map((a, i) => <Sequence key={`s${i}`} from={Math.round(a.at * fps)}><Audio src={staticFile(a.src)} volume={a.volume ?? 0.3} /></Sequence>)}
      {video.music && <Audio src={staticFile(video.music)} volume={video.musicVolume ?? 0.1} />}
    </AbsoluteFill>
  );
};
