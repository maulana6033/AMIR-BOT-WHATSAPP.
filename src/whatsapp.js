export async function sendText(to,body){
 const token=process.env.WHATSAPP_TOKEN,id=process.env.PHONE_NUMBER_ID;
 if(!token||!id){console.error("Konfigurasi WhatsApp belum lengkap");return}
 const v=process.env.GRAPH_API_VERSION||"v22.0";
 const res=await fetch(`https://graph.facebook.com/${v}/${id}/messages`,{method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify({messaging_product:"whatsapp",to,type:"text",text:{preview_url:false,body:String(body).slice(0,4000)}})});
 const data=await res.json();if(!res.ok)console.error("WhatsApp API",res.status,data);return data;
}
