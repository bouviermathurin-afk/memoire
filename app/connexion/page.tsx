
"use client";

import { useState } from "react";
import TopBar from "@/components/TopBar";

export default function Connexion() {
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setMessage("Chargement…");

    const cleanUsername = username.trim().toLowerCase();

    if (!/^[a-z0-9._]{3,20}$/.test(cleanUsername)) {
      setMessage(
        "Le pseudo doit contenir entre 3 et 20 caractères : lettres minuscules, chiffres, points ou tirets bas."
      );
      setLoading(false);
      return;
    }

    if (password.length < 8 || password.length > 128) {
      setMessage("Le mot de passe doit contenir entre 8 et 128 caractères.");
      setLoading(false);
      return;
    }

    try {
      if (mode === "signup") {
        // Créer le compte.
        const signupResponse = await fetch("/api/signup", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: cleanUsername,
            password,
          }),
        });

        const signupData = await signupResponse.json();

        if (!signupResponse.ok) {
          setMessage(signupData.error || "Impossible de créer le compte.");
          setLoading(false);
          return;
        }

        // Connecter automatiquement le nouveau compte.
        setMessage("Compte créé. Connexion en cours…");

        const loginResponse = await fetch("/api/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: cleanUsername,
            password,
          }),
        });

        const loginData = await loginResponse.json();

        if (!loginResponse.ok) {
          setMessage(
            "Ton compte est créé, mais la connexion automatique a échoué. Connecte-toi avec ton pseudo et ton mot de passe."
          );
          setMode("login");
          setLoading(false);
          return;
        }

        // Rediriger vers Mon compte.
        window.location.replace("/compte");
        return;
      }

      // Connexion classique.
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: cleanUsername,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Une erreur est survenue.");
        setLoading(false);
        return;
      }

      window.location.replace("/");
    } catch {
      setMessage("Impossible de contacter le serveur. Réessaie.");
      setLoading(false);
    }
  }

  return (
    <main className="authPage">
      <TopBar isLoggedIn={false} />

      <section className="authContent">
        <h1>{mode === "login" ? "Connexion" : "Créer un compte"}</h1>

        <form onSubmit={submit}>
          <input
            required
            type="text"
            minLength={3}
            maxLength={20}
            placeholder="Ton pseudo"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
          />

          <input
            required
            minLength={8}
            maxLength={128}
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={
              mode === "signup" ? "new-password" : "current-password"
            }
          />

          <button className="button" disabled={loading}>
            {loading
              ? "CHARGEMENT..."
              : mode === "login"
                ? "SE CONNECTER"
                : "CRÉER MON COMPTE"}
          </button>
        </form>

        <button
          type="button"
          className="textButton"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setMessage("");
            setPassword("");
          }}
        >
          {mode === "login"
            ? "Pas encore de compte ? Créer un compte"
            : "Déjà inscrit·e ? Se connecter"}
        </button>

        <p className="notice">{message}</p>
      </section>

      <style jsx>{`
        .authPage {
          min-height: 100vh;
          width: 100%;
          box-sizing: border-box;
          background: #090909;
          margin: 0;
          padding: 0;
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
          letter-spacing: -1px;
          line-height: 1.2;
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
          font: 13px Manrope, Arial, sans-serif;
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
          opacity: 0.5;
          cursor: wait;
        }

        .textButton {
          margin-top: 22px;
          padding: 0;
          border: 0;
          background: transparent;
          color: #aaa;
          font: 12px "DM Mono", monospace;
          text-decoration: none;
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
          overflow-wrap: anywhere;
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
