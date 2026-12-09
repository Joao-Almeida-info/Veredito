#!/bin/bash
# uso: comusica.sh pasta_quadros arquivo_musica inicio duracao saida.mp4
cd "$(dirname "$0")"
FR=$1; M=$2; S=$3; D=$4; O=$5
FO=$(python3 -c "print(max(0,$D-1.0))")
ffmpeg -v error -y -ss $S -t $D -i "$M" -af "afade=t=in:d=0.15,afade=t=out:st=$FO:d=1.0" -ar 44100 -ac 2 /tmp/mus_$$.wav
ffmpeg -v error -y -framerate 30 -i $FR/%04d.jpg -i /tmp/mus_$$.wav -c:v libx264 -profile:v main -level 4.0 -crf 23 -maxrate 5M -bufsize 10M -preset veryfast -pix_fmt yuv420p -c:a aac -b:a 128k -ar 44100 -movflags +faststart -shortest $O.tmp.mp4 && mv $O.tmp.mp4 $O && echo "ok $O"
