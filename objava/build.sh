#!/bin/zsh
# Produkcijska mapa objava/dist (samo V1): objava/build.sh https://domena
set -e; cd ${0:a:h}/..; export NEXT_PUBLIC_SITE=$1 NEXT_PUBLIC_VIDEO_V=$(cat public/film/{w,p}/video.json | shasum | cut -c1-8); npx next build
OUT=objava/${OUT:-dist}; rm -rf $OUT; cp -R out $OUT; cd $OUT
rm -rf v1 v2 models preview images data file.svg globe.svg next.svg vercel.svg window.svg
cp ../staticwebapp.config.json .; node -e 'require("sharp")("film/w/000.webp").resize(1200,630,{fit:"cover"}).jpeg({quality:84,mozjpeg:true}).toFile("og.jpg")'
printf 'User-agent: *\nAllow: /\n' > robots.txt
grep -rlE '/(images|data|models|preview)/' --include='*.html' . && { echo 'HTML koristi izbačenu mapu'; exit 1; }; du -sh .; find . -type f | wc -l
