#!/bin/bash
# Fila de rascunhos: um de cada vez (só 2 núcleos).
cd "$(dirname "$0")"
enc(){ ffmpeg -v error -y -framerate 30 -i $1/%04d.jpg -i $2 -c:v libx264 -profile:v main -level 4.0 -crf 23 -maxrate 5M -bufsize 10M -preset veryfast -pix_fmt yuv420p -c:a aac -b:a 128k -ar 44100 -movflags +faststart -shortest $3.tmp.mp4 && mv $3.tmp.mp4 $3; }
for item in "$@"; do
  case $item in
   f4) rm -rf fr_f4; PORT=8771 node render3.js "f4.html?rapido" 28.04 fr_f4
       ffmpeg -v error -y -t 28.04 -i "/mnt/user-data/attachments/1ff3acf9-461e-589a-aaba-f725bb9132d0/0c01241b-Justin_Timberlake_-_Rock_Your_Body_Official_Video.mp3" -af "afade=t=out:st=26.9:d=1.1" -ar 44100 -ac 2 jt-f4.wav
       enc fr_f4 jt-f4.wav rasc-faltam4-veredle.mp4; echo "pronto f4";;
   f3) rm -rf fr_f3; PORT=8772 node render3.js "f3.html?rapido" 25.2 fr_f3; python3 sfx.py 25.2 ev-f3.json sfx-f3.wav
       enc fr_f3 sfx-f3.wav rasc-faltam3-onde.mp4; echo "pronto f3";;
   *) [ -f "$item.html" ] && { rm -rf fr_$item; PORT=8773 node render3.js "$item.html?rapido" $(cat $item.dur) fr_$item; python3 sfx.py $(cat $item.dur) ev-$item.json sfx-$item.wav; enc fr_$item sfx-$item.wav rasc-$item.mp4; echo "pronto $item"; };;
  esac
done
