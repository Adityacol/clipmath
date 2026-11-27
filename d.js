(P)=>Promise.race([(async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));await sl(1500);
const strip=h=>h.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;|&amp;/g,' ').replace(/&#8211;|&ndash;/g,'-').replace(/\s+/g,' ');
let html=document.documentElement.outerHTML;let txt=document.body?document.body.innerText.replace(/\s+/g,' '):'';
const srcs=[...document.querySelectorAll('script[src],iframe[src]')].map(e=>e.src).join(' ');
let extra='';const tried=[];
for(const p of ['/contact-us','/contact','/hours','/about-us','/about','/staff','/meet-our-staff','/our-team']){try{const c=new AbortController();setTimeout(()=>c.abort(),3000);const r=await fetch(p,{signal:c.signal});if(r.ok&&r.url.startsWith(location.origin)){const h=await r.text();if(h.length>500){extra+=' '+strip(h);tried.push(p)}}}catch(e){}if(tried.length>=3)break}
const all=(txt+' '+extra);const low=(html+' '+srcs).toLowerCase();
const vend=['carchat24','gubagoo','podium','activengage','contactatonce','livechat','drift.com','intercom','tawk.to','carnow','liveperson','olark','zopim','zendesk','apexchat','smartchat','impel','fullpath','matador','tidio','crisp.chat','kenect','birdeye','chatbot','autoleadstar','strollid','dealerai','sms-widget','textus','signpost','webchat','chat-widget','chatwidget','leadconnector','msgsndr','hubspot'].filter(v=>low.includes(v));
const textUs=/text us|text-us|txt us|textus|href="sms:/i.test(html+extra);
const sun=/sun(day)?\.?\s*[:\-–]?\s*closed/i.test(all);
const sat=/sat(urday)?\.?\s*[:\-–]?\s*closed/i.test(all);
const closes=[];const re=/(\d{1,2})(?::\d{2})?\s*(?:am|a\.m\.)?\s*(?:-|–|to)\s*(\d{1,2})(?::(\d{2}))?\s*(?:pm|p\.m\.)/gi;let m;while((m=re.exec(all))&&closes.length<20)closes.push(+m[2]+(m[3]?+m[3]/60:0));
const hm=all.match(/((mon|monday)[\s\S]{0,140}?(pm|closed))/i);
const telA=[...document.querySelectorAll('a[href^="tel:"]')].map(a=>a.getAttribute('href').replace(/\D/g,'').slice(-10));
const tels=[...new Set(telA.concat((all.match(/\(?\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4}/g)||[]).map(x=>x.replace(/\D/g,''))))].filter(x=>x.length>=10).slice(0,4);
const lowAll=(all+' '+document.title).toLowerCase();
const toks=P.tok.filter(t=>lowAll.includes(t));
const streetOk=P.num?all.includes(P.num):null;
const staff=[];const sr=/([A-Z][a-z]+ [A-Z][a-zA-Z'\-]+)\s*[,\-–|]?\s*(Owner|Co-Owner|President|General Manager|General Sales Manager|Dealer Principal)\b/g;while((m=sr.exec(all))&&staff.length<4){const s=m[1]+' - '+m[2];if(!staff.includes(s))staff.push(s)}
const sr2=/(Owner|President|General Manager|Dealer Principal)\s*[:\-–,]?\s*([A-Z][a-z]+ [A-Z][a-zA-Z'\-]+)/g;while((m=sr2.exec(all))&&staff.length<6){const s=m[2]+' - '+m[1];if(!staff.includes(s))staff.push(s)}
const newCar=/\bnew (vehicles|inventory|cars)\b/i.test(txt.slice(0,3000));
return JSON.stringify({i:P.i,u:location.href.slice(0,70),t:document.title.slice(0,60),len:html.length,tok:toks.length+'/'+P.tok.length,st:streetOk,v:vend,tx:textUs,sun,sat,cl:closes.length?Math.max(...closes):null,h:hm?hm[1].slice(0,110):'',tel:tels,staff,nc:newCar,pg:tried.length})})(),new Promise(r=>setTimeout(r,25000,JSON.stringify({i:P.i,to:1,u:location.href.slice(0,60)})))]).catch(e=>JSON.stringify({i:P.i,err:String(e).slice(0,60),u:location.href.slice(0,60)}))
