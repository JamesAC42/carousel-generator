import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, staticFile,
  useCurrentFrame, useVideoConfig
} from 'remotion';
import type { ContrastShot, ContrastVideo } from './types';

const INK = '#1D2433';
const LABEL_COLORS = ['#2EC4B6', '#FF7A59'];
const CHIP = ['#FFD34E', '#8FD0FF', '#FF9E7A', '#A9E38E', '#D9CCFF', '#FFB3D1', '#7FE0D0', '#FFE08A'];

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

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
// A hard dark outline made of shadows (text-stroke draws inside thin fonts and can vanish).
const outline = (px: number): React.CSSProperties => {
  if (!px) return {};
  const r = Math.max(2, Math.round(px / 2));
  const steps = 16;
  const shadows = Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return `${(Math.cos(a) * r).toFixed(1)}px ${(Math.sin(a) * r).toFixed(1)}px 0 ${INK}`;
  });
  return { textShadow: [...shadows, `0 ${r + 2}px 8px rgba(0,0,0,0.5)`].join(', ') };
};

// The shot's picture: its clip if it has one, otherwise the still with a slow zoom.
const Shot: React.FC<{ shot: ContrastShot; index: number; t: number; fps: number }> = ({ shot, index, t, fps }) => {
  const len = (shot.end ?? 0) - (shot.start ?? 0);
  const p = Math.min(1, Math.max(0, (t - (shot.start ?? 0)) / Math.max(0.1, len)));
  const zoom = shot.clip ? 1 : 1.02 + 0.07 * p;
  const origin = ['50% 35%', '40% 55%', '60% 45%', '50% 60%'][index % 4];
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: INK }}>
      {shot.image && <Img src={staticFile(shot.image)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})`, transformOrigin: origin }} />}
      {shot.clip && (
        <Sequence from={Math.round((shot.start ?? 0) * fps)} durationInFrames={Math.max(1, Math.round(len * fps))}>
          <OffthreadVideo src={staticFile(shot.clip)} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

export const Contrast: React.FC<{ video: ContrastVideo }> = ({ video }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const loaded = useFonts();
  const t = frame / fps;
  const shots = video.shots;
  const outro = video.outroStart ?? Infinity;
  const idx = t >= outro ? shots.length : Math.max(0, shots.findIndex(s => t < (s.end ?? Infinity)));
  const shot = shots[Math.min(idx, shots.length - 1)];
  const pairs = video.mode === 'pairs';
  const total = pairs ? shots.length : shots.reduce((n, s) => n + s.words.length, 0);
  const before = shots.slice(0, idx).reduce((n, s) => n + (pairs ? 1 : s.words.length), 0);
  if (!loaded) return <AbsoluteFill style={{ background: INK }} />;

  const since = t - (shot.start ?? 0);
  const captionIn = interpolate(since, [0, 0.25], [0, 1], clamp);
  const allWords = shots.flatMap(s => s.words);

  return (
    <AbsoluteFill style={{ background: INK }}>
      {idx < shots.length && <Shot shot={shot} index={idx} t={t} fps={fps} />}

      {idx < shots.length && (
        <>
          {/* shade the top and bottom so the text reads on any picture */}
          <AbsoluteFill style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)' }} />

          {/* the story line */}
          <div style={{ position: 'absolute', top: 170, left: 60, right: 60, textAlign: 'center', opacity: captionIn, transform: `translateY(${(1 - captionIn) * -20}px)` }}>
            <span style={{ fontFamily: 'TikTokSans, Jua', fontWeight: 800, fontSize: shot.caption.length > 44 ? 58 : 66, lineHeight: 1.2, color: 'white', ...outline(10) }}>
              {shot.caption}
            </span>
          </div>

          {/* the word(s) */}
          <div style={{ position: 'absolute', top: pairs ? 1090 : 1180, left: 50, right: 150, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 22 }}>
            {(() => {
              const first = shot.wordAt?.[0] ?? Infinity;
              const pIn = interpolate(t - first, [0, 0.18], [0, 1], clamp);
              return (
                <div style={{ display: 'flex', gap: 14, alignItems: 'center', opacity: pIn }}>
                  <div style={{ background: INK, color: 'white', fontFamily: 'LilitaOne', fontSize: 50, padding: '4px 24px', borderRadius: 999, border: '5px solid white' }}>
                    {pairs ? before + 1 : before + 1}/{total}
                  </div>
                  {pairs && (
                    <div style={{ background: 'white', color: INK, fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 46, padding: '6px 24px', borderRadius: 999, border: `5px solid ${INK}` }}>
                      “{shot.words[0].en}”
                    </div>
                  )}
                </div>
              );
            })()}
            {shot.words.map((w, i) => {
              const at = shot.wordAt?.[i] ?? Infinity;
              const s = t - at;
              const pop = interpolate(s, [0, 0.12, 0.24], [0.6, 1.08, 1], clamp);
              const o = interpolate(s, [0, 0.08], [0, 1], clamp);
              if (pairs) {
                return (
                  <div key={i} style={{ opacity: o, transform: `scale(${pop})`, transformOrigin: 'left center', display: 'flex', alignItems: 'center', gap: 18, background: 'white', border: `7px solid ${INK}`, borderRadius: 34, padding: '10px 30px 10px 14px', boxShadow: `10px 10px 0 ${INK}` }}>
                    <div style={{ background: LABEL_COLORS[i], color: 'white', fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 38, padding: '8px 18px', borderRadius: 20, ...outline(0) }}>
                      {video.pairLabels?.[i] ?? (i ? 'Polite' : 'Casual')}
                    </div>
                    <span style={{ fontFamily: 'Jua', fontSize: 104, color: INK, lineHeight: 1.1, whiteSpace: 'nowrap' }}>{w.ko}</span>
                  </div>
                );
              }
              return (
                <div key={i} style={{ opacity: o, transform: `scale(${pop})`, transformOrigin: 'left center', background: 'white', border: `8px solid ${INK}`, borderRadius: 40, padding: '6px 40px 14px', boxShadow: `12px 12px 0 ${INK}` }}>
                  <div style={{ fontFamily: 'Jua', fontSize: w.ko.length <= 5 ? 150 : w.ko.length <= 9 ? 112 : 80, color: INK, lineHeight: 1.1, maxWidth: 820, wordBreak: 'keep-all' }}>{w.ko}</div>
                  <div style={{ fontFamily: 'TikTokSans', fontWeight: 800, fontSize: w.en.length > 24 ? 44 : 58, color: INK, marginTop: -6, maxWidth: 820 }}>{w.en}</div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* end card: every word at once, to save or screenshot */}
      {idx >= shots.length && (
        <AbsoluteFill>
          {shots.at(-1)?.image && <Img src={staticFile(shots.at(-1)!.image!)} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(18px) brightness(0.55)', transform: 'scale(1.1)' }} />}
          <div style={{ position: 'absolute', top: 180, left: 60, right: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
            <div style={{ fontFamily: 'LilitaOne', fontSize: video.title.length > 30 ? 66 : 78, color: 'white', textAlign: 'center', lineHeight: 1.1, ...outline(10) }}>{video.title}</div>
            {pairs ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', marginTop: 10 }}>
                <div style={{ display: 'flex', gap: 16, justifyContent: 'flex-end', paddingRight: 10 }}>
                  {[0, 1].map(i => (
                    <div key={i} style={{ width: 300, textAlign: 'center', background: LABEL_COLORS[i], color: 'white', fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 32, borderRadius: 16, padding: '6px 0' }}>
                      {video.pairLabels?.[i] ?? (i ? 'Polite' : 'Casual')}
                    </div>
                  ))}
                </div>
                {shots.map((s, i) => {
                  const p = interpolate(t - outro, [i * 0.1, i * 0.1 + 0.2], [0, 1], clamp);
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16, background: 'white', border: `6px solid ${INK}`, borderRadius: 26, padding: '10px 10px 10px 24px', opacity: p, transform: `translateX(${(1 - p) * 120}px)` }}>
                      <span style={{ flex: 1, fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 36, color: INK }}>{s.words[0].en}</span>
                      {s.words.map((w, j) => (
                        <span key={j} style={{ width: 300, textAlign: 'center', fontFamily: 'Jua', fontSize: w.ko.length > 6 ? 46 : w.ko.length > 5 ? 56 : 66, color: INK, whiteSpace: 'nowrap' }}>{w.ko}</span>
                      ))}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, justifyContent: 'center', marginTop: 10 }}>
                {allWords.map((w, i) => {
                  const p = interpolate(t - outro, [i * 0.07, i * 0.07 + 0.2], [0, 1], clamp);
                  return (
                    <div key={i} style={{ width: w.ko.length > 9 ? 920 : 452, background: 'white', border: `6px solid ${INK}`, borderRadius: 26, padding: '6px 22px 10px', opacity: p, transform: `scale(${0.8 + 0.2 * p})`, display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 16 }}>
                      <span style={{ background: CHIP[i % CHIP.length], fontFamily: 'LilitaOne', fontSize: 34, color: INK, borderRadius: 999, padding: '0 14px', border: `4px solid ${INK}`, alignSelf: 'center' }}>{i + 1}</span>
                      <span style={{ fontFamily: 'Jua', fontSize: w.ko.length > 9 ? 56 : 70, color: INK, wordBreak: 'keep-all' }}>{w.ko}</span>
                      <span style={{ fontFamily: 'TikTokSans', fontWeight: 800, fontSize: w.en.length > 8 && w.ko.length <= 9 ? 30 : 36, color: '#5B6475' }}>{w.en}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {video.outro && (
              <div style={{ marginTop: 26, background: '#FFD34E', color: INK, fontFamily: 'LilitaOne', fontSize: 60, padding: '12px 40px', borderRadius: 26, border: `6px solid ${INK}`, transform: 'rotate(-1.5deg)' }}>
                {video.outro}
              </div>
            )}
          </div>
        </AbsoluteFill>
      )}

      <div style={{ position: 'absolute', bottom: 70, left: 0, right: 0, textAlign: 'center', fontFamily: 'TikTokSans', fontWeight: 800, fontSize: 36, color: 'white', opacity: 0.85, ...outline(6) }}>hanbokstudy.com</div>

      {shots.flatMap(s => s.audio ?? []).map((a, i) => (
        <Sequence key={i} from={Math.round(a.at * fps)}><Audio src={staticFile(a.src)} /></Sequence>
      ))}
      {(video.sfx ?? []).map((s, i) => (
        <Sequence key={`sfx${i}`} from={Math.round(((shots[s.shot]?.start ?? 0) + (s.at ?? 0)) * fps)}><Audio src={staticFile(s.src)} volume={s.volume ?? 0.35} /></Sequence>
      ))}
      {video.music && <Audio src={staticFile(video.music)} volume={video.musicVolume ?? 0.12} />}
    </AbsoluteFill>
  );
};
