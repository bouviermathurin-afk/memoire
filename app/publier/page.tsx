 "use client";
import {useState} from "react";import {createClient} from "@/lib/supabase/client";
export default function Publier(){
 const [file,setFile]=useState<File|null>(null),[caption,setCaption]=useState(""),[city,setCity]=useState(""),[msg,setMsg]=useState("");
 async function submit(e:React.FormEvent){e.preventDefault();if(!file)return;setMsg("Envoi…");const s=createClient();const {data:{user}}=await s.auth.getUser();if(!user){location.href="/connexion";return;}
 const ext=file.name.split(".").pop()||"bin",path=`${user.id}/${crypto.randomUUID()}.${ext}`;
 const up=await s.storage.from("archives").upload(path,file,{upsert:false});if(up.error){setMsg(up.error.message);return;}
 const {data:{publicUrl}}=s.storage.from("archives").getPublicUrl(path);
 const ins=await s.from("posts").insert({user_id:user.id,media_url:publicUrl,media_type:file.type.startsWith("video")?"video":"image",caption:caption||null,city:city||null});
 setMsg(ins.error?ins.error.message:"Publication envoyée.");if(!ins.error){setFile(null);setCaption("");setCity("");}
 }
 return <main className="auth"><a className="brand" href="/">MÉMOIRE<span>.</span></a><h1>Publier</h1><form onSubmit={submit}><input type="file" accept="image/*,video/*" required onChange={e=>setFile(e.target.files?.[0]||null)}/><input placeholder="Ville (facultatif)" value={city} onChange={e=>setCity(e.target.value)}/><textarea placeholder="Légende (facultatif)" value={caption} onChange={e=>setCaption(e.target.value)}/><button className="button">ENVOYER</button></form><p className="notice">{msg}</p></main>
}