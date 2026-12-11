#!/bin/bash
cd /home/user/carousel-generator/video
export CHROME_PATH=$(ls -d /opt/pw-browsers/chromium_headless_shell-1243/*/)chrome-headless-shell NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
D=/mnt/project-files/social/new-formats/batch-1; mkdir -p $D
for s in sada aniyo; do
  echo "== $s $(date)"
  node scripts/make-flash.mjs flash/$s.json > /tmp/claude-0/gen/f1/$s.log 2>&1 || { echo "FAIL $s"; tail -3 /tmp/claude-0/gen/f1/$s.log; continue; }
  ffmpeg -y -loglevel error -i out/flash/$s.mp4 -c:v libx264 -preset slow -b:v 2400k -maxrate 3600k -bufsize 6000k -c:a aac -b:a 160k -movflags +faststart $D/$s.mp4
done
echo DONE
