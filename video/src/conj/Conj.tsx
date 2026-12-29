import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, interpolate, Easing, staticFile,
  useCurrentFrame, useVideoConfig
} from 'remotion';
import type { ConjVideo, ConjWord } from './types';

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

// timing inside one step, shared with make-conj.mjs
export const DROP = 0.4, FLY = 0.38, MERGE = 0.22;

type WordView = { base: string; changed: number; falling?: { text: string; p: number }; flying?: { text: string; p: number }; pop: number; meaning: string; k: number; meaningPop: number };

function wordView(w: ConjWord, t: number): WordView {
  const steps = w.steps;
  let k = -1;
  steps.forEach((s, i) => { if (t >= (s.start ?? Infinity)) k = i; });
  if (k < 0) return { base: w.dict, changed: w.dict.length, pop: 0, meaning: w.en, k, meaningPop: 0 };
  const s = steps[k];
  const prev = k === 0 ? w.dict : steps[k - 1].result;
  const p = t - (s.start ?? 0);
  const stem = s.drop ? prev.slice(0, prev.length - s.drop.length) : prev;
  const addAt = s.drop ? DROP * 0.75 : 0;
  const mergeAt = s.add ? addAt + FLY : DROP;
  if (s.drop && p < DROP && (!s.add || p < addAt)) {
    return { base: stem, changed: stem.length, falling: { text: s.drop, p: p / DROP }, pop: 0, meaning: k === 0 ? w.en : steps[k - 1].en, k, meaningPop: 0 };
  }
  if (s.add && p < mergeAt) {
    const fall = s.drop && p < DROP ? { text: s.drop, p: p / DROP } : undefined;
    return { base: stem, changed: stem.length, falling: fall, flying: { text: s.add, p: (p - addAt) / FLY }, pop: 0, meaning: k === 0 ? w.en : steps[k - 1].en, k, meaningPop: 0 };
  }
  const since = p - mergeAt;
  const pop = interpolate(since, [0, MERGE], [1, 0], clamp);
  const changed = s.add ? prefix(stem, s.result) : s.result.length;
  return { base: s.result, changed, pop, meaning: s.en, k, meaningPop: pop };
}

const Ko: React.FC<{ text: string; changed: number; size: number; color?: string }> = ({ text, changed, size, color = INK }) => (
  <span style={{ fontFamily: 'Jua', fontSize: size, color, whiteSpace: 'pre', lineHeight: 1 }}>
    {text.slice(0, changed)}<span style={{ color: TEAL }}>{text.slice(changed)}</span>
  </span>
);

const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; color?: string; shade?: string }> = ({ children, style, color = 'white', shade = '#D5DAE6' }) => (
  <div style={{ background: color, border: `4px solid ${shade}`, borderBottomWidth: 12, borderRadius: 36, ...style }}>{children}</div>
);

