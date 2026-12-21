
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function NouveauForumPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function createForum(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    const cleanName = name.trim();
    const cleanDescription = description.trim();

    if (cleanName.length < 3 || cleanName.length > 100) {
      setError("Le nom doit contenir entre 3 et 100 caractères.");
      return;
    }

    if (cleanDescription.length > 1000) {
      setError("La description ne doit pas dépasser 1000 caractères.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        setError("Erreur de connexion : " + authError.message);
        setLoading(false);
        return;
      }

      if (!user) {
        setError("Tu dois être connecté pour créer un forum.");
        setLoading(false);
        router.push("/connexion");
        return;
      }

      const { data: forum, error: insertError } = await supabase
        .from("forums")
        .insert({
          name: cleanName,
          description: cleanDescription,
          created_by: user.id,
        })
        .select("id")
        .single();

      if (insertError) {
        console.error("Erreur Supabase création forum :", insertError);
        setError(
          `Erreur Supabase (${insertError.code || "inconnue"}) : ${insertError.message}`
        );
        setLoading(false);
        return;
      }

      if (!forum) {
        setError("Le forum n'a pas été créé. Aucune donnée retournée.");
        setLoading(false);
        return;
      }

      router.push(`/discussions/forum/${forum.id}`);
      router.refresh();
    } catch (err) {
      console.error("Erreur inattendue :", err);
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur inattendue est survenue."
      );
      setLoading(false);
    }
  }

  return (
    <main className="newForumPage">
      <header className="top">
        <Link className="brand" href="/">
          TRIBUNE<span>.</span>
        </Link>

        <nav>
          <Link href="/">ACCUEIL</Link>
          <Link href="/discussions">DISCUSSIONS</Link>
          <Link href="/fil">FIL</Link>
          <Link href="/compte">MON COMPTE</Link>
        </nav>
      </header>

      <section className="newForumContent">
        <Link href="/discussions" className="backLink">
          ← RETOUR AUX FORUMS
        </Link>

        <p className="eyebrow">ESPACE COLLECTIF</p>
        <h1>Créer un forum<span>.</span></h1>

        <p className="introText">
          Ouvre un espace pour rassembler des membres et échanger autour d'un sujet.
        </p>

        <form onSubmit={createForum}>
          <label htmlFor="forumName">NOM DU FORUM</label>

          <input
            id="forumName"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ex. Mobilisations citoyennes"
            minLength={3}
            maxLength={100}
            required
          />

          <label htmlFor="forumDescription">DESCRIPTION</label>

          <textarea
            id="forumDescription"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Présente l'objectif de cet espace..."
            maxLength={1000}
            rows={6}
          />

          <div className="characterCount">
            {description.length}/1000
          </div>

          {error && <p className="formError">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "CRÉATION..." : "CRÉER LE FORUM →"}
          </button>
        </form>
      </section>

      <style jsx>{`
        .newForumPage {
          min-height: 100vh;
          color: white;
          background: transparent;
        }

        .newForumContent {
          width: min(100% - 40px, 680px);
          margin: 0 auto;
          padding: 65px 0 100px;
        }

        .backLink {
          display: inline-block;
          margin-bottom: 65px;
          color: #999;
          text-decoration: none;
          font: 11px "DM Mono", monospace;
        }

        .backLink:hover {
          color: white;
        }

        h1 {
          margin: 15px 0;
          font-size: clamp(42px, 8vw, 75px);
          line-height: 1;
          letter-spacing: -4px;
        }

        h1 span,
        .brand span {
          color: #e43b36;
        }

        .introText {
          margin-bottom: 40px;
          color: #999;
          line-height: 1.8;
        }

        form {
          display: flex;
          flex-direction: column;
          gap: 13px;
        }

        label {
          margin-top: 15px;
          color: #aaa;
          font: 11px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        input,
        textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 16px;
          border: 1px solid #333;
          border-radius: 0;
          outline: none;
          background: #111;
          color: white;
          font: inherit;
        }

        input:focus,
        textarea:focus {
          border-color: #e43b36;
        }

        textarea {
          resize: vertical;
          line-height: 1.7;
        }

        .characterCount {
          color: #777;
          text-align: right;
          font: 10px "DM Mono", monospace;
        }

        button {
          margin-top: 20px;
          padding: 17px;
          border: 1px solid #e43b36;
          background: #e43b36;
          color: white;
          font: 11px "DM Mono", monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        button:hover {
          background: #c92f2a;
        }

        button:disabled {
          opacity: .6;
          cursor: wait;
        }

        .formError {
          padding: 12px;
          border: 1px solid #71312e;
          background: #241211;
          color: #ff918b;
          font-size: 13px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }
      `}</style>
    </main>
  );
}
