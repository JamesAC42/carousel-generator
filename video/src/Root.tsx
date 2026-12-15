import React from 'react';
import { Composition } from 'remotion';
import { LessonVideo } from './LessonVideo';
import { Thumbnail } from './Thumbnail';
import { Scene, dialogueStart, estimateTimings, sceneDuration } from './scene';
import sample from './sample-scene.json';
import { BuildSentence } from './build/BuildSentence';
import type { BuildVideo } from './build/types';
import buildSample from '../build/seagull.json';
import { Flash } from './flash/Flash';
import type { FlashVideo } from './flash/types';
import { Contrast } from './contrast/Contrast';
import type { ContrastVideo } from './contrast/types';

const FPS = 30;

export const Root: React.FC = () => (<>
  <Composition
    id="LessonVideo"
    component={LessonVideo}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={FPS * 10}
    defaultProps={{ scene: sample as unknown as Scene }}
    calculateMetadata={({ props }) => {
      // Scenes without narration have no timings yet; estimate them from text length.
      const beats = props.scene.beats.every(b => typeof b.start === 'number')
        ? props.scene.beats
        : estimateTimings(props.scene.beats, dialogueStart(props.scene));
      const scene = { ...props.scene, beats };
      return { durationInFrames: Math.ceil(sceneDuration(scene) * FPS), props: { scene } };
    }}
  />
  <Composition id="Thumbnail" component={Thumbnail} width={1080} height={1920} fps={FPS} durationInFrames={1}
    defaultProps={{ scene: sample as unknown as Scene }} />
  <Composition
    id="BuildSentence"
    component={BuildSentence}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={FPS * 10}
    defaultProps={{ video: buildSample as unknown as BuildVideo }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil((props.video.duration ?? 10) * FPS) })}
  />
  <Composition
    id="Flash"
    component={Flash}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={FPS * 10}
    defaultProps={{ video: { slug: 'sample', mode: 'list', title: 'Sample', items: [{ ko: '안녕', en: 'hi' }] } as FlashVideo }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil((props.video.duration ?? 10) * FPS) })}
  />
  <Composition
    id="Contrast"
    component={Contrast}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={FPS * 10}
    defaultProps={{ video: { slug: 'sample', mode: 'words', title: 'Sample', shots: [{ caption: 'Sample', words: [{ ko: '커요', en: 'big' }] }] } as ContrastVideo }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil((props.video.duration ?? 10) * FPS) })}
  />
</>);