const Picture: React.FC<{ a?: string; b?: string; mix: number; enter: number; counter?: string }> = ({ a, b, mix, enter, counter }) => (
  <div style={{ position: 'absolute', top: 215, left: (W - 840) / 2, width: 840, height: 840, transform: `translateX(${(1 - enter) * 700}px) rotate(${(1 - enter) * 8}deg)`, opacity: enter }}>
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
    // cold open: the most useful result first
    const h = words[0];
    const p = interpolate(t, [0, 0.35], [0.85, 1], { ...clamp, easing: ease });
    const arrow = interpolate(t, [0.5, 0.9], [0, 1], clamp);
    body = (<>
      <Picture a={h.pics[1].image} mix={0} enter={1} />
      <div style={{ position: 'absolute', top: 1110, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${p})` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
          <span style={{ fontFamily: 'Jua', fontSize: 92, color: MUTED }}>{h.dict}</span>
          <span style={{ fontFamily: 'LilitaOne', fontSize: 80, color: TEAL, opacity: arrow, transform: `translateX(${(1 - arrow) * -30}px)` }}>→</span>
          <Ko text={h.final} changed={prefix(h.dict.slice(0, -1), h.final)} size={koSize(h.final, 140, 600)} />
        </div>
        <div style={{ fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 52, color: INK, marginTop: 18 }}>
          <span style={{ color: MUTED }}>{h.en}</span> <span style={{ color: TEAL }}>→</span> {h.finalEn}
        </div>
      </div>
      <Card style={{ position: 'absolute', top: 1470, left: 80, right: 80, padding: '34px 40px', textAlign: 'center' }} color={TEAL_SOFT} shade="#A6E2DA">
        <div style={{ fontFamily: 'TikTokSans', fontWeight: 900, fontSize: 64, color: TEAL_D, lineHeight: 1.15 }}>{video.hook}</div>
      </Card>
    </>);
  } else if (w) {
    const v = wordView(w, t);
    const enter = interpolate(t - (w.start ?? 0), [0, 0.3], [0, 1], { ...clamp, easing: ease });
    const done = w.done ?? Infinity;
    const mix = interpolate(t, [done, done + 0.35], [0, 1], clamp);
    const final = t >= done;
    const n = w.steps.length;
    const size = koSize(w.final, 150, 860);
    const ticks = [w.dict, ...w.steps.map(s => s.label)];
    const kPos = (() => {
      if (v.k < 0) return 0;
      const s = w.steps[v.k];
      return v.k + interpolate(t - (s.start ?? 0), [0, 0.3], [0, 1], { ...clamp, easing: ease });
    })();
    const trackL = 120, trackW = 840;
    const tickX = (i: number) => trackL + (trackW * i) / n;
    const step = v.k >= 0 ? w.steps[v.k] : undefined;
    const noteIn = step ? interpolate(t - (step.start ?? 0), [0, 0.25], [0, 1], { ...clamp, easing: ease }) : 1;

    body = (<>
      <Picture a={w.pics[0].image} b={w.pics[1].image} mix={mix} enter={enter} counter={`${wi + 1}/${words.length}`} />

      {/* the word being built */}
      <div style={{ position: 'absolute', top: 1090, left: 0, right: 0, height: 190, display: 'flex', justifyContent: 'center', alignItems: 'center', opacity: enter }}>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', transform: `scale(${1 + 0.14 * v.pop})` }}>
          <Ko text={v.base} changed={v.changed} size={size} />
          {v.falling && (
            <span style={{ fontFamily: 'Jua', fontSize: size, color: REV, lineHeight: 1, display: 'inline-block', opacity: 1 - v.falling.p,
              transform: `translateY(${v.falling.p * v.falling.p * 260}px) rotate(${v.falling.p * 40}deg)` }}>{v.falling.text}</span>
          )}
          {v.flying && (
            <span style={{ position: v.falling ? 'absolute' : 'relative', left: v.falling ? '100%' : undefined, display: 'inline-block', marginLeft: 8,
              fontFamily: 'Jua', fontSize: size * 0.8, lineHeight: 1, color: 'white', background: TEAL, borderRadius: 24, padding: '8px 18px', boxShadow: `0 8px 0 ${TEAL_D}`,
              whiteSpace: 'pre', opacity: interpolate(v.flying.p, [0, 0.3], [0, 1], clamp),
              transform: `translateX(${(1 - ease(Math.min(1, v.flying.p))) * 520}px)` }}>{v.flying.text.trim()}</span>
          )}
        </div>
      </div>

      {/* meaning */}
      <div style={{ position: 'absolute', top: 1290, left: 40, right: 40, textAlign: 'center', fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 58, color: final ? TEAL_D : INK, transform: `scale(${1 + 0.08 * v.meaningPop})`, opacity: enter }}>
        {final ? w.finalEn : v.meaning}
      </div>

      {/* slider */}
      <div style={{ position: 'absolute', top: 1405, left: 0, width: W, height: 130, opacity: enter }}>
        <div style={{ position: 'absolute', top: 22, left: trackL, width: trackW, height: 16, borderRadius: 8, background: '#DDE2EE' }} />
        <div style={{ position: 'absolute', top: 22, left: trackL, width: (trackW * kPos) / n, height: 16, borderRadius: 8, background: TEAL }} />
        {ticks.map((label, i) => (
          <React.Fragment key={i}>
            <div style={{ position: 'absolute', top: 18, left: tickX(i) - 12, width: 24, height: 24, borderRadius: 12, background: kPos >= i - 0.01 ? TEAL : '#C5CCDC' }} />
            <div style={{ position: 'absolute', top: 62, left: tickX(i) - 110, width: 220, textAlign: 'center', fontFamily: i === 0 ? 'Jua' : 'Jua', fontSize: 36, color: Math.round(kPos) === i ? TEAL_D : MUTED }}>{label}</div>
          </React.Fragment>
        ))}
        <div style={{ position: 'absolute', top: 6, left: trackL + (trackW * kPos) / n - 24, width: 48, height: 48, borderRadius: 24, background: 'white', border: `8px solid ${TEAL}`, boxShadow: '0 6px 0 #0B8C8055' }} />
      </div>

      {/* explanation */}
      {final ? (
        <Card style={{ position: 'absolute', top: 1560, left: 80, right: 80, padding: '26px 36px', textAlign: 'center', transform: `scale(${interpolate(t - done, [0, 0.25], [0.9, 1], clamp)})` }} color={TEAL_SOFT} shade="#A6E2DA">
          <div style={{ fontFamily: 'Jua', fontSize: koSize(w.final, 96, 760), color: TEAL_D }}>{w.final}</div>
          <div style={{ fontFamily: 'TikTokSans', fontWeight: 900, fontSize: 34, letterSpacing: 4, color: TEAL_D, marginTop: 6 }}>FINAL FORM</div>
        </Card>
      ) : (
        <Card style={{ position: 'absolute', top: 1560, left: 80, right: 80, padding: '26px 32px', display: 'flex', gap: 24, alignItems: 'flex-start', opacity: noteIn, transform: `translateY(${(1 - noteIn) * 30}px)` }}>
          <div style={{ flex: 'none', width: 64, height: 64, borderRadius: 18, background: step ? TEAL : BLUE, boxShadow: `0 6px 0 ${step ? TEAL_D : '#2645B8'}`, color: 'white', fontFamily: 'LilitaOne', fontSize: 42, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {step ? v.k + 1 : 'A'}
          </div>
          <div style={{ fontFamily: 'TikTokSans', fontWeight: 700, fontSize: 44, color: INK, lineHeight: 1.25 }}>
            {step ? step.note : <>Dictionary form: <span style={{ fontFamily: 'Jua' }}>{w.dict}</span> = {w.en}</>}
          </div>
        </Card>
      )}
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
      <div style={{ position: 'absolute', bottom: 62, left: 0, right: 0, textAlign: 'center', fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 36, color: MUTED }}>hanbokstudy.com</div>
      {audio.map((a, i) => <Sequence key={`a${i}`} from={Math.round(a.at * fps)}><Audio src={staticFile(a.src)} /></Sequence>)}
      {(video.sfx ?? []).map((a, i) => <Sequence key={`s${i}`} from={Math.round(a.at * fps)}><Audio src={staticFile(a.src)} volume={a.volume ?? 0.3} /></Sequence>)}
      {video.music && <Audio src={staticFile(video.music)} volume={video.musicVolume ?? 0.1} />}
    </AbsoluteFill>
  );
};
