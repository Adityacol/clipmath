// usage: node render.js out_dir   -> writes frames f_00000.jpg (30fps, 1080x1920)
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
(async()=>{const out=process.argv[2]||'frames';fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
await p.goto('file://'+path.resolve(__dirname,'index.html'));await p.waitForFunction('window.ready');
const N=30*30;for(let i=0;i<N;i++){await p.evaluate(t=>render(t),i/30);
await p.screenshot({path:`${out}/f_${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:95});}
await b.close();})();
