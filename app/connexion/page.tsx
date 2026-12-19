
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Connexion() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setMessage("Chargement…");

    const supabase = createClient();

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();

    if (mode === "signup") {
      if (!/^[a-z0-9._]{3,20}$/.test(cleanUsername)) {
        setMessage(
          "Le pseudo doit contenir entre 3 et 20 caractères : lettres, chiffres, points ou tirets bas."
        );
        setLoading(false);
        return;
      }

      const { data: existingUser, error: searchError } = await supabase
        .from("profiles")
        .select("id")
        .ilike("username", cleanUsername)
        .maybeSingle();

      if (searchError) {
        setMessage("Impossible de vérifier le pseudo : " + searchError.message);
        setLoading(false);
        return;
      }

      if (existingUser) {
        setMessage("Ce pseudo est déjà utilisé. Choisis-en un autre.");
        setLoading(false);
        return;
      }

      const result = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            username: cleanUsername,
          },
        },
      });

      if (result.error) {
        setMessage(result.error.message);
        setLoading(false);
        return;
      }

      if (!result.data.user) {
        setMessage("Impossible de créer le compte.");
        setLoading(false);
        return;
      }

      if (!result.data.session) {
        setMessage(
          "Compte créé ! Consulte ta boîte mail pour confirmer ton adresse."
        );
        setLoading(false);
        return;
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .upsert(
          {
            id: result.data.user.id,
            username: cleanUsername,
          },
          {
            onConflict: "id",
          }
        );

      if (profileError) {
        setMessage(
          "Compte créé, mais le pseudo n'a pas pu être enregistré : " +
            profileError.message
        );
        setLoading(false);
        return;
      }

      window.location.href = "/";
      return;
    }

    const result = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (result.error) {
      setMessage(result.error.message);
      setLoading(false);
      return;
    }

    window.location.href = "/";
  }

  return (
    <main className="auth" style={{ minHeight: "100vh" }}>
      <header className="top">
        <a className="brand" href="/">
          MÉMOIRE<span>.</span>
        </a>

        <nav>
          <a href="/">ACCUEIL</a>
          <a href="/galerie">GALERIE</a>
          <a href="/decouvrir">DÉCOUVRIR</a>
          <a href="/connexion" className="active">CONNEXION</a>
        </nav>
      </header>

      <h1>
        {mode === "signup" ? "Créer un compte" : "Connexion"}
      </h1>

      <form onSubmit={submit}>
        {mode === "signup" && (
          <input
            required
            type="text"
            minLength={3}
            maxLength={20}
            placeholder="Choisis ton pseudo"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
          />
        )}

        <input
          required
          type="email"
          placeholder="Adresse e-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />

        <input
          required
          minLength={8}
          type="password"
          placeholder="Mot de passe (8 caractères minimum)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={
            mode === "signup" ? "new-password" : "current-password"
          }
        />

        <button className="button" disabled={loading}>
          {loading ? "CHARGEMENT..." : "CONTINUER"}
        </button>
      </form>

      <button
        type="button"
        className="textButton"
        onClick={() => {
          setMode(mode === "signup" ? "login" : "signup");
          setMessage("");
        }}
      >
        {mode === "signup"
          ? "Déjà inscrit·e ? Connexion"
          : "Créer un compte"}
      </button>

      <p className="notice">{message}</p>
    </main>
  );
}
