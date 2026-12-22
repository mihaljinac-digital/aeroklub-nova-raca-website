// Teksture za HD model: node 3d/hd-tex.mjs
import sharp from 'sharp'
import {mkdirSync} from 'fs'
import {sheet,paint,glass,X,Z,P,S,H,rr,windows,wind} from './livery.mjs'
mkdirSync('3d/out/tex',{recursive:true})
const out=(svg,f,density=72)=>sharp(Buffer.from(svg),{density,limitInputPixels:false}).png({compressionLevel:3}).toFile('3d/out/tex/'+f)
// reljef: siva 128 = ravno
const riv=(x,z,r=2.1)=>`<circle cx="${X(x).toFixed(1)}" cy="${Z(z).toFixed(1)}" r="${r}" fill="#d8d8d8"/>`
const row=(x0,z0,x1,z1,st=.032)=>{const n=Math.round(Math.hypot(x1-x0,z1-z0)/st);let o='';for(let i=0;i<=n;i++)o+=riv(x0+(x1-x0)*i/n,z0+(z1-z0)*i/n);return o}
const L=(pts,w=2.6,c='#2a2a2a')=>`<path d="${P(pts).slice(0,-1)}" fill="none" stroke="${c}" stroke-width="${w}"/>`
const bump=()=>{
 let o=`<rect width="4096" height="${H}" fill="#808080"/>`
 for(const x of[4.6,5.45,6.3,6.95])o+=L([[x,.6],[x,2.3]],1.8,'#5a5a5a')+row(x-.02,.7,x-.02,2.2)+row(x+.02,.7,x+.02,2.2)
 for(const x of[5.02,5.88,6.62])o+=row(x,.8,x,2.0,.04)
 for(const z of[1.22,1.62])o+=row(4.6,z,7.0,z+.03,.04)
 o+=row(1.18,.7,1.18,1.8,.03)+row(1.2,1.06,4.55,1.06,.035)+L([[1.14,1.04],[4.6,1.04]],1.8,'#5a5a5a')
 o+=L([[1.93,.95],[1.93,1.66],[2.06,2.17],[2.69,2.17],[2.71,.95],[1.93,.95]],3.6,'#101010')+L([[3.33,1.0],[3.33,2.13],[3.97,2.05],[3.97,1.0],[3.33,1.0]],3,'#101010')
 o+=L([[0,1.28],[1.14,1.28]],3,'#101010')
 for(const x of[.12,.38,.64,.9,1.1])o+=`<circle cx="${X(x)}" cy="${Z(1.30)}" r="5" fill="#b8b8b8"/><circle cx="${X(x)}" cy="${Z(1.30)}" r="2" fill="#303030"/><circle cx="${X(x)}" cy="${Z(1.26)}" r="5" fill="#b8b8b8"/>`
 o+=`<rect x="${X(2.38)}" y="${Z(1.635)}" width="${.17*S}" height="${.06*S}" rx="10" fill="#4a4a4a"/><rect x="${X(2.4)}" y="${Z(1.62)}" width="${.13*S}" height="${.03*S}" rx="6" fill="#dcdcdc"/>`
 for(const w of windows)o+=`<g fill="none" stroke="#c8c8c8" stroke-width="16"><path d="${P(w)}" stroke-linejoin="round" stroke-width="${.07*S+20}"/></g><g fill="#606060" stroke="#606060">${rr(w,.037)}</g>`
 return o}
