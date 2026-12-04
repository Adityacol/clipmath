(()=>{
'use strict';
// ====== Config ======
const GUMROAD_PRODUCT_ID = window.NL_PRODUCT_ID || '';
const STORE_KEY='nicelist.v1';

// ====== Content presets ======
const THIS_YEAR=new Date().getFullYear();
const DEFAULTS={
 name:'Emma',age:'6',from:'London',
 deeds:['Helped her little brother with his shoes','Tried really hard at swimming','Shared her toys at Grandma’s'],
 wish:'A red bike with a bell',wishNote:'The elves are already on it!',
 message:'Be kind, help at home, and go to sleep early on Christmas Eve.',
 signoff:'Love, Santa',
 sleeps:true,theme:'classic',format:'story',music:'tune',songStart:0,pace:1
};
const THEMES={
 classic:{name:'Classic red',bg:'#7a1020',bg2:'#2a0408',glow:'#c0283a',gold:'#f0c56a',ink:'#fff6e6',mute:'#f3cfa4',box:'#1f6b45',box2:'#134a2f',ribbon:'#f0c56a',stamp:'#c4182c'},
 midnight:{name:'Midnight',bg:'#13275a',bg2:'#050b1e',glow:'#3a62b8',gold:'#f3d38a',ink:'#f4f7ff',mute:'#b8c8ee',box:'#b31d2f',box2:'#7c1020',ribbon:'#f3d38a',stamp:'#d0263a'},
 evergreen:{name:'Evergreen',bg:'#134a35',bg2:'#04170f',glow:'#2f8a62',gold:'#f2c96b',ink:'#fbf6ea',mute:'#cfe3d3',box:'#b31d2f',box2:'#7c1020',ribbon:'#f2c96b',stamp:'#c4182c'},
 frost:{name:'Frosty blue',bg:'#3f6fa8',bg2:'#132c52',glow:'#9cc6f0',gold:'#ffffff',ink:'#ffffff',mute:'#dceaf8',box:'#c62839',box2:'#8a1424',ribbon:'#ffffff',stamp:'#c62839'}
};
const THEME_ORDER=['classic','midnight','evergreen','frost'];
const FORMATS={story:[1080,1920],portrait:[1080,1350],square:[1080,1080],wide:[1920,1080]};
const FMT_RATIO={story:'9/16',portrait:'4/5',square:'1/1',wide:'16/9'};

// ====== State ======
function clone(o){return JSON.parse(JSON.stringify(o))}
let S=clone(DEFAULTS);
let pro=false,photoImg=null,songBuf=null;
try{const raw=JSON.parse(localStorage.getItem(STORE_KEY)||'null');if(raw&&raw.S){S=Object.assign(clone(DEFAULTS),raw.S);if(!Array.isArray(S.deeds))S.deeds=clone(DEFAULTS.deeds)}
  if(localStorage.getItem(STORE_KEY+'.key'))pro=!!(raw&&raw.pro)}catch(e){}
if(!THEMES[S.theme])S.theme='classic';if(!FORMATS[S.format])S.format='story';
function save(){try{localStorage.setItem(STORE_KEY,JSON.stringify({S,pro}))}catch(e){}}
function saveImg(k,img){try{if(!img){localStorage.removeItem(STORE_KEY+'.'+k);return}
  const c=document.createElement('canvas');const s=Math.min(1,1000/Math.max(img.width,img.height));c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);localStorage.setItem(STORE_KEY+'.'+k,c.toDataURL('image/jpeg',.86))}catch(e){}}
function loadImg(k,cb){try{const d=localStorage.getItem(STORE_KEY+'.'+k);if(!d)return;const im=new Image();im.onload=()=>cb(im);im.src=d}catch(e){}}

const $=id=>document.getElementById(id);
const cv=$('cv');let ctx=cv.getContext('2d');

// ====== Easing ======
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const eOutExpo=t=>t>=1?1:1-Math.pow(2,-10*t);
const eOutCubic=t=>1-Math.pow(1-t,3);
const eOutQuart=t=>1-Math.pow(1-t,4);
const eInCubic=t=>t*t*t;
const eInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const eOutBack=t=>{const c1=1.6,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2)};
const seg=(t,a,b)=>clamp((t-a)/(b-a));
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// ====== Copy helpers ======
const nm=()=>(S.name||'').trim()||'You';
function deeds(){return (S.deeds||[]).map(d=>(d||'').trim()).filter(Boolean).slice(0,3)}
function sleepsLeft(){const n=new Date();const x=new Date(n.getFullYear(),11,25);const d=Math.ceil((x-new Date(n.getFullYear(),n.getMonth(),n.getDate()))/864e5);return d}
function sleepsText(){const d=sleepsLeft();if(d>1)return `${d} sleeps until Christmas`;if(d===1)return 'Just 1 more sleep!';if(d===0)return 'Merry Christmas!';return 'See you next Christmas!'}
function subLine(){const a=(S.age||'').trim(),f=(S.from||'').trim();return [a?`Age ${a}`:'',f].filter(Boolean).join('  ·  ')}

// ====== Timeline ======
function timeline(){
  const p=S.pace||1;const sc=[];
  sc.push({type:'intro',dur:5.4*p});
  sc.push({type:'book',dur:6.8*p});
  const d=deeds();if(d.length)sc.push({type:'deeds',dur:(2.2+d.length*2.1)*p,n:d.length});
  if(photoImg)sc.push({type:'photo',dur:4.6*p});
  if((S.wish||'').trim())sc.push({type:'wish',dur:5.6*p});
  sc.push({type:'stamp',dur:4.4*p});
  sc.push({type:'finale',dur:8*p});
  let t=0;for(const s of sc){s.start=t;t+=s.dur}
  // sound cues (seconds from start)
  const cues=[];const at=(type,off,kind)=>{const s=sc.find(x=>x.type===type);if(s)cues.push({t:s.start+off*p,kind})};
  at('intro',1.7,'chime');at('book',1.5,'scribble');at('book',4.1,'tick');
  const ds=sc.find(x=>x.type==='deeds');if(ds)for(let i=0;i<ds.n;i++)cues.push({t:ds.start+(1.25+i*2.1)*p,kind:'tick'});
  at('photo',.5,'whoosh');at('wish',.6,'chime');at('stamp',1.05,'thud');at('finale',.25,'sleigh');at('finale',3.6,'chime');
  return {scenes:sc,total:t,cues};
}
let TL;

// ====== Particles ======
const grain=document.createElement('canvas');grain.width=grain.height=256;
(()=>{const g=grain.getContext('2d');const d=g.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0)})();
const SNOW=(()=>{const r=rng(5);return Array.from({length:140},()=>({x:r(),y:r(),z:.25+r()*.75,ph:r()*6.28}))})();
const STARS=(()=>{const r=rng(9);return Array.from({length:70},()=>({x:r(),y:r()*.55,s:.5+r()*1.4,ph:r()*6.28}))})();
const SCRIB=(()=>{const r=rng(17);return Array.from({length:9},()=>({w:.45+r()*.45,seed:Math.floor(r()*1e6)}))})();

