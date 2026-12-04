(()=>{
'use strict';
// ====== Config ======
const GUMROAD_PRODUCT_ID = window.IR_PRODUCT_ID || '';
const STORE_KEY='invitereel.v1';
const PAGE_MODE=document.body.dataset.mode||'wedding';

// ====== Content presets ======
const DEFAULTS={
 mode:PAGE_MODE,
 opener:'॥ श्री गणेशाय नमः ॥',
 together:'Together with their families',
 bride:'Riya',groom:'Arjun',
 brideFam:'Daughter of Mrs & Mr Sharma',groomFam:'Son of Mrs & Mr Mehta',
 events:[
  ['Haldi','Friday, 11 December 2026','10:00 AM','Sharma Residence, Malviya Nagar, Jaipur'],
  ['Sangeet','Friday, 11 December 2026','7:00 PM','The Courtyard, C-Scheme, Jaipur'],
  ['Wedding','Saturday, 12 December 2026','7:30 PM onwards','Rose Garden Lawns, Tonk Road, Jaipur']
 ],
 closing:'Your presence is our blessing',
 rsvp:'RSVP: Sharma family · 98290 00000',
 hashtag:'#RiyaWedsArjun',
 stdDate:'12 . 12 . 2026',stdWhere:'Jaipur, Rajasthan',stdNote:'Formal invitation to follow',
 brand:'Sharma Sweets',year:'2027',greeting:'Happy New Year',
 message:'Thank you for making 2026 so sweet. Wishing you and your family a joyful 2027.',
 offer:'Flat 20% off on gift boxes',offerNote:'Till 7 January · In store and on WhatsApp',
 contact:'98290 00000 · @sharmasweets',
 theme:null,format:'story',music:'bells',songStart:0,pace:1
};
const THEMES={
 royal:{name:'Royal',bg:'#5a0f1e',bg2:'#26040b',glow:'#a3192f',gold:'#e6b85c',ink:'#fcefdc',mute:'#ecc99a',flower:'#c92a44',flower2:'#e6b85c',leaf:'#7d5a1c',petal:'#d8364f',names:'script',deco:['mandala','petals'],dark:true},
 floral:{name:'Pastel floral',bg:'#fbf0ea',bg2:'#f2dcd2',glow:'#ffffff',gold:'#b5845a',ink:'#4b2c28',mute:'#8b675e',flower:'#e9a3a8',flower2:'#f6c7b6',leaf:'#97b394',petal:'#eeb0b2',names:'script',deco:['flowers','petals'],dark:false},
 minimal:{name:'Minimal',bg:'#f6f2ea',bg2:'#ece4d6',glow:'#ffffff',gold:'#8f7b52',ink:'#23201b',mute:'#6f685c',flower:'#d6c6a8',flower2:'#e7dcc6',leaf:'#b4b195',petal:'#d6c6a8',names:'serif',deco:[],dark:false},
 temple:{name:'Temple gold',bg:'#0f3d2d',bg2:'#05221a',glow:'#21704f',gold:'#f2c35b',ink:'#fff5df',mute:'#ead6a4',flower:'#f39a1c',flower2:'#f6c445',leaf:'#3f8b50',petal:'#f7a526',names:'script',deco:['mandala','toran','petals'],dark:true},
 midnight:{name:'Midnight gold',bg:'#0c1834',bg2:'#040916',glow:'#22377a',gold:'#e8c77f',ink:'#f6f0e3',mute:'#bdb6a4',flower:'#e8c77f',flower2:'#f6f0e3',leaf:'#6f7fa8',petal:'#e8c77f',names:'script',deco:['mandala'],dark:true}
};
const THEME_ORDER=['royal','floral','temple','midnight','minimal'];
const FORMATS={story:[1080,1920],square:[1080,1080],portrait:[1080,1350],wide:[1920,1080]};
const FMT_RATIO={story:'9/16',square:'1/1',portrait:'4/5',wide:'16/9'};

// ====== State ======
function clone(o){return JSON.parse(JSON.stringify(o))}
let S=clone(DEFAULTS);
let pro=false,photoImg=null,logoImg=null,songBuf=null,songName='';
try{const saved=JSON.parse(localStorage.getItem(STORE_KEY)||'null');if(saved&&saved.S){S={...S,...saved.S};pro=!!saved.pro&&!!localStorage.getItem(STORE_KEY+'.key')}}catch(e){}
if(PAGE_MODE==='newyear'){if(S.mode!=='newyear'){S.mode='newyear';S.theme='midnight'}}else if(S.mode==='newyear'){S.mode=PAGE_MODE;S.theme='royal'}
if(!S.theme||!THEMES[S.theme])S.theme=S.mode==='newyear'?'midnight':'royal';
if(S.music==='own')S.music='bells';
function save(){try{localStorage.setItem(STORE_KEY,JSON.stringify({S,pro}))}catch(e){}}
function saveImg(k,img){try{if(!img){localStorage.removeItem(STORE_KEY+'.'+k);return}
  const c=document.createElement('canvas');const s=Math.min(1,1000/Math.max(img.width,img.height));c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);localStorage.setItem(STORE_KEY+'.'+k,c.toDataURL(k==='logo'?'image/png':'image/jpeg',.86))}catch(e){}}
function loadImg(k,cb){try{const d=localStorage.getItem(STORE_KEY+'.'+k);if(!d)return;const im=new Image();im.onload=()=>cb(im);im.src=d}catch(e){}}

const $=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d');

// ====== Easing ======
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const eOutExpo=t=>t>=1?1:1-Math.pow(2,-10*t);
const eOutCubic=t=>1-Math.pow(1-t,3);
const eOutQuart=t=>1-Math.pow(1-t,4);
const eInCubic=t=>t*t*t;
const eInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const eOutBack=t=>{const c1=1.5,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2)};
const seg=(t,a,b)=>clamp((t-a)/(b-a));
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// ====== Timeline ======
function timeline(){
  const p=S.pace||1;const sc=[];const m=S.mode;
  if(m==='wedding'){
    sc.push({type:'opener',dur:3.2*p});
    sc.push({type:'names',dur:5.2*p,fam:true});
    if(photoImg)sc.push({type:'photo',dur:4.2*p});
    const ev=S.events.filter(e=>e.some(x=>(x||'').trim()));
    ev.forEach((e,i)=>sc.push({type:'event',dur:4.4*p,ev:e,i,n:ev.length}));
    sc.push({type:'closing',dur:5*p});
  }else if(m==='std'){
    sc.push({type:'stdHook',dur:3.2*p});
    sc.push({type:'names',dur:4.4*p,fam:false});
    if(photoImg)sc.push({type:'photo',dur:4*p});
    sc.push({type:'stdDate',dur:4.6*p});
    sc.push({type:'closing',dur:4.2*p});
  }else{
    sc.push({type:'count',dur:2.7});
    sc.push({type:'ny',dur:4.6*p});
    if((S.message||'').trim())sc.push({type:'msg',dur:4.2*p});
    if((S.offer||'').trim())sc.push({type:'offer',dur:3.8*p});
    sc.push({type:'nyEnd',dur:4.4*p});
  }
  let t=0;for(const s of sc){s.start=t;t+=s.dur}
  // fireworks schedule (new year only)
  const bursts=[];
  if(m==='newyear'){const r=rng(7);const ny=sc.find(s=>s.type==='ny');const end=sc.find(s=>s.type==='nyEnd');
    const times=[2.55,ny.start+.15,ny.start+.75,ny.start+1.5,ny.start+2.3,ny.start+3.2,end.start+.4,end.start+1.4];
    times.forEach((bt,k)=>bursts.push({t:bt,x:.18+r()*.64,y:.12+r()*.34,hue:k%3,n:54+Math.floor(r()*16),seed:k*31+3}));}
  return {scenes:sc,total:t,bursts};
}
let TL;

