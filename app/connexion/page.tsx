
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Connexion() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("Connexion…");

    const s = createClient();
    const cleanUsername = username.trim().toLowerCase();

    if (!/^[a-z0-9._-]{3,24}$/.test(cleanUsername)) {
      setMessage("Le pseudo doit contenir 3 à 24 caractères : lettres, chiffres, points, tirets ou underscores.");
      return;
    }

    if (password.length < 8) {
      setMessage("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    // Adresse technique interne : aucune adresse e-mail n'est demandée.
    const email = `${cleanUsername}@memoire.example.com`;

    const result =
      mode === "signup"
        ? await s.auth.signUp({
            email,
            password,
            options: {
              data: { username: cleanUsername },
            },
          })
        : await s.auth.signInWithPassword({ email, password });

    if (result.error) {
      setMessage(
        mode === "signup"
          ? result.error.message
          : "Pseudo ou mot de passe incorrect."
      );
      return;
    }

    if (mode === "signup" && !result.data.session) {
      setMessage("Compte créé. La confirmation e-mail doit être désactivée dans Supabase pour permettre la connexion sans e-mail.");
      return;
    }

    window.location.href = "/publier";
  }

  return (
    <main className="auth">
      <a className="brand" href="/">
        MÉMOIRE<span>.</span>
      </a>

      <h1>{mode === "signup" ? "Créer un compte" : "Connexion"}</h1>

      <form onSubmit={submit}>
        <input
          required
          minLength={3}
          maxLength={24}
          placeholder="Pseudo"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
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
