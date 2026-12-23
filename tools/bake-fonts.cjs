// Gera src/gfx/fontdata.ts: glifos 1-bit assados de fontes OFL na grade nativa
const {chromium}=require('playwright');const fs=require('fs');
const F=[['tiny','tiny5',8,10,8],['big','jersey-10',1400/75,22,16]];
const CH=[...Array(95)].map((_,i)=>String.fromCharCode(32+i)).join('')+'áàâãéêíóôõúüçñÁÀÂÃÉÊÍÓÔÕÚÜÇÑ“”‘’–—…•·×°ºª«»¡¿';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:700}});
const css=F.map(([,n])=>`@font-face{font-family:"${n}";src:url(data:font/woff;base64,${fs.readFileSync(`node_modules/@fontsource/${n}/files/${n}-latin-400-normal.woff`).toString('base64')})}`).join('');
await p.setContent(`<style>${css}body{margin:0;background:#123}canvas{image-rendering:pixelated;width:1280px}</style><canvas width=426 height=230 id=c></canvas>`);
const out=await p.evaluate(async([F,CH])=>{const res={};const t=document.createElement('canvas');t.width=40;t.height=40;const g=t.getContext('2d',{willReadFrequently:true});
for(const[k,n,s,h,base]of F){await document.fonts.load(s+'px "'+n+'"','aã');const gl={};
for(const ch of CH){g.clearRect(0,0,40,40);g.font=s+'px "'+n+'"';g.fillStyle='#fff';g.textBaseline='alphabetic';g.fillText(ch,4,base+4);
const d=g.getImageData(0,0,40,40).data;const px=(x,y)=>d[(y*40+x)*4+3]>120;
let x0=99,x1=-1;for(let y=0;y<h+4;y++)for(let x=0;x<40;x++)if(px(x,y)){x0=Math.min(x0,x);x1=Math.max(x1,x)}
if(x1<0){gl[ch]=[Math.max(2,Math.round(s*.28)),0,''];continue}
const w=x1-x0+1;let bits='';for(let y=0;y<h;y++){let v=0;for(let x=0;x<w;x++)if(px(x0+x,y+4))v|=1<<x;bits+=(y?',':'')+v.toString(36)}
gl[ch]=[Math.max(w,Math.round(g.measureText(ch).width)),x0-4,bits];if(k==='big'&&/[a-z0-9]/i.test(ch))gl[ch][0]=Math.max(gl[ch][0],w+1)}
res[k]={h,base,gl}}
const X=c.getContext('2d');X.fillStyle='#fff';let y=4;const T=['Olá, sapinho! Ação & mutação: ÇÃO ÊXITO 0123456789','O Grande Ancião engoliu a lua do brejo. “Ribbit?” [E] +35%','GOSMA VOLÁTIL · Quem jogou essa gosma? jpqy (x2) 50/50'];
for(const k in res){for(const s of T){let x=4;for(const ch of s){const q=res[k].gl[ch];if(!q){console.log(ch);continue}if(q[2])q[2].split(',').forEach((r,j)=>{const v=parseInt(r,36);for(let i=0;i<20;i++)if(v>>i&1)X.fillRect(x+i+q[1],y+j,1,1)});x+=q[0]}y+=res[k].h+3}y+=4}
return res},[F,CH]);
await p.screenshot({path:'bake.png'});
let ts='// Gerado por tools/bake-fonts.cjs. Fontes OFL: Tiny5 e Jersey 10.\nexport interface FontData { h: number; base: number; gl: Record<string, [number, number, string]> }\nexport const FONTS: Record<string, FontData> = {\n';
for(const k in out){ts+=`  ${k}: { h: ${out[k].h}, base: ${out[k].base}, gl: ${JSON.stringify(Object.fromEntries(Object.entries(out[k].gl).map(([c,g])=>[c,g])))} },\n`}
fs.writeFileSync('fontdata.ts',ts+'};\n');await b.close()})()
