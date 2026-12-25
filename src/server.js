import "dotenv/config";
import express from "express";
import crypto from "node:crypto";
import { handleIncomingMessage } from "./bot.js";
const app=express(), port=Number(process.env.PORT||3000);
app.get("/",(_q,r)=>r.send("AMIR BOT WHATSAPP aktif"));
app.get("/health",(_q,r)=>r.json({ok:true,service:"AMIR BOT WHATSAPP",configured:!!(process.env.WHATSAPP_TOKEN&&process.env.PHONE_NUMBER_ID&&process.env.VERIFY_TOKEN)}));
app.get("/webhook",(q,r)=>q.query["hub.mode"]==="subscribe"&&q.query["hub.verify_token"]===process.env.VERIFY_TOKEN?r.status(200).send(q.query["hub.challenge"]||""):r.sendStatus(403));
app.post("/webhook",express.raw({type:"application/json",limit:"2mb"}),async(q,r)=>{
 if(!Buffer.isBuffer(q.body))return r.sendStatus(400);
 const secret=process.env.APP_SECRET;
 if(secret){const sig=q.get("x-hub-signature-256")||"",expected="sha256="+crypto.createHmac("sha256",secret).update(q.body).digest("hex");const a=Buffer.from(sig),b=Buffer.from(expected);if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return r.sendStatus(401);}
 let data;try{data=JSON.parse(q.body.toString())}catch{return r.sendStatus(400)}
 r.sendStatus(200);
 for(const e of data.entry||[])for(const c of e.changes||[])if(c.field==="messages")for(const m of c.value?.messages||[])try{await handleIncomingMessage(m,(c.value.contacts||[]).find(x=>x.wa_id===m.from))}catch(err){console.error(err)}
});
app.listen(port,()=>console.log("AMIR BOT listening on",port));
