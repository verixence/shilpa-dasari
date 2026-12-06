#!/bin/bash
cd "$(dirname "$0")/.."
S=${1:-../instagram}; O=media/reels
for c in De584NyS9XG DgKfKI6SqCL DfzrFybyReZ DeMc-fYpxGO DgcbMgwo7Nm; do
  HAS=$(ffprobe -v error -select_streams a -show_entries stream=codec_type -of csv=p=0 $S/reel-$c.mp4 | head -1)
  if [ -n "$HAS" ]; then A1="-c:a aac -b:a 56k -ac 1"; A2="-c:a libopus -b:a 40k -ac 1"; else A1="-an"; A2="-an"; fi
  ffmpeg -hide_banner -loglevel error -y -i $S/reel-$c.mp4 -vf "scale=720:1280:flags=lanczos,fps=30" -c:v libx264 -preset slow -crf 34 -profile:v main -pix_fmt yuv420p -maxrate 700k -bufsize 1400k -movflags +faststart $A1 $O/reel-$c.mp4
  echo "mp4 $c done"
  ffmpeg -hide_banner -loglevel error -y -i $S/reel-$c.mp4 -vf "scale=720:1280:flags=lanczos,fps=30" -c:v libvpx-vp9 -crf 37 -b:v 500k -maxrate 750k -deadline good -cpu-used 3 -row-mt 1 -pix_fmt yuv420p $A2 $O/reel-$c.webm
  echo "webm $c done"
done
echo ALLDONE