// 0 = boja, 1 = guma/brtva
const seal=()=>`<rect width="4096" height="${H}" fill="#000"/>${windows.map(w=>`<g fill="#fff" stroke="#fff">${rr(w,.043)}</g>`).join('')}<g fill="#fff" stroke="#fff">${rr(wind,.03)}</g>`
await Promise.all([out(sheet(paint),'livery.png',144),out(sheet(glass),'glass.png',144),out(sheet(seal),'seal.png',144),sharp(Buffer.from(sheet(bump)),{density:144}).blur(.8).png({compressionLevel:3}).toFile('3d/out/tex/bump.png')])
// krilo: u=|y|/5, v=(x-1.5)/2 (v prema gore)
{const W=6144,h=2458,ux=y=>y/5*W,vy=x=>h-(x-1.5)/2*h;let o=`<rect width="${W}" height="${h}" fill="#808080"/>`
 const c=(y,x)=>`<circle cx="${ux(y).toFixed(1)}" cy="${vy(x).toFixed(1)}" r="4" fill="#e0e0e0"/>`
 for(let y=.62;y<4.65;y+=.335){for(let x=1.98;x<2.86;x+=.03)o+=c(y,x)}
 for(const x of[2.27,2.33,2.79,2.85])for(let y=.45;y<4.62;y+=.028)o+=c(y,x)
 for(const y of[1.96,3.3])o+=`<path d="M${ux(y)} ${vy(1.8)}V${vy(2.88)}" stroke="#3c3c3c" stroke-width="4"/>`
 o+=`<path d="M${ux(.4)} ${vy(2.3)}H${ux(4.62)}" stroke="#4c4c4c" stroke-width="3"/>`
 for(const y of[1.2,2.6,3.9])o+=`<ellipse cx="${ux(y)}" cy="${vy(2.55)}" rx="62" ry="58" fill="none" stroke="#303030" stroke-width="4"/>`
 await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}">${o}</svg>`)).blur(.9).png().toFile('3d/out/tex/wing_bump.png')}
