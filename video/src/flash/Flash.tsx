import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, interpolate, staticFile,
  useCurrentFrame, useVideoConfig
} from 'remotion';
import type { FlashItem, FlashVideo } from './types';

const W = 1080;
const INK = '#1D2433';
const PAPER = '#FFF8EC';
const RED = '#E8473B';
const COLORS = ['#FFD34E', '#8FD0FF', '#FF9E7A', '#A9E38E', '#D9CCFF', '#FFB3D1', '#7FE0D0'];

const FONTS: [string, string][] = [
  ['TikTokSans', 'fonts/TikTokSans.ttf'],
  ['Jua', 'fonts/Jua.ttf'],
  ['LilitaOne', 'fonts/LilitaOne.ttf']
];

function useFonts() {
  const [handle] = useState(() => delayRender('Loading fonts'));
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    Promise.all(FONTS.map(([family, file]) => new FontFace(family, `url(${staticFile(file)})`).load().then(f => document.fonts.add(f))))
      .then(() => { setLoaded(true); continueRender(handle); });
  }, [handle]);
  return loaded;
}

// Korean with the changed part in red
const Ko: React.FC<{ ko: string; hl?: string; size: number }> = ({ ko, hl, size }) => {
  const i = hl ? ko.lastIndexOf(hl) : -1;
  const style: React.CSSProperties = { fontFamily: 'Jua', fontSize: size, color: INK, lineHeight: 1.1, whiteSpace: 'nowrap' };
  if (i < 0) return <span style={style}>{ko}</span>;
  return <span style={style}>{ko.slice(0, i)}<span style={{ color: RED }}>{hl}</span>{ko.slice(i + hl!.length)}</span>;
};

const fit = (text: string, max: number, width: number) => Math.min(max, Math.floor(width / Math.max(1, text.length) * 1.05));