// ====== Particles / textures ======
const grain=document.createElement('canvas');grain.width=grain.height=256;
(()=>{const g=grain.getContext('2d');const d=g.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0)})();
const DUST=(()=>{const r=rng(11);return Array.from({length:46},()=>({x:r(),y:r(),s:.4+r()*1.4,v:.012+r()*.03,ph:r()*6.28}))})();
const PETALS=(()=>{const r=rng(23);return Array.from({length:16},()=>({x:r(),y:r(),s:.6+r()*.8,v:.035+r()*.05,sw:r()*6.28,rot:r()*6.28,vr:(r()-.5)*1.6}))})();

// ====== Drawing helpers ======
let W=1080,H=1920,U=1,M=110;
function setSize(w,h){cv.width=w;cv.height=h;W=w;H=h;U=Math.min(w,h)/1080*(h/w>1.5?1.1:1);M=Math.round(118*U)}
const FAM={script:'"Great Vibes","Tiro Devanagari Hindi",cursive',serif:'"Cormorant Garamond","Tiro Devanagari Hindi",Georgia,serif',caps:'"Cinzel","Tiro Devanagari Hindi",Georgia,serif'};
function F(fam,size,weight=500,italic=false){return `${italic?'italic ':''}${weight} ${Math.round(size)}px ${FAM[fam]}`}
function fit(text,fam,start,maxW,weight=500,italic=false){let s=start;ctx.font=F(fam,s,weight,italic);while(ctx.measureText(text).width>maxW&&s>10){s*=.95;ctx.font=F(fam,s,weight,italic)}return s}
function wrap(text,maxW){const words=String(text||'').split(/\s+/).filter(Boolean);const lines=[];let cur='';for(const w of words){const t=cur?cur+' '+w:w;if(ctx.measureText(t).width>maxW&&cur){lines.push(cur);cur=w}else cur=t}if(cur)lines.push(cur);return lines}
function hexA(hex,a){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`}
function lum(hex){const n=parseInt(hex.slice(1),16);return (.299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255))/255}
function roundRect(x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,Math.max(0,w),h,r);else ctx.rect(x,y,Math.max(0,w),h)}

// text rising out of a mask
function rise(text,x,y,size,font,color,prog,align='center'){
  if(prog<=0||!text)return;ctx.save();ctx.font=font;ctx.textAlign=align;ctx.textBaseline='alphabetic';
  const asc=size*1.05,desc=size*.42;ctx.beginPath();ctx.rect(-10,y-asc,W+20,asc+desc);ctx.clip();
  ctx.globalAlpha*=clamp(prog*2.5);ctx.fillStyle=color;ctx.fillText(text,x,y+(1-eOutExpo(prog))*asc*.9);ctx.restore();
}
// left-to-right "pen" wipe, used for script names
function wipe(text,x,y,size,font,color,prog,align='center',fill){
  if(prog<=0||!text)return;ctx.save();ctx.font=font;ctx.textAlign=align;ctx.textBaseline='alphabetic';
  const w=ctx.measureText(text).width;const x0=align==='center'?x-w/2:align==='right'?x-w:x;
  const pe=eInOut(clamp(prog));const pad=size*.6;
  ctx.beginPath();ctx.rect(x0-pad,y-size*1.4,(w+pad*2)*pe,size*2.1);ctx.clip();
  ctx.translate(0,(1-eOutCubic(clamp(prog*1.4)))*size*.08);
  ctx.fillStyle=fill||color;ctx.fillText(text,x,y);ctx.restore();
}
// letter-spaced small caps that settle from wide tracking
function track(text,x,y,size,color,prog,spacing=.28){
  if(prog<=0||!text)return;ctx.save();ctx.font=F('caps',size,600);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  const chars=[...String(text).toUpperCase()];const sp=size*(spacing+(1-eOutExpo(prog))*.35);
  const widths=chars.map(c=>ctx.measureText(c).width);let tw=widths.reduce((a,b)=>a+b,0)+sp*(chars.length-1);
  let k=1;if(tw>W-2*M){k=(W-2*M)/tw;}
  ctx.translate(x,y);ctx.scale(k,k);let cx=-tw/2;
  ctx.globalAlpha*=clamp(prog*2);ctx.fillStyle=color;
  chars.forEach((c,i)=>{ctx.fillText(c,cx,0);cx+=widths[i]+sp});ctx.restore();
}
function goldFill(T,y,size){const g=ctx.createLinearGradient(0,y-size,0,y+size*.2);
  if(T.dark){g.addColorStop(0,'#fff1c9');g.addColorStop(.45,T.gold);g.addColorStop(1,hexA(T.gold,1))}else{g.addColorStop(0,T.gold);g.addColorStop(1,T.ink)}return g}
function divider(T,cx,y,w,prog){
  if(prog<=0)return;const p=eOutQuart(prog);ctx.save();ctx.strokeStyle=hexA(T.gold,.9);ctx.lineWidth=Math.max(1,2*U);
  ctx.beginPath();ctx.moveTo(cx-18*U,y);ctx.lineTo(cx-18*U-w/2*p,y);ctx.moveTo(cx+18*U,y);ctx.lineTo(cx+18*U+w/2*p,y);ctx.stroke();
  const d=10*U*eOutBack(seg(prog,.2,1));ctx.fillStyle=T.gold;ctx.beginPath();ctx.moveTo(cx,y-d);ctx.lineTo(cx+d,y);ctx.lineTo(cx,y+d);ctx.lineTo(cx-d,y);ctx.closePath();ctx.fill();
  [-1,1].forEach(s=>{ctx.beginPath();ctx.arc(cx+s*(18*U+w/2*p),y,3*U*p,0,6.29);ctx.fill()});ctx.restore();
}

// ====== Background & ornaments ======
function background(T,t){
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,T.bg);g.addColorStop(1,T.bg2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const gx=W*(.5+Math.sin(t*.25)*.05),gy=H*(.42+Math.cos(t*.2)*.03),R=Math.max(W,H)*.62;
  const rg=ctx.createRadialGradient(gx,gy,0,gx,gy,R);rg.addColorStop(0,hexA(T.glow,T.dark?.55:.8));rg.addColorStop(1,hexA(T.glow,0));ctx.fillStyle=rg;ctx.fillRect(0,0,W,H);
  // vignette
  const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,T.dark?'rgba(0,0,0,.45)':'rgba(120,90,60,.10)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
  // gold dust
  ctx.save();ctx.fillStyle=T.gold;
  for(const d of DUST){const y=((d.y-t*d.v)%1+1)%1*H,x=(d.x+Math.sin(t*.4+d.ph)*.01)*W;const a=(.25+.35*Math.sin(t*1.6+d.ph*3))*(T.dark?1:.55);
    ctx.globalAlpha=clamp(a);ctx.beginPath();ctx.arc(x,y,d.s*2.4*U,0,6.29);ctx.fill()}
  ctx.restore();
}
function grainOverlay(T,t){ctx.save();ctx.globalAlpha=T.dark?.06:.05;ctx.globalCompositeOperation=T.dark?'overlay':'multiply';
  const ox=Math.floor(t*24)%7*37,oy=Math.floor(t*24)%5*53;for(let x=-ox;x<W;x+=256)for(let y=-oy;y<H;y+=256)ctx.drawImage(grain,x,y);ctx.restore()}

function border(T,t){
  const m=42*U,p=eOutQuart(seg(t,.05,1.8));if(p<=0)return;
  ctx.save();ctx.strokeStyle=hexA(T.gold,T.dark?.85:.75);
  [[m,1.6*U],[m+12*U,.9*U]].forEach(([o,lw])=>{const w=W-2*o,h=H-2*o,per=2*(w+h);ctx.lineWidth=Math.max(1,lw);ctx.setLineDash([per*p,per]);ctx.lineDashOffset=0;
    ctx.beginPath();ctx.moveTo(W/2,o);ctx.lineTo(W-o,o);ctx.lineTo(W-o,H-o);ctx.lineTo(o,H-o);ctx.lineTo(o,o);ctx.closePath();ctx.stroke()});
  ctx.setLineDash([]);
  // corner ornaments
  const c=eOutBack(seg(t,.7,1.6));if(c>0){ctx.fillStyle=T.gold;ctx.lineWidth=Math.max(1,1.6*U);
    [[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]].forEach(([x,y,sx,sy])=>{ctx.save();ctx.translate(x,y);ctx.scale(sx*c,sy*c);
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(16*U,0);ctx.lineTo(0,16*U);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.arc(34*U,34*U,22*U,Math.PI,Math.PI*1.5);ctx.stroke();ctx.beginPath();ctx.arc(34*U,34*U,4*U,0,6.29);ctx.fill();ctx.restore()})}
  ctx.restore();
}
function mandala(T,cx,cy,R,t,alpha){
  if(alpha<=0)return;ctx.save();ctx.translate(cx,cy);ctx.strokeStyle=T.gold;ctx.fillStyle=T.gold;ctx.lineWidth=Math.max(1,1.4*U);
  const rings=[[.32,10,.9],[.55,16,-.6],[.8,24,.4],[1,36,-.25]];
  rings.forEach(([rr,n,dir],k)=>{const r=R*rr;ctx.save();ctx.rotate(t*.06*dir);ctx.globalAlpha=alpha*(k===3?.5:.8);
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2;ctx.save();ctx.rotate(a);
      ctx.beginPath();ctx.moveTo(0,-r*.72);ctx.quadraticCurveTo(r*.13*(1+k*.1)*(6/n*3),-r*.86,0,-r);ctx.quadraticCurveTo(-r*.13*(1+k*.1)*(6/n*3),-r*.86,0,-r*.72);ctx.stroke();
      ctx.beginPath();ctx.arc(0,-r*1.04,2.2*U,0,6.29);ctx.fill();ctx.restore()}
    ctx.beginPath();ctx.arc(0,0,r*.7,0,6.29);ctx.globalAlpha*=.5;ctx.stroke();ctx.restore()});
  ctx.restore();
}
function flower(T,x,y,r,rot,col,center){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.fillStyle=col;
  for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.ellipse(0,-r*.55,r*.32,r*.55,0,0,6.29);ctx.fill()}
  ctx.fillStyle=center;ctx.beginPath();ctx.arc(0,0,r*.2,0,6.29);ctx.fill();ctx.restore()}
function leaf(T,x,y,r,rot){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.fillStyle=T.leaf;ctx.beginPath();ctx.ellipse(0,-r*.5,r*.22,r*.5,0,0,6.29);ctx.fill();ctx.restore()}
function cornerFlowers(T,t){
  const sets=[[0,0,1],[W,H,-1]];
  sets.forEach(([ox,oy,s],k)=>{const items=[[.0,.0,1.0],[.17,.03,.7],[.04,.17,.75],[.27,.1,.45],[.1,.29,.5]];
    items.forEach(([dx,dy,sz],i)=>{const p=eOutBack(seg(t,.2+i*.12+k*.2,1.1+i*.12+k*.2));if(p<=0)return;
      const x=ox+s*dx*Math.min(W,H)*1.1+s*30*U,y=oy+s*dy*Math.min(W,H)*1.1+s*30*U,r=sz*130*U*p;const sw=Math.sin(t*.8+i)*.06;
      leaf(T,x,y,r*1.5,s>0?2.3+sw:-.8+sw);leaf(T,x,y,r*1.4,s>0?3.6+sw:.5+sw);
      flower(T,x,y,r,t*.05*(i%2?1:-1)+i,i%2?T.flower2:T.flower,T.gold)})});
}
function toran(T,t){
  const n=Math.max(7,Math.round(W/150)),gap=W/n,p=seg(t,.1,1.4);if(p<=0)return;
  for(let i=0;i<n;i++){const x=gap*(i+.5),len=Math.min((i%2?260:340)*U,H*(i%2?.13:.17))*eOutCubic(clamp(p*1.2-i*.02)),sw=Math.sin(t*1.1+i)*4*U;
    for(let y=0;y<len;y+=22*U){const c=(Math.floor(y/(22*U))%4===3)?T.leaf:(i%2?T.flower:T.flower2);ctx.fillStyle=c;ctx.beginPath();ctx.arc(x+sw*(y/len),y+14*U,11*U,0,6.29);ctx.fill()}}
  // swag line
  ctx.save();ctx.strokeStyle=T.flower;ctx.lineWidth=14*U;ctx.globalAlpha=p;ctx.beginPath();for(let i=0;i<=n;i++){const x=gap*i;const y=10*U;if(i===0)ctx.moveTo(x,y);else ctx.quadraticCurveTo(x-gap/2,y+50*U,x,y)}ctx.stroke();ctx.restore();
}
function petals(T,t){ctx.save();
  for(const p of PETALS){const y=((p.y+t*p.v)%1)*(H+80*U)-40*U,x=(p.x+Math.sin(t*.7+p.sw)*.03)*W;
    ctx.save();ctx.translate(x,y);ctx.rotate(p.rot+t*p.vr);ctx.globalAlpha=.75;ctx.fillStyle=T.petal;ctx.beginPath();ctx.ellipse(0,0,9*U*p.s,15*U*p.s,0,0,6.29);ctx.fill();ctx.restore()}
  ctx.restore()}
function fireworks(T,t){
  if(!TL.bursts.length)return;const cols=[T.gold,'#ffffff',T.flower2];ctx.save();ctx.lineCap='round';
  for(const b of TL.bursts){const lt=t-b.t;if(lt<0||lt>1.9)continue;const r=rng(b.seed);const ox=b.x*W,oy=b.y*H;
    for(let i=0;i<b.n;i++){const a=i/b.n*6.283+r()*.12,sp=(380+r()*240)*U;const life=1.3+r()*.5;if(lt>life){r();continue}
      const pos=tt=>{const d=sp*(tt-tt*tt*.32);return [ox+Math.cos(a)*d,oy+Math.sin(a)*d+120*U*tt*tt]};
      const [x1,y1]=pos(lt),[x0,y0]=pos(Math.max(0,lt-.07));const al=Math.pow(1-lt/life,1.4);
      ctx.strokeStyle=cols[(b.hue+i)%3];ctx.globalAlpha=al;ctx.lineWidth=3.2*U;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke()}
    if(lt<.25){ctx.globalAlpha=(1-lt/.25)*.8;const g=ctx.createRadialGradient(ox,oy,0,ox,oy,90*U);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(ox-90*U,oy-90*U,180*U,180*U)}}
  ctx.restore();
}
function archPath(cx,top,w,h){ctx.beginPath();ctx.moveTo(cx-w/2,top+h);ctx.lineTo(cx-w/2,top+w/2);ctx.arc(cx,top+w/2,w/2,Math.PI,0);ctx.lineTo(cx+w/2,top+h);ctx.closePath()}
function cover(img,x,y,w,h,z){const s=Math.max(w/img.width,h/img.height)*z;const iw=img.width*s,ih=img.height*s;ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih)}

// ====== Scenes ======
function fitBlock(T,blockH){const top=T.deco.includes('toran')?Math.min(340*U,H*.17)+40*U:M+50*U,bot=H-M-50*U;const k=Math.min(1,(bot-top)/blockH);const cy=(top+bot)/2;ctx.translate(W/2,cy);ctx.scale(k,k);ctx.translate(-W/2,-H/2)}
function exitK(lt,dur){return eInCubic(seg(lt,dur-.45,dur))}
function sceneWrap(lt,dur,fn){const ex=exitK(lt,dur);ctx.save();ctx.globalAlpha=1-ex;ctx.translate(W/2,H/2);const s=1+ex*.03;ctx.scale(s,s);ctx.translate(-W/2,-H/2+(-ex*30*U));fn();ctx.restore()}
function namesFont(T,size){return T.names==='script'?F('script',size,400):F('serif',size,500,true)}
function namesStart(T){return T.names==='script'?190:150}

function drawOpener(T,lt,dur){sceneWrap(lt,dur,()=>{
  const cy=H*.5;const s1=fit(S.opener,'serif',64*U,W-2*M,600);fitBlock(T,s1*6);
  if(T.deco.includes('mandala'))mandala(T,W/2,cy,Math.min(W,H)*.36*eOutCubic(seg(lt,0,1.6)),lt,.5*seg(lt,0,.8));
  if(T.deco.includes('flowers')||!T.deco.includes('mandala')){divider(T,W/2,cy-s1*1.4,260*U,seg(lt,.05,.9))}
  rise(S.opener,W/2,cy,s1,F('serif',s1,600),T.gold,seg(lt,.1,.8));
  const s2=fit(S.together,'serif',56*U,W-2*M,500,true);
  rise(S.together,W/2,cy+s2*1.8,s2,F('serif',s2,500,true),T.ink,seg(lt,.55,1.3));
  divider(T,W/2,cy+s2*3,220*U,seg(lt,.9,1.7));
})}
function drawNames(T,lt,dur,sc){sceneWrap(lt,dur,()=>{
  const ns=Math.min(fit(S.bride,T.names==='script'?'script':'serif',namesStart(T)*U,W-2*M,T.names==='script'?400:500,T.names!=='script'),fit(S.groom,T.names==='script'?'script':'serif',namesStart(T)*U,W-2*M,T.names==='script'?400:500,T.names!=='script'));
  const fs=sc.fam?fit(S.brideFam.length>S.groomFam.length?S.brideFam:S.groomFam,'serif',40*U,W-2*M,500,true):0;
  const amp=ns*.55;const gap=ns*.35;
  const blockH=ns+ (sc.fam&&S.brideFam?ns*.42+fs:0)+gap+amp+gap+ns+(sc.fam&&S.groomFam?ns*.42+fs:0);
  fitBlock(T,blockH+ns*1.4);let y=H*.5-blockH/2+ns*.8;
  if(T.deco.includes('mandala'))mandala(T,W/2,H*.5,Math.min(W,H)*.42,lt+3,.22*seg(lt,0,1));
  const lbl=S.mode==='std'?'Save the date for the wedding of':'invite you to the wedding of';
  track(lbl,W/2,y-ns*1.15,26*U,T.mute,seg(lt,0,.7));
  wipe(S.bride,W/2,y,ns,namesFont(T,ns),T.ink,seg(lt,.15,1.3),'center',goldFill(T,y,ns));
  if(sc.fam&&S.brideFam){rise(S.brideFam,W/2,y+ns*.42+fs,fs,F('serif',fs,500,true),T.mute,seg(lt,.9,1.5));y+=ns*.42+fs}
  y+=gap+amp;
  ctx.save();const ap=eOutBack(seg(lt,1.0,1.6));ctx.globalAlpha*=clamp(ap);ctx.font=F('serif',amp*1.3,400,true);ctx.fillStyle=T.gold;ctx.textAlign='center';
  ctx.translate(W/2,y-amp*.3);ctx.scale(ap,ap);ctx.fillText('&',0,amp*.3);ctx.restore();
  y+=gap+ns;
  wipe(S.groom,W/2,y,ns,namesFont(T,ns),T.ink,seg(lt,1.3,2.4),'center',goldFill(T,y,ns));
  if(sc.fam&&S.groomFam){rise(S.groomFam,W/2,y+ns*.42+fs,fs,F('serif',fs,500,true),T.mute,seg(lt,2.0,2.6))}
})}
function drawPhoto(T,lt,dur){sceneWrap(lt,dur,()=>{
  const wide=W>H;let aw,ah,top,capY,cx=W/2;
  if(wide){ah=H*.72;aw=ah*.72;top=(H-ah)/2;cx=W*.36}else{ah=Math.min(H*.52,H-2*M-300*U);aw=Math.min(ah*.74,W-2*M-40*U);top=H*.5-ah*.62}
  const p=eOutExpo(seg(lt,0,1.1));
  ctx.save();archPath(cx,top+(1-p)*60*U,aw,ah);ctx.clip();ctx.globalAlpha*=clamp(p*1.5);if(photoImg)cover(photoImg,cx-aw/2,top,aw,ah,1.12-.1*eOutCubic(seg(lt,0,dur)));ctx.restore();
  // outlines drawn on
  ctx.save();ctx.strokeStyle=T.gold;const off=16*U;archPath(cx,top-off,aw+off*2,ah+off*2);const per=(aw+ah)*3;ctx.setLineDash([per*eOutQuart(seg(lt,.3,1.6)),per]);ctx.lineWidth=2.2*U;ctx.stroke();
  archPath(cx,top,aw,ah);ctx.setLineDash([]);ctx.lineWidth=1.2*U;ctx.globalAlpha*=p;ctx.stroke();ctx.restore();
  const names=S.bride+'  &  '+S.groom;
  if(wide){const tx=W*.7;const ns=fit(names,T.names==='script'?'script':'serif',140*U,W*.5-M,400,T.names!=='script');
    wipe(names,tx,H*.5,ns,namesFont(T,ns),T.ink,seg(lt,.6,1.7),'center',goldFill(T,H*.5,ns));
    if(S.hashtag)track(S.hashtag,tx,H*.5+ns*.9,28*U,T.mute,seg(lt,1.2,1.9),.12)}
  else{capY=top+ah+off+Math.min(150*U,(H-M-(top+ah))*.55);const ns=fit(names,T.names==='script'?'script':'serif',130*U,W-2*M,400,T.names!=='script');
    wipe(names,W/2,capY,ns,namesFont(T,ns),T.ink,seg(lt,.6,1.7),'center',goldFill(T,capY,ns))}
})}
function drawEvent(T,lt,dur,sc){sceneWrap(lt,dur,()=>{
  const [name,date,time,venue]=sc.ev;const wide=W>H;
  const ns=fit(name||'',T.names==='script'?'script':'caps',(T.names==='script'?170:110)*U,W-2*M,T.names==='script'?400:600);
  const ds=fit((date||'').toUpperCase(),'caps',(wide?46:50)*U,W-2*M,600);
  const ts=44*U;const vs=fit(venue||'','serif',48*U,(W-2*M)*1.9,500,true);ctx.font=F('serif',vs,500,true);const vl=wrap(venue,W-2*M).slice(0,3);
  const blockH=ns+70*U+ds*1.9+(time?ts*1.5:0)+vl.length*vs*1.25;
  fitBlock(T,blockH+ns*1.2);let y=H*.5-blockH/2+ns*.75;
  if(T.deco.includes('mandala'))mandala(T,W/2,H*.5,Math.min(W,H)*.44,lt+sc.i*2,.16*seg(lt,0,1));
  track(`${sc.i+1} of ${sc.n}`,W/2,y-ns*1.05,24*U,T.mute,seg(lt,0,.6));
  const f=T.names==='script'?F('script',ns,400):F('caps',ns,600);
  wipe(name,W/2,y,ns,f,T.ink,seg(lt,.08,1.0),'center',goldFill(T,y,ns));
  y+=70*U*.55;divider(T,W/2,y,300*U,seg(lt,.5,1.2));y+=70*U*.45+ds*1.4;
  track(date,W/2,y,ds,T.ink,seg(lt,.7,1.4),.08);
  if(time){y+=ts*1.5;rise(time,W/2,y,ts,F('serif',ts,600),T.gold,seg(lt,.9,1.6))}
  vl.forEach((ln,k)=>{y+=vs*1.25;rise(ln,W/2,y,vs,F('serif',vs,500,true),T.mute,seg(lt,1.05+k*.1,1.8+k*.1))});
  // map pin mark next to venue
  if(vl.length){const pp=eOutBack(seg(lt,1.3,1.9));if(pp>0){ctx.save();const py=y+vs*1.3;ctx.translate(W/2,py);ctx.scale(pp,pp);ctx.fillStyle=T.gold;ctx.beginPath();ctx.arc(0,-14*U,10*U,Math.PI,0);ctx.lineTo(0,6*U);ctx.closePath();ctx.fill();ctx.fillStyle=T.bg;ctx.beginPath();ctx.arc(0,-14*U,4*U,0,6.29);ctx.fill();ctx.restore()}}
})}
function drawClosing(T,lt,dur){
  const fade=1-eInCubic(seg(lt,dur-.6,dur));ctx.save();ctx.globalAlpha=fade;
  const line=S.mode==='std'?S.stdNote:S.closing;const wide=W>H;
  const cs=fit(line,T.names==='script'?'script':'serif',(T.names==='script'?120:96)*U,(W-2*M)*1.6,400,T.names!=='script');
  ctx.font=namesFont(T,cs);const lines=wrap(line,W-2*M).slice(0,3);
  const rs=fit(S.rsvp||'','serif',42*U,W-2*M,600);
  const blockH=lines.length*cs*1.1+90*U+(S.rsvp&&S.mode==='wedding'?rs*1.8:0)+(S.hashtag?110*U:0);
  fitBlock(T,blockH*1.1);let y=H*.5-blockH/2+cs*.8;
  if(T.deco.includes('mandala'))mandala(T,W/2,H*.5,Math.min(W,H)*.4,lt+6,.2*seg(lt,0,1));
  lines.forEach((ln,k)=>wipe(ln,W/2,y+k*cs*1.1,cs,namesFont(T,cs),T.ink,seg(lt,.1+k*.35,1.1+k*.35),'center',goldFill(T,y+k*cs*1.1,cs)));
  y+=(lines.length-1)*cs*1.1+60*U;divider(T,W/2,y,260*U,seg(lt,.8,1.5));
  if(S.mode==='wedding'&&S.rsvp){y+=rs*1.8;rise(S.rsvp,W/2,y,rs,F('serif',rs,600),T.ink,seg(lt,1.0,1.7))}
  if(S.mode==='std'&&S.stdWhere){y+=rs*1.8;rise(S.stdWhere,W/2,y,rs,F('serif',rs,600,true),T.ink,seg(lt,1.0,1.7))}
  if(S.hashtag){const hp=eOutBack(seg(lt,1.4,2.0));if(hp>0){y+=95*U;const hs=36*U;ctx.font=F('caps',hs,600);const hw=ctx.measureText(S.hashtag).width+70*U,hh=hs*2;
    ctx.save();ctx.globalAlpha*=clamp(hp);ctx.translate(W/2,y);ctx.scale(.85+.15*hp,.85+.15*hp);ctx.fillStyle=T.gold;roundRect(-hw/2,-hh/2,hw,hh,hh/2);ctx.fill();
    ctx.fillStyle=lum(T.gold)>.55?'#1b1308':'#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(S.hashtag,0,2*U);ctx.restore()}}
  ctx.restore();
}
function drawStdHook(T,lt,dur){sceneWrap(lt,dur,()=>{
  const ss=fit('Save the Date',T.names==='script'?'script':'serif',(T.names==='script'?210:170)*U,W-2*M,400,T.names!=='script');
  if(T.deco.includes('mandala'))mandala(T,W/2,H*.5,Math.min(W,H)*.38*eOutCubic(seg(lt,0,1.4)),lt,.45*seg(lt,0,.8));
  wipe('Save the Date',W/2,H*.5+ss*.25,ss,namesFont(T,ss),T.ink,seg(lt,.05,1.2),'center',goldFill(T,H*.5,ss));
  divider(T,W/2,H*.5+ss*.85,300*U,seg(lt,.9,1.6));
  track(S.bride+' & '+S.groom,W/2,H*.5-ss*.75,32*U,T.mute,seg(lt,.6,1.3),.22);
})}
function drawStdDate(T,lt,dur){sceneWrap(lt,dur,()=>{
  const d=S.stdDate||'';const ds=fit(d,'caps',190*U,W-2*M,600);
  const cy=H*.5;
  track('Mark your calendar',W/2,cy-ds*1.25,28*U,T.mute,seg(lt,0,.6));
  ctx.font=F('caps',ds,600);const chars=[...d];let x=W/2-ctx.measureText(d).width/2;
  chars.forEach((ch,i)=>{const p=seg(lt,.2+i*.05,.9+i*.05);const cw=ctx.measureText(ch).width;
    ctx.save();ctx.beginPath();ctx.rect(x-4,cy-ds,cw+8,ds*1.2);ctx.clip();ctx.fillStyle=goldFill(T,cy,ds);ctx.textAlign='left';ctx.fillText(ch,x,cy+(1-eOutExpo(p))*ds);ctx.restore();x+=cw});
  divider(T,W/2,cy+ds*.32,300*U,seg(lt,.8,1.5));
  const ws=fit(S.stdWhere||'','serif',64*U,W-2*M,500,true);
  rise(S.stdWhere,W/2,cy+ds*.32+ws*1.5,ws,F('serif',ws,500,true),T.ink,seg(lt,1.0,1.7));
})}
// New Year
function drawCount(T,lt,dur){
  const nums=['3','2','1'];const i=Math.min(2,Math.floor(lt/.78));const l=lt-i*.78;if(lt>2.34){return}
  const p=eOutExpo(seg(l,0,.5)),out=seg(l,.6,.78);const s=(1.5-.5*p)*(1+out*.2);
  const size=Math.min(W,H)*.5;ctx.save();ctx.globalAlpha=clamp(p*2)*(1-out);ctx.translate(W/2,H*.5);ctx.scale(s,s);
  ctx.font=F('caps',size,700);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=goldFill(T,size*.3,size);ctx.fillText(nums[i],0,size*.04);ctx.restore();
  // ring per tick
  ctx.save();ctx.strokeStyle=T.gold;ctx.lineWidth=3*U;ctx.globalAlpha=(1-seg(l,0,.7))*.7;ctx.beginPath();ctx.arc(W/2,H*.5,size*.55+seg(l,0,.7)*size*.4,0,6.29);ctx.stroke();ctx.restore();
  if(S.brand)track(S.brand,W/2,H*.5-size*.62,30*U,T.mute,seg(lt,0,.5));
}
function drawNY(T,lt,dur){sceneWrap(lt,dur,()=>{
  const fl=1-seg(lt,0,.35);if(fl>0){ctx.save();ctx.globalAlpha=fl*.55;ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.restore()}
  const wide=W>H;const yr=String(S.year||'');const ys=fit(yr,'caps',(wide?330:400)*U,W-2*M,700);
  const gs=fit(S.greeting||'',T.names==='script'?'script':'serif',(T.names==='script'?150:120)*U,W-2*M,400,T.names!=='script');
  fitBlock(T,(ys+gs)*1.9+(logoImg?150*U:60*U));const cy=H*.5+ (ys-gs)*.25;
  if(logoImg){const lp=eOutBack(seg(lt,.1,.8));const lh=110*U*lp;const lw=lh*logoImg.width/logoImg.height;ctx.save();ctx.globalAlpha*=clamp(lp);ctx.drawImage(logoImg,W/2-lw/2,cy-gs*1.25-ys*.1-lh-40*U,lw,lh);ctx.restore()}
  else if(S.brand)track(S.brand,W/2,cy-gs*1.35-ys*.05,32*U,T.mute,seg(lt,.1,.8));
  wipe(S.greeting,W/2,cy-gs*.35,gs,namesFont(T,gs),T.ink,seg(lt,.15,1.2),'center');
  ctx.font=F('caps',ys,700);let x=W/2-ctx.measureText(yr).width/2;const by=cy+ys*.82;
  [...yr].forEach((ch,i)=>{const p=seg(lt,.5+i*.09,1.3+i*.09);const cw=ctx.measureText(ch).width;
    ctx.save();ctx.beginPath();ctx.rect(x-6,by-ys*.95,cw+12,ys*1.15);ctx.clip();ctx.fillStyle=goldFill(T,by,ys);ctx.textAlign='left';ctx.fillText(ch,x,by+(1-eOutExpo(p))*ys);ctx.restore();x+=cw});
  divider(T,W/2,by+60*U,320*U,seg(lt,1.4,2.1));
})}
function drawMsg(T,lt,dur){sceneWrap(lt,dur,()=>{
  let ms=82*U;ctx.font=F('serif',ms,500,true);let lines=wrap(S.message,W-2*M);while(lines.length>5&&ms>30*U){ms*=.92;ctx.font=F('serif',ms,500,true);lines=wrap(S.message,W-2*M)}
  const top=H*.5-(lines.length*ms*1.18)/2+ms*.6;
  track('From all of us at '+(S.brand||''),W/2,top-ms*1.3,26*U,T.gold,seg(lt,0,.6),.18);
  lines.forEach((ln,k)=>rise(ln,W/2,top+k*ms*1.18,ms,F('serif',ms,500,true),T.ink,seg(lt,.15+k*.14,.95+k*.14)));
})}
function drawOffer(T,lt,dur){sceneWrap(lt,dur,()=>{
  let os=120*U;ctx.font=F('serif',os,700);let lines=wrap(S.offer,W-2*M-80*U);while(lines.length>3&&os>30*U){os*=.92;ctx.font=F('serif',os,700);lines=wrap(S.offer,W-2*M-80*U)}
  const ns=fit(S.offerNote||'','serif',42*U,W-2*M-80*U,500,true);
  const h=lines.length*os*1.08+(S.offerNote?ns*2.2:0)+200*U;const w=W-2*M+20*U;fitBlock(T,h*1.05);const top=H*.5-h/2;
  const p=eOutQuart(seg(lt,0,1.2));ctx.save();ctx.strokeStyle=T.gold;ctx.lineWidth=2.4*U;const per=2*(w+h);ctx.setLineDash([per*p,per]);roundRect(W/2-w/2,top,w,h,28*U);ctx.stroke();ctx.restore();
  ctx.save();ctx.globalAlpha*=.12*p;ctx.fillStyle=T.gold;roundRect(W/2-w/2,top,w,h,28*U);ctx.fill();ctx.restore();
  track('New Year offer',W/2,top+90*U,28*U,T.gold,seg(lt,.15,.7),.22);
  lines.forEach((ln,k)=>rise(ln,W/2,top+110*U+os*(1+k*1.08),os,F('serif',os,700),T.ink,seg(lt,.3+k*.12,1.0+k*.12)));
  if(S.offerNote)rise(S.offerNote,W/2,top+110*U+os*lines.length*1.08+ns*1.6,ns,F('serif',ns,500,true),T.mute,seg(lt,.9,1.5));
})}
function drawNYEnd(T,lt,dur){
  const fade=1-eInCubic(seg(lt,dur-.6,dur));ctx.save();ctx.globalAlpha=fade;
  const bs=fit(S.brand||'','caps',96*U,W-2*M,700);const wl='Wishing you a wonderful '+(S.year||'');const ws=fit(wl,'serif',62*U,W-2*M,500,true);
  let y=H*.46;
  if(logoImg){const lp=eOutBack(seg(lt,.05,.7));const lh=150*U*lp;const lw=lh*logoImg.width/logoImg.height;ctx.save();ctx.globalAlpha*=clamp(lp);ctx.drawImage(logoImg,W/2-lw/2,y-bs-lh-50*U,lw,lh);ctx.restore()}
  rise(S.brand,W/2,y,bs,F('caps',bs,700),T.ink,seg(lt,.1,.8));
  rise(wl,W/2,y+ws*1.6,ws,F('serif',ws,500,true),T.gold,seg(lt,.4,1.1));
  if(S.contact){const hp=eOutBack(seg(lt,.9,1.5));if(hp>0){const hs=36*U;ctx.font=F('serif',hs,700);const hw=Math.min(W-2*M,ctx.measureText(S.contact).width+70*U),hh=hs*2.1;
    ctx.save();ctx.globalAlpha*=clamp(hp);ctx.translate(W/2,y+ws*1.6+120*U);ctx.scale(.85+.15*hp,.85+.15*hp);ctx.fillStyle=T.gold;roundRect(-hw/2,-hh/2,hw,hh,hh/2);ctx.fill();
    ctx.fillStyle=lum(T.gold)>.55?'#1b1308':'#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(S.contact,0,2*U,hw-40*U);ctx.restore()}}
  ctx.restore();
}
function topLabel(T,t,sc){
  if(T.deco.includes('toran')&&H/W<1.5)return;
  if(sc.type==='opener'||sc.type==='ny'||sc.type==='count'||sc.type==='stdHook'||sc.type==='closing'||sc.type==='nyEnd')return;
  const txt=S.mode==='newyear'?(S.brand||''):(S.bride+' & '+S.groom);
  ctx.save();ctx.globalAlpha=.75*clamp(seg(t-sc.start,0,.6));track(txt,W/2,M*.62+30*U+(T.deco.includes('toran')?300*U:0),24*U,T.mute,1,.3);ctx.restore();
}
function watermark(T){
  const s=24*U;ctx.save();ctx.font=`600 ${Math.round(s)}px "Inter Tight",system-ui,sans-serif`;const txt='Made free with Invite Reel · Northcut';const w=ctx.measureText(txt).width+40*U,h=s*2;
  const x=(W-w)/2,y=H-42*U-h-24*U;ctx.globalAlpha=.9;ctx.fillStyle='rgba(0,0,0,.5)';roundRect(x,y,w,h,h/2);ctx.fill();
  ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(txt,W/2,y+h/2+U);ctx.restore();
}
function render(t,opts={}){
  const T=THEMES[S.theme]||THEMES.royal;
  background(T,t);
  if(T.deco.includes('toran'))toran(T,t);
  if(T.deco.includes('flowers'))cornerFlowers(T,t);
  if(S.mode==='newyear')fireworks(T,t);
  let si=TL.scenes.findIndex(s=>t>=s.start&&t<s.start+s.dur);if(si<0)si=TL.scenes.length-1;
  const sc=TL.scenes[si];const lt=t-sc.start;
  if(T.deco.includes('petals')&&S.mode!=='newyear')petals(T,t);
  ({opener:drawOpener,names:drawNames,photo:drawPhoto,event:drawEvent,closing:drawClosing,stdHook:drawStdHook,stdDate:drawStdDate,count:drawCount,ny:drawNY,msg:drawMsg,offer:drawOffer,nyEnd:drawNYEnd})[sc.type](T,lt,sc.dur,sc);
  border(T,t);topLabel(T,t,sc);grainOverlay(T,t);
  if(opts.watermark)watermark(T);
}

// ====== Form ======
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function renderEvents(){
  $('events').innerHTML=S.events.map((e,i)=>`<div class="ev"><div class="evh"><b>Function ${i+1}</b><button class="x" data-del="${i}" aria-label="Remove function">×</button></div>
  <div class="grid2"><div><label>Name</label><input data-ev="${i}" data-k="0" value="${esc(e[0])}" maxlength="28" placeholder="Haldi, Mehendi, Sangeet…"></div><div><label>Time</label><input data-ev="${i}" data-k="2" value="${esc(e[2])}" maxlength="28"></div></div>
  <div style="margin-top:8px"><label>Date</label><input data-ev="${i}" data-k="1" value="${esc(e[1])}" maxlength="40"></div>
  <div style="margin-top:8px"><label>Venue</label><input data-ev="${i}" data-k="3" value="${esc(e[3])}" maxlength="90"></div></div>`).join('');
  $('addEv').disabled=S.events.length>=6;
}
$('events').addEventListener('input',e=>{const el=e.target;if(el.dataset.ev==null)return;S.events[+el.dataset.ev][+el.dataset.k]=el.value;changed()});
$('events').addEventListener('click',e=>{const d=e.target.dataset.del;if(d==null)return;S.events.splice(+d,1);renderEvents();changed()});
$('addEv').onclick=()=>{if(S.events.length>=6)return;S.events.push(['','','','']);renderEvents();changed()};
const FIELDS=['opener','together','bride','groom','brideFam','groomFam','closing','rsvp','hashtag','stdDate','stdWhere','stdNote','brand','year','greeting','message','offer','offerNote','contact'];
function fillForm(){
  FIELDS.forEach(k=>{const el=$(k);if(el){el.value=S[k]||'';el.oninput=()=>{S[k]=el.value;changed()}}});
  renderEvents();renderThemes();
  $('format').value=S.format;$('music').value=S.music;$('pace').value=String(S.pace);$('songStart').value=S.songStart||0;
  document.querySelectorAll('#modes .pill').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===S.mode));
  document.querySelectorAll('[data-show]').forEach(el=>el.classList.toggle('hide',!el.dataset.show.split(' ').includes(S.mode)));
  $('songRow').classList.toggle('hide',S.music!=='own');
}
function renderThemes(){
  $('themes').innerHTML=THEME_ORDER.map(k=>{const T=THEMES[k];return `<button class="sw" data-t="${k}" aria-pressed="${S.theme===k}" title="${T.name}" style="background:linear-gradient(135deg,${T.bg},${T.bg2})"><span style="background:${T.gold}"></span><em style="color:${T.ink}">${T.name}</em></button>`}).join('');
}
$('themes').addEventListener('click',e=>{const b=e.target.closest('.sw');if(!b)return;S.theme=b.dataset.t;renderThemes();changed(true)});
$('modes').addEventListener('click',e=>{const b=e.target.closest('.pill');if(!b)return;S.mode=b.dataset.m;
  if(S.mode==='newyear'&&!['midnight','royal','temple'].includes(S.theme))S.theme='midnight';fillForm();tNow=0;changed(true)});
$('format').onchange=e=>{S.format=e.target.value;changed(true)};
$('pace').onchange=e=>{S.pace=+e.target.value;changed()};
$('music').onchange=e=>{S.music=e.target.value;$('songRow').classList.toggle('hide',S.music!=='own');if(S.music==='own'&&!songBuf)$('song').click();changed()};
$('songStart').oninput=e=>{S.songStart=Math.max(0,+e.target.value||0);save()};
function readImg(file,cb){if(!file)return;const im=new Image();im.onload=()=>cb(im);im.src=URL.createObjectURL(file)}
$('photo').onchange=e=>readImg(e.target.files[0],im=>{photoImg=im;saveImg('photo',im);$('photoClear').classList.remove('hide');changed(true)});
$('photoClear').onclick=()=>{photoImg=null;$('photo').value='';saveImg('photo',null);$('photoClear').classList.add('hide');changed(true)};
$('logo').onchange=e=>readImg(e.target.files[0],im=>{logoImg=im;saveImg('logo',im);changed(true)});
$('song').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('songMsg').textContent='Loading song…';
  try{const buf=await f.arrayBuffer();songBuf=await ac().decodeAudioData(buf);songName=f.name;$('songMsg').textContent=`Using “${f.name}” (${Math.round(songBuf.duration)}s).`;S.music='own';$('music').value='own';$('songRow').classList.remove('hide');}
  catch(err){$('songMsg').textContent='Could not read that file. Try an MP3 or M4A.';}};

// ====== Preview player ======
let playing=false,t0=0,tNow=0,raf=0;
function previewSize(){const [w,h]=FORMATS[S.format];const k=540/Math.min(w,h);setSize(Math.round(w*k),Math.round(h*k));$('screen').style.aspectRatio=FMT_RATIO[S.format]}
function frame(){
  if(playing){tNow=(performance.now()-t0)/1000;if(tNow>=TL.total){tNow=TL.total;playing=false;$('play').textContent='Replay';stopAudio()}}
  render(Math.min(tNow,TL.total-.001),{watermark:!pro});
  $('scrub').value=Math.round(tNow/TL.total*1000);$('time').textContent=fmtT(tNow);
  if(playing)raf=requestAnimationFrame(frame);
}
function fmtT(s){s=Math.max(0,s);return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')}
$('play').onclick=()=>{
  if(playing){playing=false;$('play').textContent='Play';stopAudio();return}
  if(tNow>=TL.total-.05)tNow=0;playing=true;t0=performance.now()-tNow*1000;$('play').textContent='Pause';
  startAudio(null,tNow);cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
};
$('scrub').oninput=e=>{tNow=e.target.value/1000*TL.total;if(playing){t0=performance.now()-tNow*1000;stopAudio();startAudio(null,tNow)}else frame()};
let chTimer=0;
function changed(resize){TL=timeline();save();if(resize||cv.width<10)previewSize();
  if(tNow>TL.total)tNow=0;
  $('fmtNote').textContent=`${Math.round(TL.total)} seconds · ${FORMATS[S.format].join('×')} in HD`;
  if(!playing){clearTimeout(chTimer);chTimer=setTimeout(frame,30)}}

// ====== Audio ======
let AC=null,audioNodes=[];
function ac(){if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();return AC}
function stopAudio(){audioNodes.forEach(n=>{try{n.stop()}catch(e){}});audioNodes=[]}
function startAudio(dest,from){
  if(S.music==='off')return;const a=ac();if(a.state==='suspended')a.resume();
  const now=a.currentTime+.05,total=TL.total,rem=total-from;if(rem<=.1)return;
  const out=a.createGain();out.connect(dest||a.destination);
  out.gain.setValueAtTime(from<.1?0:1,now);out.gain.linearRampToValueAtTime(1,now+.5);out.gain.setValueAtTime(1,now+Math.max(.6,rem-1.6));out.gain.linearRampToValueAtTime(0,now+rem);
  if(S.music==='own'&&songBuf){const s=a.createBufferSource();s.buffer=songBuf;s.connect(out);const off=Math.min((S.songStart||0)+from,Math.max(0,songBuf.duration-1));s.start(now,off);s.stop(now+rem+.05);audioNodes.push(s);return}
  // soft drone + music box in a bright Indian scale (Yaman), generated so it is free to use
  const comp=a.createDynamicsCompressor();comp.connect(out);
  const dl=a.createDelay();dl.delayTime.value=.42;const fb=a.createGain();fb.gain.value=.32;const wet=a.createGain();wet.gain.value=.3;dl.connect(fb);fb.connect(dl);dl.connect(wet);wet.connect(comp);
  const mtof=m=>440*Math.pow(2,(m-69)/12);
  [[48,.05],[55,.035],[60,.02]].forEach(([m,g0])=>{const o=a.createOscillator();o.type='triangle';o.frequency.value=mtof(m);const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=900;
    const g=a.createGain();g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(g0,now+1.2);o.connect(f);f.connect(g);g.connect(comp);o.start(now);o.stop(now+rem+.1);audioNodes.push(o)});
  const bpm=76,beat=60/bpm;
  const mel=[76,74,72,71,72,74,76,79, 81,79,78,76,74,76,72,-1, 76,78,79,81,79,78,76,74, 72,74,76,74,72,71,72,-1];
  const pluck=[55,60,60,48];
  for(let b=0;b*beat<total+beat;b++){const tt=b*beat-from;if(tt<-.01)continue;const at=now+tt;if(tt>rem-1)break;
    const m=mel[b%mel.length];if(m>0){[[1,.11],[2,.035],[4.01,.012]].forEach(([h,gv])=>{const o=a.createOscillator();o.type='sine';o.frequency.value=mtof(m)*h;const g=a.createGain();
      g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gv,at+.006);g.gain.exponentialRampToValueAtTime(.0008,at+1.5/h+.2);o.connect(g);g.connect(comp);g.connect(dl);o.start(at);o.stop(at+1.8);audioNodes.push(o)})}
    if(b%2===0){const pm=pluck[(b/2)%4];const o=a.createOscillator();o.type='sawtooth';o.frequency.value=mtof(pm);const f=a.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(2400,at);f.frequency.exponentialRampToValueAtTime(500,at+1.2);
      const g=a.createGain();g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.03,at+.01);g.gain.exponentialRampToValueAtTime(.0008,at+2.2);o.connect(f);f.connect(g);g.connect(comp);o.start(at);o.stop(at+2.3);audioNodes.push(o)}}
}

// ====== Export ======
function pickMime(){
  const c=['video/mp4;codecs="avc1.640028,mp4a.40.2"','video/mp4;codecs="avc1.42E01E,mp4a.40.2"','video/mp4;codecs=avc1,mp4a.40.2','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
  for(const m of c){try{if(window.MediaRecorder&&MediaRecorder.isTypeSupported(m))return m}catch(e){}}return '';
}
function slug(s){return String(s||'video').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'video'}
function fileBase(){return S.mode==='newyear'?`${slug(S.brand)}-new-year-${slug(S.year)}`:`${slug(S.bride)}-${slug(S.groom)}-${S.mode==='std'?'save-the-date':'wedding-invite'}`}
async function exportVideo(){
  if(!window.MediaRecorder||!cv.captureStream){alert('This browser cannot record video. Please use Chrome, Edge or Safari.');return}
  const btn=$('export');btn.disabled=true;playing=false;stopAudio();cancelAnimationFrame(raf);
  await document.fonts.ready;
  const [w,h]=FORMATS[S.format];const k=pro?1:(2/3);setSize(Math.round(w*k/2)*2,Math.round(h*k/2)*2);
  const stream=cv.captureStream(30);
  let dest=null;if(S.music!=='off'){const a=ac();if(a.state==='suspended')await a.resume();dest=a.createMediaStreamDestination();dest.stream.getAudioTracks().forEach(tr=>stream.addTrack(tr))}
  const mime=pickMime();const rec=new MediaRecorder(stream,{mimeType:mime||undefined,videoBitsPerSecond:pro?10e6:5e6,audioBitsPerSecond:160e3});
  const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  $('exportProg').classList.remove('hide');
  const done=new Promise(r=>rec.onstop=r);
  render(0,{watermark:!pro});rec.start(250);startAudio(dest,0);
  const start=performance.now();
  await new Promise(res=>{const loop=()=>{const t=(performance.now()-start)/1000;
    render(Math.min(t,TL.total-.001),{watermark:!pro});$('prog').value=t/TL.total;
    if(t<TL.total+.25)requestAnimationFrame(loop);else res()};requestAnimationFrame(loop)});
  rec.stop();await done;stopAudio();
  const type=(mime||'video/webm').split(';')[0];const blob=new Blob(chunks,{type});
  const ext=type.includes('mp4')?'mp4':'webm';
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${fileBase()}${pro?'-hd':''}.${ext}`;document.body.appendChild(a);a.click();a.remove();
  $('progTxt').textContent=`Done. Saved as .${ext}.`+(pro||!GUMROAD_PRODUCT_ID?'':' Want it in 1080p with no tag? Get HD below.');
  btn.disabled=false;previewSize();tNow=TL.total;frame();
  setTimeout(()=>{$('exportProg').classList.add('hide');$('progTxt').textContent='Recording… keep this tab open and on screen.'},9000);
}
$('export').onclick=exportVideo;
$('stills').onclick=async()=>{
  const [w,h]=FORMATS[S.format];setSize(w,h);await document.fonts.ready;
  for(const sc of TL.scenes){if(sc.type==='count')continue;const t=sc.start+sc.dur-.5;render(t,{watermark:false});
    const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.92));const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download=`${fileBase()}-${sc.type}${sc.i!=null?'-'+(sc.i+1):''}.jpg`;document.body.appendChild(a);a.click();a.remove();await new Promise(r=>setTimeout(r,350))}
  previewSize();frame();
};