// ploča s instrumentima 1.04 x .36 m
const PW=4096,PH=1418,px=y=>(y+.52)/1.04*PW,pz=z=>(1.78-z)/.36*PH,F='font-family="Arial Narrow, Arial" font-weight="bold"'
const G=[[-.42,1.695,'asi'],[-.315,1.695,'ai'],[-.21,1.695,'alt'],[-.42,1.59,'tc'],[-.315,1.59,'hi'],[-.21,1.59,'vsi'],[-.10,1.695,'vor'],[-.10,1.59,'vor2'],[.27,1.70,'map'],[.37,1.70,'rpm'],[.46,1.70,'clk']]
const dial=(k)=>{const R=172;let o=`<circle r="${R+4}" fill="#07080a"/>`
 const tick=(n,a0,a1,maj,lab)=>{for(let i=0;i<=n;i++){const a=(a0+(a1-a0)*i/n)*Math.PI/180,M=i%maj==0,r=M?R*.76:R*.85,s=Math.sin(a),c=-Math.cos(a);o+=`<path d="M${s*r} ${c*r}L${s*R*.95} ${c*R*.95}" stroke="#f3f1e6" stroke-width="${M?6:3}"/>`;if(M&&lab&&lab[i/maj]!==undefined)o+=`<text x="${s*R*.56}" y="${c*R*.56+13}" font-size="38" text-anchor="middle" fill="#f3f1e6" ${F}>${lab[i/maj]}</text>`}}
 const arc=(a0,a1,col,r=.92,w=11)=>{const p=a=>{const t=a*Math.PI/180;return `${Math.sin(t)*R*r} ${-Math.cos(t)*R*r}`};o+=`<path d="M${p(a0)}A${R*r} ${R*r} 0 ${a1-a0>180?1:0} 1 ${p(a1)}" fill="none" stroke="${col}" stroke-width="${w}"/>`}
 const needle=(a,l=.8,w=9,c='#fff')=>{o+=`<g transform="rotate(${a})"><path d="M${-w/2} ${R*.2}L${-w/2} ${-R*l*.8}L0 ${-R*l}L${w/2} ${-R*l*.8}L${w/2} ${R*.2}Z" fill="${c}"/></g><circle r="15" fill="#16181b"/>`}
 const cap=(t,y=62,f=22)=>{o+=`<text y="${y}" font-size="${f}" text-anchor="middle" fill="#cfcdc3" ${F}>${t}</text>`}
 if(k=='asi'){tick(32,20,330,4,['','40','60','80','100','120','140','160','180']);arc(70,215,'#f4f4f0',.80,8);arc(100,250,'#2f9e4f');arc(250,300,'#e0b21c');arc(300,304,'#d02020',.88,34);cap('AIRSPEED',-50);cap('MPH',72);needle(20)}
 if(k=='alt'){tick(50,0,360,5,['0','1','2','3','4','5','6','7','8','9']);cap('ALT',-46,24);o+=`<rect x="52" y="-17" width="66" height="34" fill="#000" stroke="#999" stroke-width="2"/><text x="85" y="11" font-size="26" text-anchor="middle" fill="#fff" ${F}>1013</text>`;needle(155,.85,8);needle(16,.5,15)}
 if(k=='vsi'){tick(20,-180,90,5,['','','0','5','10']);cap('VERTICAL SPEED',52,20);needle(-90)}
 if(k=='ai')o+=`<clipPath id="c${k}"><circle r="${R*.86}"/></clipPath><g clip-path="url(#c${k})" ><g transform="rotate(-2)"><rect x="-200" y="-200" width="400" height="204" fill="#2f78b8"/><rect x="-200" y="4" width="400" height="200" fill="#6b4425"/><path d="M-200 4H200" stroke="#fff" stroke-width="5"/>${[-60,-32,40,68].map(y=>`<path d="M${-(y%5?26:44)} ${y}h${y%5?52:88}" stroke="#fff" stroke-width="4"/>`).join('')}</g></g>${[-60,-30,-20,-10,0,10,20,30,60].map(a=>`<path transform="rotate(${a})" d="M0 ${-R*.95}V${-R*.8}" stroke="#fff" stroke-width="5"/>`).join('')}<path d="M-95 6h58l15 16M95 6h-58l-15 16" stroke="#ff8c1a" stroke-width="10" fill="none"/><circle cy="6" r="6" fill="#ff8c1a"/>`
 if(k=='hi'){tick(72,-50,310,6,['N','3','6','E','12','15','S','21','24','W','30','33']);o+=`<path d="M0 -84l14 40 60 34v14l-60-14-6 52 24 18v10l-32-8-32 8v-10l24-18-6-52-60 14v-14l60-34Z" fill="none" stroke="#ff8c1a" stroke-width="6"/>`}
 if(k=='tc'){o+=`<path d="M-120 0h75l20-14h50l20 14h75" stroke="#fff" stroke-width="12" fill="none"/><path d="M-150 -6l28 6M150 -6l-28 6M-142 48l26-10M142 48l-26-10" stroke="#fff" stroke-width="7"/><rect x="-78" y="62" width="156" height="34" rx="17" fill="#d9dbc0"/><circle cx="2" cy="79" r="14" fill="#111"/><path d="M-20 62v34M20 62v34" stroke="#111" stroke-width="4"/>`;cap('TURN COORDINATOR',-62,20);cap('2 MIN',130,22)}
 if(/vor/.test(k)){tick(36,20,380,3,['N','3','6','E','12','15','S','21','24','W','30','33']);o+=`<circle r="${R*.42}" fill="#101215"/>${[-50,-30,30,50].map(x=>`<circle cx="${x}" r="5" fill="#fff"/>`).join('')}<path d="M${k=='vor'?-12:24} -70V70" stroke="#fff" stroke-width="6"/>`}
 if(k=='map'){tick(25,-130,130,5,['10','15','20','25','30','35']);arc(-60,60,'#2f9e4f');arc(118,122,'#d02020',.88,34);cap('MANIFOLD',50,20);cap('IN HG',76,20);needle(62)}
 if(k=='rpm'){tick(35,-130,130,5,['0','5','10','15','20','25','30','35']);arc(30,70,'#2f9e4f');arc(70,74,'#d02020',.88,34);cap('RPM',50,24);cap('x100',76,20);needle(-130)}
 if(k=='clk'){tick(60,0,360,5,['12','1','2','3','4','5','6','7','8','9','10','11']);needle(300,.5,12);needle(60,.78,8)}
 return o}
