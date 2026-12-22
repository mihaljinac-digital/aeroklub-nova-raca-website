#!/bin/zsh
# Render filma u 3d/out/film/{w,p}; nastavlja gdje je stao. render-film.sh [studio|polje|sve] Zatim: node 3d/film-pack.mjs
cd ${0:a:h}/..; B=~/Applications/Blender.app/Contents/MacOS/Blender; K=${1:-sve}
T(){ python3 -c "
T=[i/36 for i in range(282)]+[8+i/40 for i in range(57)];k='$1'
print(','.join('%.4f'%t for t in T if k=='sve' or (k=='studio')==(1.25<=t<=6.45)))"; }
X=$(python3 -c "print(','.join('%.4f'%(i/36) for i in range(27)))")
run(){ $B -b 3d/out/hd.blend -P 3d/film.py -- "$@" 2>&1 | grep --line-buffered -E 'rror|line |FRAME'; }
for d in w:1600x900 p:720x1280; do o=3d/out/film/${d%%:*}; z=${d##*:}; mkdir -p $o
 run --t $(T sve) --size $z --out $o --json $o/dijelovi.json
 [ $K != studio ] && run --t $X --size $z --s 32 --out $o --rendgen --skip
 run --t $(T $K) --size $z --s 32 --out $o --skip; done
