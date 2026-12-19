
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Connexion() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("Chargement…");

    const supabase = createClient();

    const result =
      mode === "signup"
        ? await supabase.auth.signUp({ email: email.trim(), password })
        : await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

    if (result.error) {
      setMessage(result.error.message);
      return;
    }

    if (mode === "signup" && !result.data.session) {
      setMessage("Compte créé ! Consulte ta boîte mail pour confirmer ton adresse.");
      return;
    }

    window.location.href = "/publier";
  }

  return (
    <main className="auth">
      <a className="brand" href="/">MÉMOIRE<span>.</span></a>
      <h1>{mode === "signup" ? "Créer un compte" : "Connexion"}</h1>

      <form onSubmit={submit}>
        <input
          required
          type="email"
          placeholder="Adresse e-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          required
          minLength={8}
          type="password"
          placeholder="Mot de passe (8 caractères minimum)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button className="button">CONTINUER</button>
      </form>

      <button
        className="textButton"
        onClick={() =>
          setMode(mode === "signup" ? "login" : "signup")
        }
      >
        {mode === "signup"
          ? "Déjà inscrit·e ? Connexion"
          : "Créer un compte"}
      </button>

      <p className="notice">{message}</p>
    </main>
  );
}
