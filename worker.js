const enc=new TextEncoder();
const recent=new Map();
const reply=async(env,to,body)=>{
 if(!env.WHATSAPP_TOKEN||!env.PHONE_NUMBER_ID)return;
 const r=await fetch("https://graph.facebook.com/"+(env.GRAPH_API_VERSION||"v22.0")+"/"+env.PHONE_NUMBER_ID+"/messages",{method:"POST",headers:{Authorization:"Bearer "+env.WHATSAPP_TOKEN,"content-type":"application/json"},body:JSON.stringify({messaging_product:"whatsapp",to,type:"text",text:{preview_url:false,body:String(body).slice(0,4000)}})});
 if(!r.ok)console.error("WhatsApp API",r.status,await r.text());
};
const menu="🤖 AMIR BOT\n.menu — menu perintah\n.ping — tes bot\n.info — info bot\n.hitung 10*5 — kalkulator\n.ai pertanyaan — AI opsional\n.translate teks — terjemahan AI opsional\n.waktu — waktu Jakarta\n\nKirim .menu kapan saja.";
function calc(s){
 if(!/^[0-9\s()+*/%.+-]{1,70}$/.test(s))throw Error("Gunakan angka dan operator saja.");
 const t=s.match(/\d+(?:\.\d+)?|[()+*/%+-]/g)||[];if(t.join("")!==s.replace(/\s/g,""))throw Error("Format salah.");let i=0;
 function atom(){const x=t[i++];if(x==="("){const n=sum();if(t[i++]!==")")throw Error("Kurung tidak lengkap");return n;}if(x==="-")return-atom();if(x==="+")return atom();const n=Number(x);if(!Number.isFinite(n))throw Error("Angka salah");return n;}
 function term(){let n=atom();while(["*","/","%"].includes(t[i])){const o=t[i++],b=atom();if((o==="/"||o==="%")&&b===0)throw Error("Tidak bisa dibagi nol");n=o==="*"?n*b:o==="/"?n/b:n%b;}return n;}
 function sum(){let n=term();while(t[i]==="+"||t[i]==="-"){const o=t[i++],b=term();n=o==="+"?n+b:n-b;}return n;}
 const n=sum();if(i!==t.length||!Number.isFinite(n))throw Error("Hitungan tidak valid");return n;
}
async function ai(env,prompt,translate=false){
 if(!env.OPENAI_API_KEY)return"Fitur AI belum dikonfigurasi admin.";
 const r=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{Authorization:"Bearer "+env.OPENAI_API_KEY,"content-type":"application/json"},body:JSON.stringify({model:env.OPENAI_MODEL||"gpt-4o-mini",messages:[{role:"system",content:translate?"Terjemahkan teks. Jika Indonesia terjemahkan ke Inggris, selain itu ke Indonesia. Berikan hasil saja.":"Kamu asisten AMIR BOT yang ramah, ringkas, akurat dan aman."},{role:"user",content:prompt.slice(0,2500)}],max_tokens:450})});
 const d=await r.json();return r.ok?(d.choices?.[0]?.message?.content||"Tidak ada jawaban."):"Layanan AI sedang bermasalah.";
}
async function handle(m,c,env){
 if(!m?.from)return;const from=m.from;
 if(m.type!=="text"){await reply(env,from,"Saat ini bot menerima pesan teks. Ketik .menu.");return;}
 const text=(m.text?.body||"").trim();if(!text)return;
 const now=Date.now();if(now-(recent.get(from)||0)<1000)return;recent.set(from,now);
 const who=c?.profile?.name||"teman",parts=text.split(/\s+/),cmd=(parts.shift()||"").toLowerCase(),arg=parts.join(" ");let out;
 if(!text.startsWith(".")){if(/^(hai|halo|hi|assalamualaikum|p)$/i.test(text))out="Halo "+who+"! Ketik .menu untuk fitur.";else return;}
 else switch(cmd){
  case".menu":case".help":case".bantuan":out=menu;break;
  case".ping":out="🏓 Pong! AMIR BOT aktif.";break;
  case".info":out="🤖 AMIR BOT\nWhatsApp Cloud API\nKetik .menu untuk perintah.";break;
  case".waktu":out=new Date().toLocaleString("id-ID",{timeZone:"Asia/Jakarta",dateStyle:"full",timeStyle:"medium"})+" WIB";break;
  case".hitung":case".calc":try{out="🧮 Hasil: "+calc(arg);}catch(e){out="Contoh: .hitung (12+5)*2\n"+e.message;}break;
  case".ai":out=arg?await ai(env,arg):"Contoh: .ai Jelaskan fotosintesis";break;
  case".translate":out=arg?await ai(env,arg,true):"Contoh: .translate Good morning";break;
  default:out="Perintah tidak dikenal. Ketik .menu.";
 }
 if(out)await reply(env,from,out);
}
async function process(payload,env){
 for(const e of payload.entry||[])for(const ch of e.changes||[]){if(ch.field!=="messages")continue;const v=ch.value||{};for(const m of v.messages||[]){try{const c=(v.contacts||[]).find(x=>x.wa_id===m.from);await handle(m,c,env);}catch(err){console.error(err);}}}
}
async function signature(raw,header,secret){
 if(!header?.startsWith("sha256="))return false;const hex=header.slice(7);if(!/^[0-9a-f]{64}$/i.test(hex))return false;
 const sig=new Uint8Array(hex.match(/.{2}/g).map(x=>parseInt(x,16)));
 const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
 return crypto.subtle.verify("HMAC",key,sig,raw);
}
export default{async fetch(request,env,ctx){
 const u=new URL(request.url);
 if(request.method==="GET"&&["/","/health","/healthz"].includes(u.pathname)){const missing=["WHATSAPP_TOKEN","PHONE_NUMBER_ID","VERIFY_TOKEN","APP_SECRET"].filter(k=>!env[k]);return new Response(JSON.stringify({ok:true,service:"AMIR BOT WHATSAPP",configured:!missing.length,missing}),{headers:{"content-type":"application/json"}});}
 if(u.pathname==="/webhook"&&request.method==="GET"){if(u.searchParams.get("hub.mode")==="subscribe"&&env.VERIFY_TOKEN&&u.searchParams.get("hub.verify_token")===env.VERIFY_TOKEN)return new Response(u.searchParams.get("hub.challenge")||"");return new Response("Forbidden",{status:403});}
 if(u.pathname==="/webhook"&&request.method==="POST"){if(!env.APP_SECRET)return new Response("Webhook security is not configured",{status:503});const raw=await request.arrayBuffer();if(!await signature(raw,request.headers.get("x-hub-signature-256"),env.APP_SECRET))return new Response("Invalid signature",{status:401});let data;try{data=JSON.parse(new TextDecoder().decode(raw));}catch{return new Response("Bad JSON",{status:400});}ctx.waitUntil(process(data,env));return new Response("EVENT_RECEIVED");}
 return new Response("Not found",{status:404});
}};