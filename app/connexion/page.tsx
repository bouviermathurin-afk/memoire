 "use client";
import {useState} from "react";
import {createClient} from "@/lib/supabase/client";
export default function Connexion(){
 const [username,setUsername]=useState("");const [password,setPassword]=useState("");const [mode,setMode]=useState<"login"|"signup">("signup");const [message,setMessage]=useState("");
 async function submit(e:React.FormEvent){e.preventDefault();setMessage("Connexion…");const s=createClient();
 // Supabase password auth needs a stable email identifier. This private alias is derived from the username; no email is collected.
 const email=`${username.trim().toLowerCase()}@memoire.local`;
 const result=mode==="signup"?await s.auth.signUp({email,password,options:{data:{username:username.trim()}}}):await s.auth.signInWithPassword({email,password});
 if(result.error){setMessage(result.error.message);return;} if(mode==="signup"&&!result.data.session){setMessage("Compte créé. Désactive la confirmation e-mail dans Supabase pour ce mode pseudo + mot de passe.");return;} window.location.href="/publier";
 }
 return <main className="auth"><a className="brand" href="/">MÉMOIRE<span>.</span></a><h1>{mode==="signup"?"Créer un compte":"Connexion"}</h1><form onSubmit={submit}><input required minLength={3} maxLength={24} placeholder="Pseudo" value={username} onChange={e=>setUsername(e.target.value)}/><input required minLength={8} type="password" placeholder="Mot de passe (8 caractères minimum)" value={password} onChange={e=>setPassword(e.target.value)}/><button className="button">CONTINUER</button></form><button className="textButton" onClick={()=>setMode(mode==="signup"?"login":"signup")}>{mode==="signup"?"Déjà inscrit·e ? Connexion":"Créer un compte"}</button><p className="notice">{message}</p></main>
}