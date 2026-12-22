#!/bin/zsh
# Paket za običan PHP hosting (Apache) u objava/dist-ftp: objava/build-ftp.sh https://domena
set -e; cd ${0:a:h}/..; export NEXT_PUBLIC_CMS=1 OUT=dist-ftp
T=$(mktemp); if curl -sf --max-time 20 "$1/sadrzaj/sadrzaj.json" -o $T && node -e "JSON.parse(require('fs').readFileSync('$T','utf8')).clanovi.length" ; then export OBJAVLJENI_SADRZAJ=$T; echo "ugrađujem sadržaj s $1"; else echo "nema objavljenog sadržaja, uzimam početni"; fi
 objava/build.sh $1
D=objava/dist-ftp; rm $D/staticwebapp.config.json; cp -R objava/php/. $D/
printf '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>%s/</loc></url></urlset>\n' $1 > $D/sitemap.xml; printf 'Sitemap: %s/sitemap.xml\n' $1 >> $D/robots.txt
node --input-type=module -e '
import fs from "fs";const h=fs.readFileSync("'$D'/index.html","utf8");const d=JSON.parse(h.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)[1]).props.pageProps.initial;
fs.writeFileSync("'$D'/sadrzaj/sadrzaj.json",JSON.stringify(d,null,4));console.log("sadržaj:",Object.entries(d).map(([k,v])=>k+(Array.isArray(v)?" "+v.length:"")).join(", "))'
du -sh $D
