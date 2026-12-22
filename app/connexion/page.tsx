"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import TopBar from "@/components/TopBar";

export default function Connexion() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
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
    <main className="auth">
      <TopBar isLoggedIn={false} />

      <section className="authContent">
        <h1>{mode === "signup" ? "Créer un compte" : "Connexion"}</h1>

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
      </section>

      <style jsx>{`
        .auth {
          min-height: 100vh;
          box-sizing: border-box;
        }

        .authContent {
          width: min(420px, calc(100% - 40px));
          margin: 90px auto 60px;
        }

        h1 {
          margin: 0 0 35px;
          color: #eee;
          font-size: 32px;
          font-weight: 400;
        }

        form {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        input {
          width: 100%;
          box-sizing: border-box;
          padding: 15px;
          border: 1px solid #333;
          outline: none;
          background: #111;
          color: white;
          font: inherit;
        }

        input:focus {
          border-color: #e43b36;
        }

        .button {
          padding: 15px;
          border: 1px solid #e43b36;
          background: #e43b36;
          color: white;
          font: 12px "DM Mono", monospace;
          cursor: pointer;
        }

        .button:disabled {
          opacity: .5;
          cursor: wait;
        }

        .textButton {
          margin-top: 22px;
          padding: 0;
          border: 0;
          background: transparent;
          color: #aaa;
          font: 12px "DM Mono", monospace;
          cursor: pointer;
        }

        .textButton:hover {
          color: #e43b36;
        }

        .notice {
          min-height: 20px;
          margin-top: 20px;
          color: #aaa;
          font-size: 12px;
          line-height: 1.6;
        }

        @media (max-width: 600px) {
          .authContent {
            margin-top: 60px;
          }

          h1 {
            font-size: 27px;
          }
        }
      `}</style>
    </main>
  );
}