// ====== Layout ======
let W=1080,H=1920,K=1,V=1;
function setSize(w,h){cv.width=w;cv.height=h;W=w;H=h;K=Math.min(w/1080,h/1500);V=Math.min(1.2,h/(1500*K))}
const X=x=>W/2+x*K, Y=y=>H/2+y*K*V, Z=s=>s*K;
const FAM={script:'"Great Vibes",cursive',serif:'"Cormorant Garamond",Georgia,serif',caps:'"Cinzel",Georgia,serif',sans:'"Inter Tight",system-ui,sans-serif'};
function F(fam,size,weight=500,italic=false){return `${italic?'italic ':''}${weight} ${Math.round(size)}px ${FAM[fam]}`}
function fit(text,fam,start,maxW,weight=500,italic=false){let s=start;ctx.font=F(fam,s,weight,italic);while(ctx.measureText(text).width>maxW&&s>10){s*=.95;ctx.font=F(fam,s,weight,italic)}return s}
function wrap(text,maxW){const words=String(text||'').split(/\s+/).filter(Boolean);const lines=[];let cur='';for(const w of words){const t=cur?cur+' '+w:w;if(ctx.measureText(t).width>maxW&&cur){lines.push(cur);cur=w}else cur=t}if(cur)lines.push(cur);return lines}
function hexA(hex,a){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`}
function roundRect(x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,Math.max(0,w),h,r);else ctx.rect(x,y,Math.max(0,w),h)}
function goldFill(T,y,size){const g=ctx.createLinearGradient(0,y-size,0,y+size*.25);g.addColorStop(0,'#fff6dc');g.addColorStop(.5,T.gold);g.addColorStop(1,T.gold);return g}

function rise(text,x,y,size,font,color,prog,align='center'){
  if(prog<=0||!text)return;ctx.save();ctx.font=font;ctx.textAlign=align;ctx.textBaseline='alphabetic';
  const asc=size*1.1,desc=size*.45;ctx.beginPath();ctx.rect(-10,y-asc,W+20,asc+desc);ctx.clip();
  ctx.globalAlpha*=clamp(prog*2.5);ctx.fillStyle=color;ctx.fillText(text,x,y+(1-eOutExpo(prog))*asc*.9);ctx.restore();
}
function lines(text,x,y,size,font,color,prog,maxW,lh=1.3,stagger=.12){
  ctx.save();ctx.font=font;const ls=wrap(text,maxW);ctx.restore();
  ls.forEach((l,i)=>rise(l,x,y+i*size*lh,size,font,color,clamp((prog-i*stagger)/(1-stagger*Math.max(0,ls.length-1)||1))));return ls.length;
}
// pen-style wipe with a sparkle at the nib; returns nib x
function wipe(text,x,y,size,font,fill,prog){
  if(prog<=0||!text)return null;ctx.save();ctx.font=font;ctx.textAlign='center';ctx.textBaseline='alphabetic';
  const w=ctx.measureText(text).width;const x0=x-w/2;const pe=eInOut(clamp(prog));const pad=size*.5;
  ctx.beginPath();ctx.rect(x0-pad,y-size*1.4,(w+pad*2)*pe,size*2.2);ctx.clip();
  ctx.fillStyle=fill;ctx.fillText(text,x,y);ctx.restore();
  return prog<1?x0-pad+(w+pad*2)*pe:null;
}
function track(text,x,y,size,color,prog,spacing=.3,maxW){
  if(prog<=0||!text)return;ctx.save();ctx.font=F('caps',size,700);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  const chars=[...String(text).toUpperCase()];const sp=size*(spacing+(1-eOutExpo(prog))*.4);
  const widths=chars.map(c=>ctx.measureText(c).width);const tw=widths.reduce((a,b)=>a+b,0)+sp*(chars.length-1);
  const lim=maxW||Z(940);const k=tw>lim?lim/tw:1;
  ctx.translate(x,y);ctx.scale(k,k);let cx=-tw/2;ctx.globalAlpha*=clamp(prog*2);ctx.fillStyle=color;
  chars.forEach((c,i)=>{ctx.fillText(c,cx,0);cx+=widths[i]+sp});ctx.restore();
}
function sparkle(x,y,r,a,col='#fff'){if(a<=0)return;ctx.save();ctx.globalAlpha*=a;ctx.fillStyle=col;ctx.translate(x,y);
  ctx.beginPath();for(let i=0;i<8;i++){const rr=i%2?r*.22:r;const an=i*Math.PI/4;ctx.lineTo(Math.cos(an)*rr,Math.sin(an)*rr)}ctx.closePath();ctx.fill();
  const g=ctx.createRadialGradient(0,0,0,0,0,r*1.6);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r*1.6,0,6.29);ctx.fill();ctx.restore()}
function trail(x,y,t,seed,col){const r=rng(seed);for(let i=0;i<10;i++){const dx=(r()-.5)*Z(60)-i*Z(6),dy=(r()-.5)*Z(60)+i*Z(5);const a=(1-i/10)*(.5+.5*Math.sin(t*20+i));sparkle(x+dx,y+dy,Z(6+r()*10),a*.9,col)}}

// ====== Background ======
function background(T,t){
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,T.bg2);g.addColorStop(.55,T.bg);g.addColorStop(1,T.bg2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const gx=W*(.5+Math.sin(t*.2)*.06),gy=H*(.4+Math.cos(t*.17)*.03),R=Math.max(W,H)*.6;
  const rg=ctx.createRadialGradient(gx,gy,0,gx,gy,R);rg.addColorStop(0,hexA(T.glow,.5));rg.addColorStop(1,hexA(T.glow,0));ctx.fillStyle=rg;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.fillStyle='#fff';for(const s of STARS){ctx.globalAlpha=clamp(.25+.45*Math.sin(t*1.7+s.ph*3));ctx.beginPath();ctx.arc(s.x*W,s.y*H,s.s*1.6*Math.max(K,.6),0,6.29);ctx.fill()}ctx.restore();
}
function hills(T,t,a=1){
  if(a<=0)return;ctx.save();ctx.globalAlpha*=a;
  const base=H;const h1=H*.16,h2=H*.11;
  // far hill
  ctx.fillStyle=hexA('#dfe9f5',.18);ctx.beginPath();ctx.moveTo(0,base);ctx.lineTo(0,base-h1*.7);
  ctx.bezierCurveTo(W*.25,base-h1*1.15,W*.45,base-h1*.5,W*.7,base-h1*.95);ctx.bezierCurveTo(W*.85,base-h1*1.2,W*.95,base-h1*.8,W,base-h1*.85);ctx.lineTo(W,base);ctx.fill();
  // trees on far hill
  const r=rng(3);ctx.fillStyle=hexA(T.bg2,.85);
  for(let i=0;i<14;i++){const x=r()*W;const yy=base-h1*(.6+.3*Math.sin(x/W*5))+r()*h1*.1;const s=Z(22+r()*30);
    for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(x,yy-s*(1.7-j*.45));ctx.lineTo(x-s*(.45+j*.12),yy-s*(.75-j*.4));ctx.lineTo(x+s*(.45+j*.12),yy-s*(.75-j*.4));ctx.fill()}}
  // near hill, snowy white
  const g=ctx.createLinearGradient(0,base-h2,0,base);g.addColorStop(0,'#f6fbff');g.addColorStop(1,'#c9d9ec');ctx.fillStyle=g;
  ctx.beginPath();ctx.moveTo(0,base);ctx.lineTo(0,base-h2*.8);ctx.bezierCurveTo(W*.3,base-h2*1.25,W*.6,base-h2*.4,W,base-h2*.95);ctx.lineTo(W,base);ctx.fill();
  // cottage with a lit window
  const cx=W*.78,cy=base-h2*.78,s=Z(70);ctx.fillStyle=hexA(T.bg2,.95);ctx.fillRect(cx-s,cy-s*.9,s*2,s*.9);
  ctx.beginPath();ctx.moveTo(cx-s*1.25,cy-s*.85);ctx.lineTo(cx,cy-s*1.9);ctx.lineTo(cx+s*1.25,cy-s*.85);ctx.fill();
  ctx.fillStyle='#f6fbff';ctx.beginPath();ctx.moveTo(cx-s*1.3,cy-s*.82);ctx.lineTo(cx,cy-s*1.95);ctx.lineTo(cx+s*1.3,cy-s*.82);ctx.lineTo(cx+s*1.1,cy-s*.72);ctx.lineTo(cx,cy-s*1.7);ctx.lineTo(cx-s*1.1,cy-s*.72);ctx.fill();
  const fl=.85+.15*Math.sin(t*7);ctx.fillStyle=`rgba(255,196,90,${fl})`;ctx.fillRect(cx-s*.55,cy-s*.6,s*.38,s*.34);ctx.fillRect(cx+s*.17,cy-s*.6,s*.38,s*.34);
  const wg=ctx.createRadialGradient(cx,cy-s*.45,0,cx,cy-s*.45,s*1.6);wg.addColorStop(0,`rgba(255,190,90,${.28*fl})`);wg.addColorStop(1,'rgba(255,190,90,0)');ctx.fillStyle=wg;ctx.beginPath();ctx.arc(cx,cy-s*.45,s*1.6,0,6.29);ctx.fill();
  ctx.restore();
}
function snow(t,front){ctx.save();ctx.fillStyle='#fff';
  for(const p of SNOW){if((p.z>.62)!==front)continue;const sp=.035+p.z*.07;const y=((p.y+t*sp)%1)*H*1.05-H*.025;const x=((p.x+Math.sin(t*.6+p.ph)*.02*p.z)%1)*W;
    ctx.globalAlpha=.35+p.z*.55;ctx.beginPath();ctx.arc(x,y,(1.2+p.z*3.6)*Math.max(K,.55),0,6.29);ctx.fill()}ctx.restore()}
function grainOverlay(t){ctx.save();ctx.globalAlpha=.05;ctx.globalCompositeOperation='overlay';
  const ox=Math.floor(t*24)%7*37,oy=Math.floor(t*24)%5*53;for(let x=-ox;x<W;x+=256)for(let y=-oy;y<H;y+=256)ctx.drawImage(grain,x,y);ctx.restore()}

// ====== Scenes ======
function exitK(lt,dur){return eInCubic(seg(lt,dur-.45,dur))}
function sceneWrap(lt,dur,fn){const ex=exitK(lt,dur);ctx.save();ctx.globalAlpha=1-ex;ctx.translate(W/2,H/2);const s=1+ex*.04;ctx.scale(s,s);ctx.translate(-W/2,-H/2-ex*Z(24));fn();ctx.restore()}

function seal(T,x,y,r,prog){if(prog<=0)return;ctx.save();ctx.translate(x,y);const s=eOutBack(clamp(prog));ctx.scale(s,s);ctx.rotate((1-s)*.4);
  ctx.fillStyle=T.stamp;ctx.beginPath();for(let i=0;i<=40;i++){const an=i/40*6.283;const rr=r*(1+.05*Math.sin(i*2.7)+.03*Math.sin(i*5.1));ctx.lineTo(Math.cos(an)*rr,Math.sin(an)*rr)}ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=r*.06;ctx.beginPath();ctx.arc(0,0,r*.72,0,6.29);ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.18)';ctx.beginPath();ctx.ellipse(-r*.25,-r*.3,r*.35,r*.18,-.6,0,6.29);ctx.fill();
  ctx.fillStyle='rgba(60,0,0,.55)';ctx.font=F('script',r*1.05,400);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('S',0,r*.08);ctx.restore()}

function drawIntro(T,lt,dur){sceneWrap(lt,dur,()=>{
  track('North Pole  ·  Special delivery',X(0),Y(-420),Z(34),T.mute,seg(lt,.25,1.3));
  seal(T,X(0),Y(-240),Z(78),seg(lt,.5,1.3));
  rise('A message from Santa for',X(0),Y(-40),Z(58),F('serif',Z(58),500,true),T.ink,seg(lt,1.0,1.9));
  const n=nm();const s=fit(n,'script',Z(250),Z(900),400);const y=Y(200);
  const nib=wipe(n,X(0),y,s,F('script',s,400),goldFill(T,y,s),seg(lt,1.7,3.3));
  if(nib!=null)trail(nib,y-s*.35,lt,11,'#fff6dc');
  const sub=subLine();if(sub)track(sub,X(0),Y(330),Z(30),T.mute,seg(lt,3.1,4));
})}

function scribble(x,y,w,seed,col,lw){const r=rng(seed);ctx.save();ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);
  let cx=x;while(cx<x+w){const step=Z(10+r()*16);const amp=Z(6+r()*10);ctx.quadraticCurveTo(cx+step*.5,y-amp,cx+step,y+(r()-.5)*Z(4));cx+=step;if(r()<.12)cx+=Z(14),ctx.moveTo(cx,y)}ctx.stroke();ctx.restore()}
function quill(x,y,t){ctx.save();ctx.translate(x,y);ctx.rotate(-.75+Math.sin(t*18)*.06);const L=Z(210);
  const g=ctx.createLinearGradient(0,0,0,-L);g.addColorStop(0,'#e9e2d0');g.addColorStop(1,'#ffffff');ctx.fillStyle=g;
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-Z(34),-L*.45,-Z(8),-L);ctx.quadraticCurveTo(Z(30),-L*.55,0,0);ctx.fill();
  ctx.strokeStyle='rgba(90,70,40,.6)';ctx.lineWidth=Z(2.5);ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-Z(4),-L*.5,-Z(8),-L);ctx.stroke();
  ctx.fillStyle='#3b2a14';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-Z(4),-Z(18));ctx.lineTo(Z(4),-Z(18));ctx.fill();ctx.restore()}

function drawBook(T,lt,dur){sceneWrap(lt,dur,()=>{
  const ap=eOutExpo(seg(lt,0,.9));const push=1+eInOut(seg(lt,.6,dur))*.05;
  ctx.save();ctx.translate(X(0),Y(30));ctx.scale(push*(.92+.08*ap),push*(.92+.08*ap));ctx.globalAlpha*=ap;
  const bw=Z(940),bh=Z(700);
  // cover
  ctx.fillStyle='#4a1a10';roundRect(-bw/2-Z(22),-bh/2-Z(18),bw+Z(44),bh+Z(40),Z(26));ctx.fill();
  ctx.strokeStyle=hexA(T.gold,.7);ctx.lineWidth=Z(3);roundRect(-bw/2-Z(12),-bh/2-Z(8),bw+Z(24),bh+Z(20),Z(20));ctx.stroke();
  // pages
  for(const side of [-1,1]){const x0=side<0?-bw/2:0;const g=ctx.createLinearGradient(x0,0,x0+bw/2,0);
    if(side<0){g.addColorStop(0,'#f7eedb');g.addColorStop(.85,'#efe2c6');g.addColorStop(1,'#d8c7a2')}else{g.addColorStop(0,'#d8c7a2');g.addColorStop(.15,'#efe2c6');g.addColorStop(1,'#f7eedb')}
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x0+(side<0?Z(10):0),-bh/2);ctx.lineTo(x0+bw/2-(side>0?Z(10):0),-bh/2);ctx.lineTo(x0+bw/2-(side>0?Z(10):0),bh/2);ctx.lineTo(x0+(side<0?Z(10):0),bh/2);ctx.fill()}
  // ruled lines
  ctx.strokeStyle='rgba(120,90,50,.18)';ctx.lineWidth=Z(1.5);for(let i=0;i<9;i++){const y=-bh/2+Z(170)+i*Z(58);ctx.beginPath();ctx.moveTo(-bw/2+Z(40),y);ctx.lineTo(-Z(40),y);ctx.moveTo(Z(40),y);ctx.lineTo(bw/2-Z(40),y);ctx.stroke()}
  // headers
  ctx.fillStyle='#7a1622';ctx.textAlign='center';ctx.font=F('caps',Z(40),700);ctx.fillText('The Nice List',-bw/4,-bh/2+Z(96));
  ctx.font=F('serif',Z(30),600,true);ctx.fillStyle='#6b5434';ctx.fillText(`Christmas ${THIS_YEAR}`,-bw/4,-bh/2+Z(134));
  ctx.font=F('caps',Z(28),700);ctx.fillStyle='#7a1622';ctx.fillText('Checked twice',bw/4,-bh/2+Z(96));
  ctx.font=F('serif',Z(26),600,true);ctx.fillStyle='#6b5434';ctx.fillText('Page 1,207',bw/4,-bh/2+Z(134));
  // left page entries (already written, faint ink)
  SCRIB.slice(0,8).forEach((s,i)=>{const y=-bh/2+Z(162)+i*Z(58);scribble(-bw/2+Z(60),y,(bw/2-Z(150))*s.w,s.seed,'rgba(50,40,90,.42)',Z(3));
    ctx.save();ctx.strokeStyle='rgba(30,120,60,.55)';ctx.lineWidth=Z(4);ctx.lineCap='round';ctx.beginPath();const tx=-Z(80),ty=y-Z(6);ctx.moveTo(tx-Z(10),ty);ctx.lineTo(tx-Z(2),ty+Z(9));ctx.lineTo(tx+Z(14),ty-Z(12));ctx.stroke();ctx.restore()});
  // right page: two earlier entries then the child's name
  [0,1].forEach(i=>{const y=-bh/2+Z(162)+i*Z(58);scribble(Z(60),y,(bw/2-Z(150))*SCRIB[8-i].w,SCRIB[8-i].seed+i,'rgba(50,40,90,.42)',Z(3))});
  const ny=-bh/2+Z(162)+3*Z(58)+Z(20);
  const hp=eOutCubic(seg(lt,1.1,1.6));ctx.fillStyle=hexA(T.gold,.32*hp);roundRect(Z(42),ny-Z(70),(bw/2-Z(84))*hp,Z(100),Z(14));ctx.fill();
  const n=nm();ctx.save();const s=fit(n,'script',Z(110),bw/2-Z(170),400);ctx.restore();
  const nx=Z(40)+(bw/2-Z(80))/2-Z(20);
  ctx.save();ctx.translate(0,0);
  // wipe within the transformed context: simulate by clipping manually
  const wp=eInOut(seg(lt,1.5,3.6));ctx.font=F('script',s,400);const w=ctx.measureText(n).width;const x0=nx-w/2;
  ctx.beginPath();ctx.rect(x0-Z(30),ny-s*1.3,(w+Z(60))*wp,s*2);ctx.clip();ctx.fillStyle='#2a2160';ctx.textAlign='center';ctx.fillText(n,nx,ny);ctx.restore();
  // the big tick
  const tp=seg(lt,4.0,4.4);if(tp>0){ctx.save();ctx.strokeStyle='#1d7a43';ctx.lineWidth=Z(9);ctx.lineCap='round';ctx.lineJoin='round';
    const tx=bw/2-Z(80),ty=ny-Z(18);ctx.beginPath();const p1=clamp(tp*2),p2=clamp(tp*2-1);ctx.moveTo(tx-Z(24),ty);ctx.lineTo(tx-Z(24)+Z(16)*p1,ty+Z(18)*p1);if(p2>0)ctx.lineTo(tx-Z(8)+Z(40)*p2,ty+Z(18)-Z(48)*p2);ctx.stroke();ctx.restore()}
  const sub=subLine();if(sub){ctx.save();ctx.globalAlpha*=seg(lt,3.6,4.2);ctx.font=F('serif',Z(30),600,true);ctx.fillStyle='#6b5434';ctx.textAlign='center';ctx.fillText(sub,nx,ny+Z(70));ctx.restore()}
  if(wp>0&&wp<1){const qx=x0-Z(30)+(w+Z(60))*wp;quill(qx,ny-Z(10)+Math.sin(lt*30)*Z(5),lt)}
  ctx.restore();
  // caption above
  track(`Santa’s Nice List  ·  ${THIS_YEAR}`,X(0),Y(-470),Z(32),T.mute,seg(lt,.3,1.2));
})}

function check(x,y,r,col,prog){if(prog<=0)return;ctx.save();ctx.translate(x,y);const s=eOutBack(prog);ctx.scale(s,s);ctx.fillStyle=col;ctx.beginPath();ctx.arc(0,0,r,0,6.29);ctx.fill();
  ctx.strokeStyle='#1b1208';ctx.lineWidth=r*.22;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(-r*.42,r*.02);ctx.lineTo(-r*.1,r*.34);ctx.lineTo(r*.46,-r*.32);ctx.stroke();ctx.restore()}
function drawDeeds(T,lt,dur,sc){sceneWrap(lt,dur,()=>{
  track('Report from the elves',X(0),Y(-470),Z(32),T.mute,seg(lt,.1,1));
  lines(`This year, ${nm()}, we noticed…`,X(0),Y(-360),Z(60),F('serif',Z(60),500,true),T.ink,seg(lt,.3,1.2),Z(900),1.15);
  const d=deeds();const cardH=Z(160),gap=Z(34);const total=d.length*cardH+(d.length-1)*gap;let y0=Y(40)-total/2+Z(30);
  d.forEach((txt,i)=>{const p=seg(lt,1.0+i*2.1,1.7+i*2.1);if(p<=0)return;const e=eOutExpo(p);const y=y0+i*(cardH+gap);
    ctx.save();ctx.globalAlpha*=clamp(p*3);ctx.translate(0,(1-e)*Z(60));
    const x=X(-450),w=Z(900);ctx.fillStyle='rgba(255,255,255,.1)';roundRect(x,y,w,cardH,Z(24));ctx.fill();ctx.strokeStyle='rgba(255,255,255,.16)';ctx.lineWidth=Z(2);ctx.stroke();
    check(x+Z(72),y+cardH/2,Z(34),T.gold,seg(lt,1.2+i*2.1,1.6+i*2.1));
    ctx.font=F('sans',Z(40),600);ctx.fillStyle=T.ink;ctx.textBaseline='middle';ctx.textAlign='left';
    let ls=wrap(txt,w-Z(170));let fs=40;while(ls.length>2&&fs>26){fs-=2;ctx.font=F('sans',Z(fs),600);ls=wrap(txt,w-Z(170))}
    ls=ls.slice(0,2);ls.forEach((l,j)=>ctx.fillText(l,x+Z(132),y+cardH/2+(j-(ls.length-1)/2)*Z(fs*1.22)));ctx.restore()});
  const fp=seg(lt,1.4+(d.length-1)*2.1,2.2+(d.length-1)*2.1);
  ctx.save();ctx.globalAlpha*=fp;ctx.font=F('serif',Z(32),500,true);ctx.fillStyle=T.mute;ctx.textAlign='center';ctx.fillText('Signed, Elf Pippin, Workshop Floor 3',X(0),y0+total+Z(90));ctx.restore();
})}

function drawPhoto(T,lt,dur){sceneWrap(lt,dur,()=>{
  if(!photoImg)return;const p=eOutBack(seg(lt,.1,1));const fw=Z(640),fh=Z(760);
  ctx.save();ctx.translate(X(0),Y(-20)-(1-p)*Z(300));ctx.rotate(-.06+(1-p)*.3+Math.sin(lt*.8)*.01);ctx.globalAlpha*=clamp(seg(lt,.1,.5));
  ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=Z(40);ctx.shadowOffsetY=Z(16);ctx.fillStyle='#fbf8f1';ctx.fillRect(-fw/2,-fh/2,fw,fh);ctx.shadowColor='transparent';
  const iw=fw-Z(56),ih=fw-Z(56);ctx.save();ctx.beginPath();ctx.rect(-iw/2,-fh/2+Z(28),iw,ih);ctx.clip();
  const z=1.04+seg(lt,0,dur)*.06;const s=Math.max(iw/photoImg.width,ih/photoImg.height)*z;ctx.drawImage(photoImg,-photoImg.width*s/2,-fh/2+Z(28)+ih/2-photoImg.height*s/2,photoImg.width*s,photoImg.height*s);ctx.restore();
  ctx.fillStyle='#2a2160';ctx.textAlign='center';const s2=fit('Certified nice!','script',Z(76),fw-Z(80),400);ctx.font=F('script',s2,400);ctx.fillText('Certified nice!',0,fh/2-Z(62));
  // tape
  ctx.fillStyle='rgba(240,225,180,.75)';ctx.save();ctx.translate(0,-fh/2);ctx.rotate(.05);ctx.fillRect(-Z(90),-Z(22),Z(180),Z(44));ctx.restore();ctx.restore();
  track('From the elf photo department',X(0),Y(-500),Z(30),T.mute,seg(lt,.5,1.3));
  rise(nm(),X(0),Y(470),Z(64),F('serif',Z(64),600,true),T.ink,seg(lt,.9,1.6));
})}

function gift(T,x,y,s,lt){ctx.save();ctx.translate(x,y);const bounce=Math.max(0,Math.sin(lt*5))*Z(10)*clamp(seg(lt,1,1.4));
  const bw=s,bh=s*.72;const g=ctx.createLinearGradient(0,-bh/2,0,bh/2);g.addColorStop(0,T.box);g.addColorStop(1,T.box2);ctx.fillStyle=g;roundRect(-bw/2,-bh/2,bw,bh,Z(12));ctx.fill();
  ctx.fillStyle=T.ribbon;ctx.fillRect(-s*.07,-bh/2,s*.14,bh);
  // lid
  ctx.save();ctx.translate(0,-bh/2-bounce);ctx.rotate(Math.sin(lt*5)*.02);ctx.fillStyle=T.box;roundRect(-bw/2-s*.05,-s*.17,bw+s*.1,s*.19,Z(10));ctx.fill();ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(-bw/2-s*.05,0,bw+s*.1,Z(6));
  ctx.fillStyle=T.ribbon;ctx.fillRect(-s*.07,-s*.17,s*.14,s*.19);
  // bow
  for(const sd of [-1,1]){ctx.beginPath();ctx.ellipse(sd*s*.15,-s*.25,s*.16,s*.09,sd*-.5,0,6.29);ctx.fill()}ctx.beginPath();ctx.arc(0,-s*.2,s*.06,0,6.29);ctx.fill();
  ctx.restore();
  // glow escaping the lid
  if(bounce>0){const gg=ctx.createRadialGradient(0,-bh/2,0,0,-bh/2,s*.6);gg.addColorStop(0,'rgba(255,240,190,.55)');gg.addColorStop(1,'rgba(255,240,190,0)');ctx.fillStyle=gg;ctx.beginPath();ctx.arc(0,-bh/2,s*.6,0,6.29);ctx.fill()}
  // tag
  ctx.save();ctx.translate(bw/2-s*.02,-bh/2+s*.08);ctx.rotate(.22+Math.sin(lt*2)*.05);ctx.strokeStyle=T.ribbon;ctx.lineWidth=Z(3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(s*.12,s*.2);ctx.stroke();
  ctx.translate(s*.12,s*.2);ctx.fillStyle='#fbf3e2';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(s*.42,0);ctx.lineTo(s*.42,s*.22);ctx.lineTo(0,s*.22);ctx.lineTo(-s*.06,s*.11);ctx.closePath();ctx.fill();
  ctx.fillStyle='#7a1622';ctx.textAlign='center';ctx.textBaseline='middle';const n='For '+nm();let fs=s*.085;ctx.font=F('serif',fs,700,true);while(ctx.measureText(n).width>s*.38&&fs>8){fs*=.92;ctx.font=F('serif',fs,700,true)}ctx.fillText(n,s*.2,s*.115);ctx.restore();
  ctx.restore()}
function drawWish(T,lt,dur){sceneWrap(lt,dur,()=>{
  track('On your wish list',X(0),Y(-470),Z(34),T.mute,seg(lt,.1,1));
  const p=eOutBack(seg(lt,.2,1.1));ctx.save();ctx.globalAlpha*=clamp(seg(lt,.2,.6));ctx.translate(X(0),Y(-120));ctx.scale(p,p);ctx.translate(-X(0),-Y(-120));gift(T,X(0),Y(-120),Z(420),lt);ctx.restore();
  for(let i=0;i<5;i++){const a=seg(lt,1.2+i*.15,1.6+i*.15)*(1-seg(lt,2.6+i*.1,3.2+i*.1));sparkle(X(-260+i*130),Y(-330-(i%2)*60),Z(14),a,'#fff6dc')}
  ctx.font=F('serif',Z(76),600,true);const s=fit(S.wish,'serif',Z(76),Z(920),600,true);
  const n=lines(S.wish,X(0),Y(240),s,F('serif',s,600,true),T.ink,seg(lt,.9,1.8),Z(920),1.1);
  rise(S.wishNote,X(0),Y(240)+n*s*1.1+Z(40),Z(38),F('sans',Z(38),500),T.mute,seg(lt,1.8,2.5));
})}

function drawStamp(T,lt,dur){
  // camera shake on impact
  const imp=seg(lt,1.05,1.5);const sh=imp>0&&imp<1?(1-imp)*Z(14):0;ctx.save();ctx.translate(Math.sin(lt*90)*sh,Math.cos(lt*77)*sh);
  sceneWrap(lt,dur,()=>{
  rise('Santa’s final decision:',X(0),Y(-400),Z(62),F('serif',Z(62),500,true),T.ink,seg(lt,.1,.9));
  const sp=seg(lt,.8,1.05);if(sp>0){const k=1+(1-eInCubic(sp))*1.6;ctx.save();ctx.translate(X(0),Y(20));ctx.scale(k,k);ctx.rotate(-.18);ctx.globalAlpha*=clamp(sp*2);
    const R=Z(270);ctx.strokeStyle=T.stamp;ctx.fillStyle=T.stamp;ctx.lineWidth=Z(14);ctx.beginPath();ctx.arc(0,0,R,0,6.29);ctx.stroke();ctx.lineWidth=Z(5);ctx.beginPath();ctx.arc(0,0,R-Z(26),0,6.29);ctx.stroke();
    // ring text
    const ring=`  NICE LIST  ★  ${THIS_YEAR}  ★  NORTH POLE  ★`;ctx.font=F('caps',Z(36),700);const tot=[...ring].length;
    [...ring].forEach((c,i)=>{ctx.save();ctx.rotate(i/tot*6.283);ctx.translate(0,-R+Z(64));ctx.textAlign='center';ctx.fillText(c,0,0);ctx.restore()});
    ctx.fillRect(-R*1.12,-Z(62),R*2.24,Z(124));
    ctx.fillStyle=T.bg2;ctx.font=F('caps',Z(92),700);ctx.textAlign='center';ctx.textBaseline='middle';const s=Math.min(1,(R*2.1)/ctx.measureText('APPROVED').width);ctx.save();ctx.scale(s,1);ctx.fillText('APPROVED',0,Z(6));ctx.restore();
    // worn ink speckles
    const r=rng(44);ctx.fillStyle=T.bg;const ga=ctx.globalAlpha;for(let i=0;i<120;i++){const an=r()*6.283,rr=r()*R*1.1;ctx.globalAlpha=ga*.5;ctx.beginPath();ctx.arc(Math.cos(an)*rr,Math.sin(an)*rr,Z(1+r()*4),0,6.29);ctx.fill()}
    ctx.restore()}
  // flash ring
  if(imp>0&&imp<1){ctx.save();ctx.globalAlpha*=(1-imp)*.6;ctx.strokeStyle='#fff';ctx.lineWidth=Z(6)*(1-imp);ctx.beginPath();ctx.arc(X(0),Y(20),Z(300)+imp*Z(260),0,6.29);ctx.stroke();ctx.restore()}
  const n=nm();const s=fit(n,'script',Z(150),Z(860),400);const y=Y(450);
  const nib=wipe(n,X(0),y,s,F('script',s,400),goldFill(T,y,s),seg(lt,1.6,2.8));if(nib!=null)trail(nib,y-s*.35,lt,5,'#fff6dc');
  });ctx.restore();
}

function reindeer(x,y,s,ph){ctx.save();ctx.translate(x,y);const leg=Math.sin(ph)*.5;
  ctx.beginPath();ctx.ellipse(0,0,s*.5,s*.2,-.08,0,6.29);ctx.fill(); // body
  ctx.beginPath();ctx.moveTo(-s*.38,-s*.06);ctx.lineTo(-s*.62,-s*.42);ctx.lineTo(-s*.5,-s*.48);ctx.lineTo(-s*.26,-s*.12);ctx.fill(); // neck
  ctx.beginPath();ctx.ellipse(-s*.66,-s*.46,s*.16,s*.08,-.3,0,6.29);ctx.fill(); // head
  ctx.lineWidth=s*.05;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-s*.58,-s*.52);ctx.lineTo(-s*.5,-s*.78);ctx.lineTo(-s*.4,-s*.86);ctx.moveTo(-s*.52,-s*.7);ctx.lineTo(-s*.62,-s*.8);
  ctx.moveTo(-s*.5,-s*.78);ctx.lineTo(-s*.56,-s*.92);ctx.stroke(); // antlers
  ctx.lineWidth=s*.07;ctx.beginPath();
  ctx.moveTo(-s*.3,s*.1);ctx.lineTo(-s*.55+leg*s*.1,s*.32);ctx.moveTo(-s*.2,s*.12);ctx.lineTo(-s*.45-leg*s*.1,s*.38);
  ctx.moveTo(s*.3,s*.1);ctx.lineTo(s*.55-leg*s*.1,s*.3);ctx.moveTo(s*.22,s*.12);ctx.lineTo(s*.48+leg*s*.12,s*.36);ctx.stroke();
  ctx.beginPath();ctx.moveTo(s*.48,-s*.05);ctx.lineTo(s*.6,-s*.14);ctx.lineTo(s*.52,0);ctx.fill();ctx.restore()}
function sleigh(x,y,s,t,col){ctx.save();ctx.translate(x,y);ctx.fillStyle=col;ctx.strokeStyle=col;
  // reindeer team leading to the left
  for(let i=0;i<4;i++){const rx=-s*(1.25+i*.95),ry=-s*(.12+i*.1)+Math.sin(t*6+i)*s*.04;reindeer(rx,ry,s*.8,t*9+i*1.3)}
  ctx.lineWidth=s*.03;ctx.beginPath();ctx.moveTo(-s*.4,-s*.05);ctx.lineTo(-s*1.1,-s*.18);ctx.stroke();
  // sleigh body
  ctx.beginPath();ctx.moveTo(-s*.5,-s*.05);ctx.quadraticCurveTo(-s*.55,s*.25,-s*.2,s*.28);ctx.lineTo(s*.55,s*.28);ctx.quadraticCurveTo(s*.75,s*.2,s*.7,-s*.35);ctx.lineTo(s*.45,-s*.3);ctx.lineTo(s*.4,-s*.02);ctx.closePath();ctx.fill();
  // runner
  ctx.lineWidth=s*.045;ctx.beginPath();ctx.moveTo(s*.75,s*.42);ctx.lineTo(-s*.5,s*.42);ctx.quadraticCurveTo(-s*.78,s*.42,-s*.72,s*.2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(-s*.2,s*.28);ctx.lineTo(-s*.2,s*.42);ctx.moveTo(s*.4,s*.28);ctx.lineTo(s*.4,s*.42);ctx.stroke();
  // sack and driver
  ctx.beginPath();ctx.ellipse(s*.45,-s*.38,s*.22,s*.26,.2,0,6.29);ctx.fill();
  ctx.beginPath();ctx.ellipse(s*.02,-s*.22,s*.2,s*.24,0,0,6.29);ctx.fill();ctx.beginPath();ctx.arc(-s*.02,-s*.52,s*.13,0,6.29);ctx.fill();
  ctx.beginPath();ctx.moveTo(-s*.15,-s*.58);ctx.quadraticCurveTo(0,-s*.95,s*.2,-s*.72);ctx.lineTo(s*.12,-s*.6);ctx.closePath();ctx.fill();ctx.beginPath();ctx.arc(s*.22,-s*.72,s*.05,0,6.29);ctx.fill();
  ctx.restore()}
function drawFinale(T,lt,dur){
  // moon + sleigh behind the text
  const mx=X(250),my=Y(-400),mr=Z(170);const ma=clamp(seg(lt,0,.8));
  ctx.save();ctx.globalAlpha*=ma*(1-exitK(lt,dur));const mg=ctx.createRadialGradient(mx,my,mr*.6,mx,my,mr*2.4);mg.addColorStop(0,'rgba(255,248,225,.35)');mg.addColorStop(1,'rgba(255,248,225,0)');ctx.fillStyle=mg;ctx.beginPath();ctx.arc(mx,my,mr*2.4,0,6.29);ctx.fill();
  const g=ctx.createRadialGradient(mx-mr*.3,my-mr*.3,mr*.1,mx,my,mr);g.addColorStop(0,'#fffaf0');g.addColorStop(1,'#f1e3c2');ctx.fillStyle=g;ctx.beginPath();ctx.arc(mx,my,mr,0,6.29);ctx.fill();
  ctx.fillStyle='rgba(200,180,140,.25)';[[-.3,.2,.18],[.25,-.25,.12],[.3,.35,.09]].forEach(([a,b,c])=>{ctx.beginPath();ctx.arc(mx+a*mr,my+b*mr,c*mr,0,6.29);ctx.fill()});
  const sp=seg(lt,.2,4.2);if(sp>0&&sp<1){const sx=W+Z(500)-(W+Z(1400))*eInOut(sp)*1.0;const sy=my+Z(60)-Math.sin(sp*Math.PI)*Z(110);sleigh(sx,sy,Z(110),lt,'#120b08');
    for(let i=0;i<16;i++){const tx=sx+Z(90)+i*Z(26),ty=sy+Z(40)+Math.sin(i*.8+lt*10)*Z(8)+i*Z(2);sparkle(tx,ty,Z(5+((i*7)%5)*2),(1-i/16)*.9,'#fff3c8')}}
  ctx.restore();
  sceneWrap(lt,dur,()=>{
    rise('See you on Christmas Eve,',X(0),Y(-60),Z(64),F('serif',Z(64),500,true),T.ink,seg(lt,1.0,1.9));
    const n=nm()+'!';const s=fit(n,'script',Z(210),Z(900),400);const y=Y(150);
    const nib=wipe(n,X(0),y,s,F('script',s,400),goldFill(T,y,s),seg(lt,1.6,3.0));if(nib!=null)trail(nib,y-s*.35,lt,21,'#fff6dc');
    const msg=(S.message||'').trim();let yy=Y(270);
    if(msg){ctx.save();ctx.font=F('sans',Z(40),500);const ls=wrap(msg,Z(860)).slice(0,3);ctx.restore();ls.forEach((l,i)=>rise(l,X(0),yy+i*Z(54),Z(40),F('sans',Z(40),500),T.mute,seg(lt,3.0+i*.12,3.8+i*.12)));yy+=ls.length*Z(54)}
    const so=(S.signoff||'').trim();if(so){const s2=fit(so,'script',Z(110),Z(800),400);const y2=yy+Z(110);wipe(so,X(0),y2,s2,F('script',s2,400),T.ink,seg(lt,3.8,5.0));yy=y2}
    if(S.sleeps)track(sleepsText(),X(0),yy+Z(110),Z(32),T.gold,seg(lt,5.0,5.9));
  });
}

function watermark(){
  const s=Z(26);ctx.save();ctx.font=`600 ${Math.round(s)}px "Inter Tight",system-ui,sans-serif`;const txt='Made free at Northcut · Nice List Video';const w=ctx.measureText(txt).width+Z(44),h=s*2;
  const x=(W-w)/2,y=H-Z(44)-h;ctx.globalAlpha=.9;ctx.fillStyle='rgba(0,0,0,.5)';roundRect(x,y,w,h,h/2);ctx.fill();
  ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(txt,W/2,y+h/2+1);ctx.restore();
}
const DRAW={intro:drawIntro,book:drawBook,deeds:drawDeeds,photo:drawPhoto,wish:drawWish,stamp:drawStamp,finale:drawFinale};
function render(t,opts={}){
  const T=THEMES[S.theme]||THEMES.classic;
  background(T,t);snow(t,false);
  let si=TL.scenes.findIndex(s=>t>=s.start&&t<s.start+s.dur);if(si<0)si=TL.scenes.length-1;
  const sc=TL.scenes[si];const lt=t-sc.start;
  if(sc.type==='intro')hills(T,t,1-exitK(lt,sc.dur));else if(sc.type==='finale')hills(T,t,clamp(seg(lt,0,.8)));
  DRAW[sc.type](T,lt,sc.dur,sc);
  snow(t,true);grainOverlay(t);
  if(t<.35){ctx.save();ctx.globalAlpha=1-t/.35;ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.restore()}
  if(opts.watermark)watermark();
}

// ====== Certificate (HD) ======
function certificate(){
  const T=THEMES[S.theme]||THEMES.classic;const c=document.createElement('canvas');c.width=2480;c.height=1754;
  const saved=[ctx,W,H,K,V];ctx=c.getContext('2d');W=c.width;H=c.height;K=Math.min(W/1080,H/1500)*1.25;V=1;
  ctx.fillStyle='#fbf5e6';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle=T.stamp;ctx.lineWidth=18;ctx.strokeRect(70,70,W-140,H-140);ctx.strokeStyle=T.gold==='#ffffff'?'#c9a24a':T.gold;ctx.lineWidth=6;ctx.strokeRect(110,110,W-220,H-220);
  ctx.textAlign='center';ctx.fillStyle='#7a1622';ctx.font=F('caps',Z(64),700);ctx.fillText('Official Nice List Certificate',W/2,H*.2);
  ctx.font=F('serif',Z(44),500,true);ctx.fillStyle='#5b4630';ctx.fillText('This certifies that',W/2,H*.32);
  const n=nm();const s=fit(n,'script',Z(240),W*.7,400);ctx.font=F('script',s,400);ctx.fillStyle='#2a2160';ctx.fillText(n,W/2,H*.5);
  ctx.font=F('serif',Z(44),500,true);ctx.fillStyle='#5b4630';ctx.fillText(`has been very nice this year and is on Santa’s Nice List for Christmas ${THIS_YEAR}.`,W/2,H*.62);
  const sub=subLine();if(sub){ctx.font=F('caps',Z(30),700);ctx.fillStyle='#8a6e4a';ctx.fillText(sub.toUpperCase(),W/2,H*.69)}
  ctx.font=F('script',Z(120),400);ctx.fillStyle='#2a2160';ctx.fillText('Santa',W*.72,H*.84);ctx.strokeStyle='#8a6e4a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W*.6,H*.86);ctx.lineTo(W*.84,H*.86);ctx.stroke();
  ctx.font=F('caps',Z(26),700);ctx.fillStyle='#8a6e4a';ctx.fillText('Santa Claus, North Pole',W*.72,H*.9);
  seal(T,W*.26,H*.83,Z(110),1);
  [ctx,W,H,K,V]=saved;return c;
}

// ====== Form ======
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
const FIELDS=['name','age','from','wish','wishNote','message','signoff'];
function fillForm(){
  FIELDS.forEach(k=>{const el=$(k);if(el){el.value=S[k]||'';el.oninput=()=>{S[k]=el.value;changed()}}});
  [0,1,2].forEach(i=>{const el=$('deed'+i);el.value=S.deeds[i]||'';el.oninput=()=>{S.deeds[i]=el.value;changed()}});
  renderThemes();$('format').value=S.format;$('music').value=S.music;$('pace').value=String(S.pace);$('songStart').value=S.songStart||0;$('sleeps').checked=!!S.sleeps;
  $('songRow').classList.toggle('hide',S.music!=='own');
}
function renderThemes(){
  $('themes').innerHTML=THEME_ORDER.map(k=>{const T=THEMES[k];return `<button class="sw" data-t="${k}" aria-pressed="${S.theme===k}" title="${T.name}" style="background:linear-gradient(135deg,${T.bg},${T.bg2})"><span style="background:${T.gold}"></span><em style="color:${T.ink}">${esc(T.name)}</em></button>`}).join('');
}
$('themes').addEventListener('click',e=>{const b=e.target.closest('.sw');if(!b)return;S.theme=b.dataset.t;renderThemes();changed()});
$('format').onchange=e=>{S.format=e.target.value;changed(true)};
$('pace').onchange=e=>{S.pace=+e.target.value;changed()};
$('sleeps').onchange=e=>{S.sleeps=e.target.checked;changed()};
$('music').onchange=e=>{S.music=e.target.value;$('songRow').classList.toggle('hide',S.music!=='own');if(S.music==='own'&&!songBuf)$('song').click();changed()};
$('songStart').oninput=e=>{S.songStart=Math.max(0,+e.target.value||0);save()};
function readImg(file,cb){if(!file)return;const im=new Image();im.onload=()=>cb(im);im.src=URL.createObjectURL(file)}
$('photo').onchange=e=>readImg(e.target.files[0],im=>{photoImg=im;saveImg('photo',im);$('photoClear').classList.remove('hide');changed()});
$('photoClear').onclick=()=>{photoImg=null;$('photo').value='';saveImg('photo',null);$('photoClear').classList.add('hide');changed()};
$('song').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('songMsg').textContent='Loading song…';
  try{const buf=await f.arrayBuffer();songBuf=await ac().decodeAudioData(buf);$('songMsg').textContent=`Using “${f.name}” (${Math.round(songBuf.duration)}s).`;S.music='own';$('music').value='own';$('songRow').classList.remove('hide');}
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

// ====== Audio: music box carol (traditional, public domain) + sleigh bells + cues ======
let AC=null,audioNodes=[];
function ac(){if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();return AC}
function stopAudio(){audioNodes.forEach(n=>{try{n.stop()}catch(e){}});audioNodes=[]}
const mtof=m=>440*Math.pow(2,(m-69)/12);
// "We Wish You a Merry Christmas" (traditional), [midi, beats]
const MEL=[[62,1],[67,1],[67,.5],[69,.5],[67,.5],[66,.5],[64,1],[60,1],[64,1],[69,1],[69,.5],[71,.5],[69,.5],[67,.5],[66,1],[62,1],[62,1],[71,1],[71,.5],[72,.5],[71,.5],[69,.5],[67,1],[64,1],[62,.5],[62,.5],[64,1],[69,1],[66,1],[67,3]];
const BASS=[43,43,48,50,50,47,48,43,50,43];
function noiseBuf(a){const b=a.createBuffer(1,a.sampleRate*.5,a.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
function startAudio(dest,from){
  if(S.music==='off')return;const a=ac();if(a.state==='suspended')a.resume();
  const now=a.currentTime+.05,total=TL.total,rem=total-from;if(rem<=.1)return;
  const out=a.createGain();out.connect(dest||a.destination);
  out.gain.setValueAtTime(from<.1?0:1,now);out.gain.linearRampToValueAtTime(1,now+.4);out.gain.setValueAtTime(1,now+Math.max(.5,rem-1.8));out.gain.linearRampToValueAtTime(0,now+rem);
  const nb=noiseBuf(a);
  const sfx=(kind,at)=>{
    if(kind==='chime'){[84,88,91,96].forEach((m,i)=>{const o=a.createOscillator();o.type='sine';o.frequency.value=mtof(m);const g=a.createGain();const t=at+i*.06;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.06,t+.005);g.gain.exponentialRampToValueAtTime(.0005,t+1.4);o.connect(g);g.connect(out);o.start(t);o.stop(t+1.5);audioNodes.push(o)})}
    else if(kind==='tick'){[88,95].forEach((m,i)=>{const o=a.createOscillator();o.type='triangle';o.frequency.value=mtof(m);const g=a.createGain();const t=at+i*.07;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07,t+.004);g.gain.exponentialRampToValueAtTime(.0005,t+.5);o.connect(g);g.connect(out);o.start(t);o.stop(t+.55);audioNodes.push(o)})}
    else if(kind==='thud'){const o=a.createOscillator();o.type='sine';o.frequency.setValueAtTime(140,at);o.frequency.exponentialRampToValueAtTime(42,at+.35);const g=a.createGain();g.gain.setValueAtTime(.5,at);g.gain.exponentialRampToValueAtTime(.001,at+.5);o.connect(g);g.connect(out);o.start(at);o.stop(at+.55);audioNodes.push(o);
      const n=a.createBufferSource();n.buffer=nb;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=900;const g2=a.createGain();g2.gain.setValueAtTime(.35,at);g2.gain.exponentialRampToValueAtTime(.001,at+.18);n.connect(f);f.connect(g2);g2.connect(out);n.start(at);n.stop(at+.2);audioNodes.push(n)}
    else if(kind==='scribble'){const n=a.createBufferSource();n.buffer=nb;n.loop=true;const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=3200;f.Q.value=1.2;const g=a.createGain();g.gain.setValueAtTime(0,at);
      for(let i=0;i<20;i++){const t=at+i*.1;g.gain.linearRampToValueAtTime(.025+.02*Math.sin(i*1.7),t+.05);g.gain.linearRampToValueAtTime(.005,t+.1)}g.gain.linearRampToValueAtTime(0,at+2.1);n.connect(f);f.connect(g);g.connect(out);n.start(at);n.stop(at+2.2);audioNodes.push(n)}
    else if(kind==='whoosh'||kind==='sleigh'){const L=kind==='sleigh'?3.6:.8;const n=a.createBufferSource();n.buffer=nb;n.loop=true;const f=a.createBiquadFilter();f.type='bandpass';f.Q.value=.8;f.frequency.setValueAtTime(400,at);f.frequency.exponentialRampToValueAtTime(2400,at+L*.5);f.frequency.exponentialRampToValueAtTime(600,at+L);
      const g=a.createGain();g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(kind==='sleigh'?.06:.09,at+L*.45);g.gain.linearRampToValueAtTime(0,at+L);n.connect(f);f.connect(g);g.connect(out);n.start(at);n.stop(at+L+.05);audioNodes.push(n);
      if(kind==='sleigh')for(let i=0;i<22;i++){const t=at+.2+i*.14+(i%2)*.03;const amp=Math.sin(i/22*Math.PI)*.05;bell(t,amp)}}
  };
  const bell=(t,amp)=>{const n=a.createBufferSource();n.buffer=nb;const f=a.createBiquadFilter();f.type='highpass';f.frequency.value=7000;const g=a.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.003);g.gain.exponentialRampToValueAtTime(.0003,t+.12);n.connect(f);f.connect(g);g.connect(out);n.start(t);n.stop(t+.14);audioNodes.push(n);
    [5200,6900].forEach(fr=>{const o=a.createOscillator();o.type='sine';o.frequency.value=fr;const g2=a.createGain();g2.gain.setValueAtTime(0,t);g2.gain.linearRampToValueAtTime(amp*.25,t+.002);g2.gain.exponentialRampToValueAtTime(.0002,t+.18);o.connect(g2);g2.connect(out);o.start(t);o.stop(t+.2);audioNodes.push(o)})};
  for(const c of TL.cues){const tt=c.t-from;if(tt<-.05||tt>rem-.3)continue;sfx(c.kind,now+Math.max(0,tt))}
  if(S.music==='own'&&songBuf){const s=a.createBufferSource();s.buffer=songBuf;const sg=a.createGain();sg.gain.value=.85;s.connect(sg);sg.connect(out);const off=Math.min((S.songStart||0)+from,Math.max(0,songBuf.duration-1));s.start(now,off);s.stop(now+rem+.05);audioNodes.push(s);return}
  // music box
  const comp=a.createDynamicsCompressor();comp.connect(out);
  const dl=a.createDelay();dl.delayTime.value=.33;const fb=a.createGain();fb.gain.value=.28;const wet=a.createGain();wet.gain.value=.28;dl.connect(fb);fb.connect(dl);dl.connect(wet);wet.connect(comp);
  const bpm=104,beat=60/bpm;const song=MEL.reduce((s,n)=>s+n[1],0);
  const lead=1.6; // music starts after the fade in
  for(let rep=0;rep*song*beat<total+song*beat;rep++){let bt=0;for(const [m,d] of MEL){const tt=lead+(rep*song+bt)*beat-from;bt+=d;if(tt<-.01)continue;if(tt>rem-.8)break;const at=now+tt;
    [[1,.1],[2,.03],[3.01,.012]].forEach(([h,gv])=>{const o=a.createOscillator();o.type='sine';o.frequency.value=mtof(m+12)*h;const g=a.createGain();
      g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gv,at+.005);g.gain.exponentialRampToValueAtTime(.0006,at+1.3/h+.25);o.connect(g);g.connect(comp);g.connect(dl);o.start(at);o.stop(at+1.7);audioNodes.push(o)})}}
  // bass on each bar (3/4) + soft sleigh bells on beats
  const bars=Math.ceil((total)/(beat*3))+1;
  for(let b=0;b<bars;b++){const tt=lead+(b*3-1)*beat-from;if(tt<-.01||tt>rem-.8)continue;const at=now+tt;const m=BASS[b%BASS.length];
    const o=a.createOscillator();o.type='triangle';o.frequency.value=mtof(m);const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=700;const g=a.createGain();g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.09,at+.02);g.gain.exponentialRampToValueAtTime(.001,at+beat*2.8);o.connect(f);f.connect(g);g.connect(comp);o.start(at);o.stop(at+beat*3);audioNodes.push(o)}
  for(let b=0;b*beat<total;b++){const tt=lead+b*beat-from;if(tt<-.01||tt>rem-.8)continue;bell(now+tt,b%3===0?.035:.018)}
}

// ====== Export ======
function pickMime(){
  const c=['video/mp4;codecs="avc1.640028,mp4a.40.2"','video/mp4;codecs="avc1.42E01E,mp4a.40.2"','video/mp4;codecs=avc1,mp4a.40.2','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
  for(const m of c){try{if(window.MediaRecorder&&MediaRecorder.isTypeSupported(m))return m}catch(e){}}return '';
}
function slug(s){return String(s||'video').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'video'}
function fileBase(){return `${slug(S.name)}-message-from-santa`}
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
  $('progTxt').textContent=`Done. Saved as .${ext}.`+(pro||!GUMROAD_PRODUCT_ID?'':' Want it in 1080p with no tag, plus a printable Nice List certificate? Get HD below.');
  btn.disabled=false;previewSize();tNow=TL.total;frame();
  setTimeout(()=>{$('exportProg').classList.add('hide');$('progTxt').textContent='Recording… keep this tab open and on screen.'},9000);
}
$('export').onclick=exportVideo;
$('cert').onclick=async()=>{await document.fonts.ready;const c=certificate();const blob=await new Promise(r=>c.toBlob(r,'image/png'));
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${slug(S.name)}-nice-list-certificate.png`;document.body.appendChild(a);a.click();a.remove()};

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
Promise.all(['400 100px "Great Vibes"','600 100px "Cormorant Garamond"','italic 500 100px "Cormorant Garamond"','700 100px "Cinzel"','600 100px "Inter Tight"'].map(f=>document.fonts.load(f,'Aa'))).catch(()=>{}).finally(()=>{tNow=3.6;changed(true)});
changed(true);
window.__NL={render:(t)=>render(t,{watermark:!pro}),get TL(){return TL},get S(){return S},setPro,certificate,setPhoto:im=>{photoImg=im;changed()}};
})();