export const Flash: React.FC<{ video: FlashVideo }> = ({ video }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const loaded = useFonts();
  const t = frame / fps;
  const beat = video.mode === 'beat';
  const items = video.items;
  const first = items[0].start ?? 0;
  const outro = video.outroStart ?? Infinity;
  const idx = t < first ? -1 : t >= outro ? items.length : items.findIndex(it => t >= (it.start ?? 0) && t < (it.end ?? Infinity));
  const item: FlashItem | undefined = items[idx];

  // pulse on every music beat (beat mode) or on each item change (list mode)
  const beats = beat ? (video.beats ?? []) : items.map(it => it.start ?? 0);
  let last = -10;
  for (const b of beats) { if (b <= t) last = b; else break; }
  const since = t - last;
  const punch = 1 + (beat ? 0.05 : 0.025) * Math.exp(-since * 9);

  const bg = beat && idx >= 0 && idx < items.length ? COLORS[idx % COLORS.length] : PAPER;
  const accent = COLORS[Math.max(0, idx) % COLORS.length];
  if (!loaded) return <AbsoluteFill style={{ background: PAPER }} />;

  const itemSince = item ? t - (item.start ?? 0) : 0;
  const slam = item ? interpolate(itemSince, [0, beat ? 0.12 : 0.25], [beat ? 1.35 : 0.9, 1], { extrapolateRight: 'clamp' }) : 1;
  const flash = beat && item ? interpolate(itemSince, [0, 0.13], [0.85, 0], { extrapolateRight: 'clamp' }) : 0;
  const textIn = item ? interpolate(itemSince, [beat ? 0.05 : 0.15, beat ? 0.2 : 0.4], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const tilt = idx % 2 ? 2.2 : -2.2;

  return (
    <AbsoluteFill style={{ background: bg, overflow: 'hidden' }}>
      {/* halftone dots */}
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(${INK}22 2.5px, transparent 3px)`, backgroundSize: '26px 26px', opacity: beat ? 0.6 : 0.35 }} />

      {/* title */}
      <div style={{ position: 'absolute', top: 110, left: 40, right: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
        <div style={{ background: INK, color: 'white', fontFamily: 'LilitaOne', fontSize: fit(video.title, 74, 1600), padding: '14px 36px', borderRadius: 28, transform: `rotate(-1.5deg) scale(${idx < 0 ? punch : 1})`, textAlign: 'center' }}>
          {video.title}
        </div>
        {video.base && idx >= 0 && (
          <div style={{ fontFamily: 'Jua', fontSize: 64, color: INK, background: 'white', border: `6px solid ${INK}`, borderRadius: 22, padding: '4px 28px' }}>
            {video.base.ko} <span style={{ fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 44 }}>= {video.base.en}</span>
          </div>
        )}
      </div>

      {/* intro: a teaser grid of every picture, the base word on top */}
      {idx < 0 && (
        <>
          <div style={{ position: 'absolute', top: 330, left: 60, width: 960, display: 'flex', flexWrap: 'wrap', gap: 30, opacity: beat ? 0.45 : 1 }}>
            {items.slice(0, 6).map((it, i) => (
              <div key={i} style={{ width: 300, height: 300, borderRadius: 24, overflow: 'hidden', border: `6px solid ${INK}`, transform: `rotate(${i % 2 ? 2 : -2}deg) scale(${interpolate(t, [i * 0.06, i * 0.06 + 0.2], [0.6, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })})`, background: 'white' }}>
                {it.image && <Img src={staticFile(it.image)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
              </div>
            ))}
          </div>
          {video.base ? (
            <div style={{ position: 'absolute', top: 560, left: 0, right: 0, textAlign: 'center', transform: `scale(${punch * 1.02}) rotate(-3deg)` }}>
              <div style={{ display: 'inline-block', background: 'white', border: `10px solid ${INK}`, borderRadius: 40, padding: '10px 60px', boxShadow: `14px 14px 0 ${INK}` }}>
                <Ko ko={video.base.ko} size={300} />
                <div style={{ fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 70, color: INK, marginTop: -10 }}>{video.base.en}</div>
              </div>
            </div>
          ) : null}
          <div style={{ position: 'absolute', top: beat ? 1340 : 1060, left: 60, right: 60, textAlign: 'center', fontFamily: 'TikTokSans', fontWeight: 800, fontSize: beat ? 60 : 76, color: INK }}>
            {beat ? `${items.length} forms. Watch the ending change.` : `${items.length} ways, one for each person.`}
          </div>
        </>
      )}

      {/* the item */}
      {item && (
        <>
          <div style={{ position: 'absolute', top: beat ? 400 : 330, left: (W - 860) / 2, width: 860, height: 860, transform: `scale(${punch * slam}) rotate(${tilt}deg)` }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: 40, overflow: 'hidden', border: `10px solid ${INK}`, background: 'white', boxShadow: `16px 16px 0 ${INK}` }}>
              {item.image && <Img src={staticFile(item.image)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
            </div>
            <div style={{ position: 'absolute', top: -30, right: -24, background: accent, border: `6px solid ${INK}`, borderRadius: 999, fontFamily: 'LilitaOne', fontSize: 52, color: INK, padding: '4px 26px', transform: 'rotate(6deg)' }}>
              {idx + 1}/{items.length}
            </div>
          </div>
          <div style={{ position: 'absolute', top: beat ? 1330 : 1270, left: 40, right: 40, textAlign: 'center', opacity: textIn, transform: `translateY(${(1 - textIn) * 40}px)` }}>
            {item.label && (
              <div style={{ display: 'inline-block', fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 56, color: INK, background: accent, border: `5px solid ${INK}`, borderRadius: 18, padding: '4px 24px', marginBottom: 18 }}>
                {item.label}
              </div>
            )}
            <div style={{ transform: `scale(${beat ? punch : 1})` }}><Ko ko={item.ko} hl={item.hl} size={fit(item.ko, 170, 1900)} /></div>
            <div style={{ fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 62, color: INK, marginTop: 6 }}>{item.en}</div>
          </div>
        </>
      )}

      {/* outro: every form at once, to screenshot */}
      {idx >= items.length && (
        <div style={{ position: 'absolute', top: video.base ? 330 : 280, left: 70, right: 70, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {items.map((it, i) => {
            const p = interpolate(t - outro, [i * 0.08, i * 0.08 + 0.18], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 22, background: 'white', border: `6px solid ${INK}`, borderRadius: 24, padding: '8px 18px', opacity: p, transform: `translateX(${(1 - p) * 120}px)` }}>
                {it.image && <Img src={staticFile(it.image)} style={{ width: 120, height: 120, borderRadius: 16, objectFit: 'cover' }} />}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {it.label && <span style={{ fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 32, color: '#5B6475' }}>{it.label}</span>}
                  <Ko ko={it.ko} hl={it.hl} size={it.ko.length > 7 ? 58 : 68} />
                  <span style={{ fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 34, color: INK }}>{it.en}</span>
                </div>
              </div>
            );
          })}
          {video.outro && (
            <div style={{ marginTop: 14, alignSelf: 'center', background: INK, color: 'white', fontFamily: 'LilitaOne', fontSize: 56, padding: '12px 34px', borderRadius: 24, transform: `scale(${punch}) rotate(-1.5deg)` }}>
              {video.outro}
            </div>
          )}
        </div>
      )}

      <div style={{ position: 'absolute', bottom: 70, left: 0, right: 0, textAlign: 'center', fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 38, color: INK, opacity: 0.75 }}>hanbokstudy.com</div>
      <AbsoluteFill style={{ background: 'white', opacity: flash }} />

      {[...(video.introAudio ?? []), ...items.flatMap(it => it.audio ?? [])].map((a, i) => (
        <Sequence key={i} from={Math.round(a.at * fps)}><Audio src={staticFile(a.src)} /></Sequence>
      ))}
      {video.music && <Audio src={staticFile(video.music)} volume={video.musicVolume ?? 0.5} />}
    </AbsoluteFill>
  );
};
