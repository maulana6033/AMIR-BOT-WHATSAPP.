import {sendText} from "./whatsapp.js";
const name=process.env.BOT_NAME||"AMIR BOT";
const menu=`🤖 *${name}*\n.menu — menu perintah\n.ping — tes bot\n.info — info bot\n.hitung 10*5 — kalkulator\n.ai pertanyaan — AI opsional\n.translate teks — terjemahan AI opsional\n.waktu — waktu Jakarta\n\nKirim .menu kapan saja.`;
const last=new Map();
async function ai(prompt,translate=false){
 const key=process.env.OPENAI_API_KEY;if(!key)return "Fitur AI belum dikonfigurasi admin.";
 const r=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({model:process.env.OPENAI_MODEL||"gpt-4o-mini",messages:[{role:"system",content:translate?"Terjemahkan teks. Jika Indonesia terjemahkan ke Inggris, selain itu ke Indonesia. Berikan hasil saja.":"Kamu asisten AMIR BOT yang ramah, ringkas, akurat dan aman."},{role:"user",content:prompt.slice(0,2500)}],max_tokens:450})});
 const d=await r.json();return r.ok?(d.choices?.[0]?.message?.content||"Tidak ada jawaban."):"Layanan AI sedang bermasalah.";
}
function calc(s){
 if(!/^[\d\s()+*/%.+-]{1,70}$/.test(s))throw Error("Gunakan angka dan operator saja.");
 const t=s.match(/\d+(?:\.\d+)?|[()+*/%+-]/g)||[];if(t.join("")!==s.replace(/\s/g,""))throw Error("Format salah.");let i=0;
 function atom(){let x=t[i++];if(x==="("){let n=sum();if(t[i++]!==")")throw Error("Kurung tidak lengkap");return n}if(x==="-")return-atom();if(x==="+")return atom();let n=Number(x);if(!Number.isFinite(n))throw Error("Angka salah");return n}
 function term(){let n=atom();while(["*","/","%"].includes(t[i])){let o=t[i++],b=atom();if((o==="/"||o==="%")&&!b)throw Error("Tidak bisa dibagi nol");n=o==="*"?n*b:o==="/"?n/b:n%b}return n}
 function sum(){let n=term();while(t[i]==="+"||t[i]==="-"){let o=t[i++],b=term();n=o==="+"?n+b:n-b}return n}
 let n=sum();if(i!==t.length||!Number.isFinite(n))throw Error("Hitungan tidak valid");return n;
}
export async function handleIncomingMessage(m,contact){
 if(!m?.from)return;const from=m.from;if(m.type!=="text"){await sendText(from,"Saat ini bot menerima pesan teks. Ketik .menu.");return}
 const text=(m.text?.body||"").trim();if(!text)return;
 const now=Date.now();if(now-(last.get(from)||0)<1000)return;last.set(from,now);
 const who=contact?.profile?.name||"teman",parts=text.split(/\s+/),cmd=parts.shift().toLowerCase(),arg=parts.join(" ");
 let out;
 if(!text.startsWith(".")){if(/^(hai|halo|hi|assalamualaikum|p)$/i.test(text))out=`Halo ${who}! Ketik .menu untuk fitur.`;else return}
 else switch(cmd){
 case ".menu":case ".help":case ".bantuan":out=menu;break;
 case ".ping":out="🏓 Pong! AMIR BOT aktif.";break;
 case ".info":out=`🤖 ${name}\nWhatsApp Cloud API\nKetik .menu untuk perintah.`;break;
 case ".waktu":out=new Date().toLocaleString("id-ID",{timeZone:"Asia/Jakarta",dateStyle:"full",timeStyle:"medium"})+" WIB";break;
 case ".hitung":case ".calc":try{out="🧮 Hasil: "+calc(arg)}catch(e){out="Contoh: .hitung (12+5)*2\n"+e.message}break;
 case ".ai":out=arg?await ai(arg):"Contoh: .ai Jelaskan fotosintesis";break;
 case ".translate":out=arg?await ai(arg,true):"Contoh: .translate Good morning";break;
 default:out="Perintah tidak dikenal. Ketik .menu.";
 }
 if(out)await sendText(from,out);
}
