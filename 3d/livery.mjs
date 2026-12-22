// Bočna projekcija bojenja N670ML. Gornji red: lijevi bok (nos lijevo). Donji red: desni bok (nos desno).
import sharp from 'sharp'
const X0=-0.3,X1=8.1,Z0=0.6,Z1=3.0,S=4096/(X1-X0),H=Math.round((Z1-Z0)*S)
const X=x=>((x-X0)*S), Z=z=>((Z1-z)*S)
const P=(pts)=>pts.map(([x,z],i)=>(i?'L':'M')+X(x).toFixed(1)+' '+Z(z).toFixed(1)).join(' ')+'Z'
const RED='#c8202b',INK='#15171a',WHITE='#f3efe4'
const rr=(pts,r)=>`<path d="${P(pts)}" stroke-linejoin="round" stroke-width="${r*S*2}"/>`
const windows=[
 [[2.02,1.72],[2.60,1.72],[2.60,2.06],[2.14,2.08]],
 [[2.78,1.72],[3.24,1.72],[3.24,2.03],[2.78,2.06]],
 [[3.42,1.73],[3.88,1.74],[3.88,1.95],[3.42,2.01]],
 [[4.05,1.76],[4.27,1.76],[4.33,1.88],[4.05,1.92]],
]
const wind=[[1.20,1.79],[1.88,1.72],[2.02,2.10],[1.99,2.6],[1.20,2.6]]
const paint=(mir)=>{
 const t=(x,z,size,s,extra='')=>{const px=X(x),pz=Z(z);return mir?`<g transform="translate(${px} ${pz}) scale(-1 1)"><text font-size="${size*S}" text-anchor="end" ${extra}>${s}</text></g>`:`<text x="${px}" y="${pz}" font-size="${size*S}" ${extra}>${s}</text>`}
 const flag=(x,z,w)=>{const h=w*.55;let o=`<g transform="translate(${X(x)} ${Z(z)})">`;for(let i=0;i<13;i++)o+=`<rect y="${i*h*S/13}" width="${w*S}" height="${h*S/13+.3}" fill="${i%2?'#fff':'#b32134'}"/>`;return o+`<rect x="${mir?w*S*.58:0}" width="${w*S*.42}" height="${h*S*7/13}" fill="#2b3566"/></g>`}
 const line=(pts,w=1.6,o=.32)=>`<path d="${P(pts).slice(0,-1)}" fill="none" stroke="#3a3a3a" stroke-opacity="${o}" stroke-width="${w}"/>`
 let rivets='';for(let x=4.6;x<7.1;x+=.42)for(let z=.95;z<1.95;z+=.045)rivets+=`<circle cx="${X(x)}" cy="${Z(z)}" r="1.5" fill="#444" fill-opacity=".22"/>`
 return `<rect width="4096" height="${H}" fill="${WHITE}"/>
 <path d="${P([[1.14,1.34],[4.0,1.34],[4.16,1.475],[6.95,1.50],[6.95,1.535],[4.0,1.535],[1.14,1.51]])}" fill="${RED}"/>
 <path d="${P([[1.14,1.548],[6.9,1.556],[6.9,1.564],[1.14,1.558]])}" fill="${RED}"/>
 <rect x="${X(1.17)}" y="${Z(1.49)}" width="${.27*S}" height="${.11*S}" fill="${INK}"/>
 <path d="${P([[5.1,1.865],[6.35,1.80],[6.62,1.80],[6.86,1.85],[7.02,1.94],[7.16,2.07],[7.62,2.07],[7.60,1.80],[7.175,1.80],[7.0,1.765],[6.6,1.745],[6.3,1.75]])}" fill="${RED}"/>
 <path d="${P([[7.175,2.10],[7.9,2.10],[7.9,2.15],[7.19,2.15]])}" fill="${RED}"/><path d="${P([[7.20,2.19],[7.9,2.19],[7.9,2.235],[7.205,2.235]])}" fill="${RED}"/>
 <path d="${P([[7.225,2.275],[7.9,2.275],[7.9,2.82],[7.835,2.82]])}" fill="${RED}"/>
 <circle cx="${X(7.34)}" cy="${Z(1.935)}" r="${.062*S}" fill="#e9ddc0"/>
 ${flag(7.03,2.56,.2)}${flag(1.5,1.24,.16)}
 ${rivets}
 ${line([[1.14,.6],[1.14,1.9]],2.4,.5)}${line([[1.93,.95],[1.93,1.66],[2.05,2.16],[2.68,2.16],[2.70,.95],[1.93,.95]])}${line([[3.33,1.0],[3.33,1.66],[3.33,2.12],[3.97,2.05],[3.97,1.0],[3.33,1.0]],1.4,.25)}
 ${line([[4.6,.7],[4.6,2.1]],1.2,.22)}${line([[5.45,.8],[5.45,1.9]],1.2,.22)}${line([[6.3,1],[6.3,1.75]],1.2,.22)}${line([[0,1.28],[1.14,1.28]],2,.4)}
 <rect x="${X(2.4)}" y="${Z(1.62)}" width="${.13*S}" height="${.03*S}" rx="5" fill="#8b8b88"/>
 ${t(4.22,1.075,.475,'N670ML',`font-family="Arial, Helvetica" font-weight="bold" fill="${INK}" textLength="${1.62*S}" lengthAdjust="spacingAndGlyphs"`)}`}
const glass=()=>`<rect width="4096" height="${H}" fill="#000"/><g fill="#fff" stroke="#fff">${windows.map(w=>rr(w,.035)).join('')}${rr(wind,.02)}</g>`
const sheet=f=>`<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="${2*H}"><g>${f(false)}</g><g transform="translate(4096 ${H}) scale(-1 1)">${f(true)}</g></svg>`
export {sheet,paint,glass,X,Z,P,S,H,rr,windows,wind}
if(process.argv[1].endsWith('livery.mjs')){
await sharp(Buffer.from(sheet(paint))).png().toFile('3d/out/livery.png')
await sharp(Buffer.from(sheet(paint))).webp({quality:88}).toFile('public/models/livery.webp')
await sharp(Buffer.from(sheet(glass))).resize(2048).png({palette:true,colours:16}).toFile('public/models/glass.png')
console.log(H)

}
