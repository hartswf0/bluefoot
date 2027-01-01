#!/bin/bash
# Portable MP4 plus segmented HD for the interactive player. Use an empty work directory.
set -eu
src=${1:-Between-the-Banks.mp4}
out=${2:-$(realpath "$(dirname "$0")"/../../..)}
mkdir -p "$out/banks"
ffmpeg -v error -y -threads 3 -i "$src" -vf scale=1280:640:flags=lanczos -filter_threads 1 -threads 5 -c:v libx264 -preset veryfast -profile:v high -level:v 4.0 -crf 19 -maxrate 5050k -bufsize 6000k -g 96 -keyint_min 96 -sc_threshold 0 -pix_fmt yuv420p -c:a aac -b:a 128k -f hls -hls_segment_type fmp4 -hls_time 8 -hls_playlist_type vod -hls_flags independent_segments -hls_fmp4_init_filename init.mp4 -hls_segment_filename "$out/banks/frame%02d.m4s" "$out/banks/film.m3u8"
if [ "${3:-}" = hd ];then exit 0;fi
for pass in 1 2;do
 opts=(-an -f null /dev/null)
 if [ "$pass" = 2 ];then opts=(-c:a aac -b:a 72k -movflags +faststart "$out/banks.mp4");fi
 ffmpeg -y -v error -threads 3 -i "$src" -filter_threads 1 -vf scale=848:424:flags=lanczos -threads 5 -c:v libx264 -preset fast -b:v 341k -pix_fmt yuv420p -pass "$pass" -passlogfile small "${opts[@]}"
done
