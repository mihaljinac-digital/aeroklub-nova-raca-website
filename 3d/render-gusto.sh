#!/bin/zsh
# Pravi međukadrovi (mreža 144/T i 160/T): 1. osnovni s propelerom, 2. polovice, 3. i 4. četvrtine. Nastavlja gdje je stao.
cd ${0:a:h}/..; B=~/Applications/Blender.app/Contents/MacOS/Blender
T(){ python3 -c "
k=$1;G=[(i,i/144) for i in range(1125)]+[(i,8+i/160) for i in range(225)]
f={0:lambda i:i%4==0,1:lambda i:i%4==2,2:lambda i:i%2==1 and i<1012,3:lambda i:i%2==1 and i>1011}[k]
print(','.join('%.6f'%t for i,t in G if f(i) and (k==0 and t>7.2 or k and (.83<t<7.02 or t>7.19))))"; }
for k in 0 1 2 3; do for d in w:1600x900 p:720x1280; do echo "KRUG $k $d"; $B -b 3d/out/hd.blend -P 3d/film.py -- --t $(T $k) --size ${d##*:} --s $((k ? 22 : 32)) --out 3d/out/film/${d%%:*} --skip 2>&1 | grep --line-buffered -E 'rror|line |FRAME'; done; done; echo GOTOVO
