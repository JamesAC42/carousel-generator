// Renders a few frames of a timed build video for checking: node scripts/build-stills.mjs public/build/<slug>/video.json <out-dir> <seconds>...
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import fs from 'fs'; import path from 'path';
const [file, outDir, ...times] = process.argv.slice(2);
const video = JSON.parse(fs.readFileSync(file, 'utf8'));
const inputProps = { video };
const browserExecutable = process.env.CHROME_PATH;
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const composition = await selectComposition({ serveUrl, id: 'BuildSentence', inputProps, browserExecutable });
fs.mkdirSync(outDir, { recursive: true });
for (const t of times) {
  await renderStill({ composition, serveUrl, inputProps, browserExecutable, frame: Math.round(Number(t) * 30), output: `${outDir}/f-${t}.png`, scale: 0.5 });
  console.log('still', t);
}