// ====== License ======
function setPro(on){pro=on;$('proBox').classList.toggle('hide',on||!GUMROAD_PRODUCT_ID);$('proOn').classList.toggle('hide',!on);
  $('export').textContent=on?'Download HD video (1080p)':'Download free video (720p)';save();if(!playing&&TL)frame()}
$('unlock').onclick=async()=>{
  const key=$('key').value.trim();const msg=$('keyMsg');if(!key){msg.textContent='Paste the license key from your Gumroad receipt.';return}
  msg.textContent='Checking…';
  try{
    const r=await fetch('https://api.gumroad.com/v2/licenses/verify',{method:'POST',body:new URLSearchParams({product_id:GUMROAD_PRODUCT_ID,license_key:key,increment_uses_count:'false'})});
    const j=await r.json();
    if(j.success&&!(j.purchase&&(j.purchase.refunded||j.purchase.chargebacked))){try{localStorage.setItem(STORE_KEY+'.key',key)}catch(e){}setPro(true);msg.textContent=''}
    else msg.textContent='That key did not work. Check it against your Gumroad receipt, or reply to the receipt email for help.';
  }catch(e){msg.textContent='Could not reach the license server. Check your connection and try again.'}
};

// ====== Init ======
fillForm();TL=timeline();previewSize();setPro(pro);
loadImg('photo',im=>{photoImg=im;$('photoClear').classList.remove('hide');changed()});
loadImg('logo',im=>{logoImg=im;changed()});
Promise.all(['400 100px "Great Vibes"','600 100px "Cormorant Garamond"','italic 500 100px "Cormorant Garamond"','600 100px "Cinzel"','700 100px "Cinzel"','400 100px "Tiro Devanagari Hindi"'].map(f=>document.fonts.load(f,'Aaअ'))).catch(()=>{}).finally(()=>{tNow=S.mode==='newyear'?4.2:5.6;changed(true)});
changed(true);
window.__IR={render:(t)=>render(t,{watermark:!pro}),get TL(){return TL},get S(){return S},setPro};
})();