let p=`<rect width="${PW}" height="${PH}" fill="#24272a"/>`
for(const[y,z,k]of G)p+=`<g transform="translate(${px(y)} ${pz(z)})">${dial(k)}</g>`
// radio stog
const rad=(z,h,a,b,la,lb,col='#ff5a1f')=>`<g transform="translate(${px(-.015)} ${pz(z)})"><rect width="${.19/1.04*PW}" height="${h/.36*PH}" rx="8" fill="#101113" stroke="#3a3d40" stroke-width="4"/><rect x="150" y="22" width="210" height="${h/.36*PH-62}" fill="#050303"/><rect x="390" y="22" width="210" height="${h/.36*PH-62}" fill="#050303"/><text x="255" y="${h/.36*PH-58}" font-size="50" text-anchor="middle" fill="${col}" font-family="Menlo" font-weight="bold">${a}</text><text x="495" y="${h/.36*PH-58}" font-size="50" text-anchor="middle" fill="${col}" font-family="Menlo" font-weight="bold">${b}</text><text x="255" y="${h/.36*PH-14}" font-size="20" text-anchor="middle" fill="#ddd" ${F}>${la}</text><text x="495" y="${h/.36*PH-14}" font-size="20" text-anchor="middle" fill="#ddd" ${F}>${lb}</text></g>`
p+=rad(1.765,.042,'123.50','121.50','COMM','STBY')+rad(1.717,.042,'113.80','110.30','NAV','STBY')+rad(1.669,.042,'7000','ALT','XPDR','MODE','#7dff9a')+rad(1.621,.03,'','','AUDIO','')
// motorski pokazivači
;['OIL T','OIL P','FUEL L','FUEL R','AMP','CHT'].forEach((t,i)=>{const x=px(.225+(i%6)*.043),y=pz(1.60);p+=`<g transform="translate(${x} ${y})"><rect width="140" height="190" rx="8" fill="#08090a" stroke="#50545a" stroke-width="4"/><path d="M20 120A60 60 0 0 1 120 120" fill="none" stroke="#2f9e4f" stroke-width="10"/><path d="M70 150L${40+i*11} 78" stroke="#fff" stroke-width="7"/><text x="70" y="178" font-size="26" fill="#eee" text-anchor="middle" ${F}>${t}</text></g>`})
;['MASTER','ALT','PUMP','BCN','NAV','LDG','STROBE','PITOT'].forEach((t,i)=>{const x=px(-.47+i*.047);p+=`<text x="${x}" y="${pz(1.462)}" font-size="24" fill="#e6e4da" text-anchor="middle" ${F}>${t}</text>`})
p+=`<rect x="${px(.24)}" y="${pz(1.50)}" width="560" height="70" rx="6" fill="#0c0d0e" stroke="#777" stroke-width="3"/><text x="${px(.24)+280}" y="${pz(1.50)+50}" font-size="46" fill="#f3f1e6" text-anchor="middle" ${F} letter-spacing="8">N670ML</text>`
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}">${p}</svg>`)).png().toFile('3d/out/tex/panel.png')
// natpisna pločica motora
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512"><rect width="1024" height="512" fill="#b9bcbd"/><rect x="24" y="24" width="976" height="464" fill="none" stroke="#1b1c1e" stroke-width="8"/><text x="512" y="150" font-size="112" text-anchor="middle" ${F} fill="#1b1c1e" letter-spacing="8">LYCOMING</text><path d="M60 200H964" stroke="#1b1c1e" stroke-width="5"/><text x="70" y="290" font-size="64" ${F} fill="#1b1c1e">MODEL  IO-360</text><text x="70" y="380" font-size="64" ${F} fill="#1b1c1e">HP  200</text></svg>`)).png().toFile('3d/out/tex/plate.png')
