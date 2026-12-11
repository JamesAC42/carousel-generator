#!/bin/bash
cd /home/user/carousel-generator/video
export CHROME_PATH=$(ls -d /opt/pw-browsers/chromium_headless_shell-1243/*/)chrome-headless-shell
export NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
mkdir -p /mnt/project-files/social/build-the-sentence/batch-1-short/
for s in bangs microwave popular tomorrow spicy; do
  echo "== $s $(date)"
  node scripts/make-build.mjs build/$s-short.json > /tmp/claude-0/gen/render-$s-short.log 2>&1 || { echo "FAIL $s"; continue; }
  ffmpeg -y -loglevel error -i out/build/$s-short.mp4 -c:v libx264 -preset slow -b:v 2400k -maxrate 3600k -bufsize 6000k -c:a aac -b:a 160k -movflags +faststart /mnt/project-files/social/build-the-sentence/batch-1-short/$s.mp4
  ls -la /mnt/project-files/social/build-the-sentence/batch-1-short/$s.mp4
done
echo DONE
