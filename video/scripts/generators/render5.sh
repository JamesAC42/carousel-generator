#!/bin/bash
cd /home/user/carousel-generator/video
export CHROME_PATH=$(ls -d /opt/pw-browsers/chromium_headless_shell-1243/*/)chrome-headless-shell
export NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
mkdir -p /mnt/project-files/social/build-the-sentence/batch-5/
for s in lost whatsgood photo sithere togo howlong help; do
  echo "== $s $(date)"
  node scripts/make-build.mjs build/$s.json > /tmp/claude-0/gen/render-$s-short.log 2>&1 || { echo "FAIL $s"; continue; }
  ffmpeg -y -loglevel error -i out/build/$s.mp4 -c:v libx264 -preset slow -b:v 2400k -maxrate 3600k -bufsize 6000k -c:a aac -b:a 160k -movflags +faststart /mnt/project-files/social/build-the-sentence/batch-5/$s.mp4
  ls -la /mnt/project-files/social/build-the-sentence/batch-5/$s.mp4
done
echo DONE
cd /tmp/claude-0/gen/qa
for s in lost whatsgood photo sithere togo howlong help; do
  t=$(python3 -c "import json;print(json.load(open('/home/user/carousel-generator/video/build/$s.json'))['target']['ko'])")
  echo "=== $s"; node review.mjs /mnt/project-files/social/build-the-sentence/batch-5/$s.mp4 "$t" 2>&1 | grep -v -i warn
done > /tmp/claude-0/gen/qa/batch5.txt
