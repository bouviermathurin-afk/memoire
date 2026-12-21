
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function NewFeedPostPage() {
  const router = useRouter();
  const supabase = createClient();

  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function publishPost(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = content.trim();

    if (!text) {
      setError("Écris quelque chose avant de publier.");
      return;
    }

    if (text.length > 10000) {
      setError("Ton message est trop long.");
      return;
    }

    setLoading(true);
    setError("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      router.push("/connexion");
      return;
    }

    const { error: insertError } = await supabase
      .from("feed_posts")
      .insert({
        user_id: user.id,
        content: text,
      });

    if (insertError) {
      setError("Impossible de publier. Réessaie.");
      setLoading(false);
      return;
    }

    router.push("/fil");
    router.refresh();
  }

  return (
    <main className="new-post-page">
      <header className="top">
        <Link href="/" className="brand">
          TRIBUNE<span>.</span>
        </Link>

        <nav>
          <Link href="/">ACCUEIL</Link>
          <Link href="/discussions">DISCUSSIONS</Link>
          <Link href="/fil" className="active">FIL</Link>
          <Link href="/compte">MON COMPTE</Link>
        </nav>
      </header>

      <section className="composer">
        <Link href="/fil" className="back">
          ← RETOUR AU FIL
        </Link>

        <p className="eyebrow">EXPRESSION LIBRE</p>
        <h1>Prendre la parole.</h1>
        <p className="intro">
          Une idée, un témoignage, une réaction ou une question.
          Écris librement et partage-la avec la communauté.
        </p>

        <form onSubmit={publishPost}>
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Qu'as-tu à dire ?"
            maxLength={10000}
            autoFocus
          />

          <div className="form-bottom">
            <span>{content.length} / 10 000</span>

            <button type="submit" disabled={loading || !content.trim()}>
              {loading ? "PUBLICATION..." : "PUBLIER"}
            </button>
          </div>

          {error && <p className="error">{error}</p>}
        </form>
      </section>

      <style jsx>{`
        .new-post-page {
          min-height: 100vh;
          color: #f5f5f5;
        }

        .top {
          height: 72px;
          padding: 0 6vw;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #292929;
          background: rgba(9, 9, 9, 0.88);
          position: sticky;
          top: 0;
          z-index: 10;
          backdrop-filter: blur(12px);
        }

        .brand {
          color: white;
          font-size: 25px;
          font-weight: 800;
          text-decoration: none;
          letter-spacing: -1px;
        }

        .brand span {
          color: #e43b36;
        }

        nav {
          display: flex;
          gap: 25px;
        }

        nav a,
        .back {
          color: #999;
          font-size: 10px;
          letter-spacing: 1.2px;
          text-decoration: none;
          transition: color 0.2s;
        }

        nav a:hover,
        nav a.active,
        .back:hover {
          color: white;
        }

        .composer {
          width: min(760px, 88%);
          margin: 75px auto;
        }

        .back {
          display: inline-block;
          margin-bottom: 55px;
        }

        .eyebrow {
          color: #e43b36;
          font-size: 10px;
          letter-spacing: 2px;
          font-weight: 700;
        }

        h1 {
          font-size: clamp(38px, 6vw, 65px);
          letter-spacing: -3px;
          line-height: 1;
          margin: 15px 0;
        }

        .intro {
          color: #999;
          line-height: 1.7;
          max-width: 540px;
          margin-bottom: 35px;
        }

        textarea {
          display: block;
          width: 100%;
          min-height: 260px;
          resize: vertical;
          padding: 22px;
          background: #141414;
          border: 1px solid #333;
          color: white;
          font: inherit;
          font-size: 16px;
          line-height: 1.7;
          outline: none;
          box-sizing: border-box;
        }

        textarea:focus {
          border-color: #777;
        }

        textarea::placeholder {
          color: #666;
        }

        .form-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 18px;
        }

        .form-bottom span {
          color: #777;
          font-size: 11px;
          font-family: monospace;
        }

        button {
          border: 0;
          background: #e43b36;
          color: white;
          padding: 15px 28px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.5px;
          cursor: pointer;
          transition: opacity 0.2s;
        }

        button:hover {
          opacity: 0.85;
        }

        button:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .error {
          color: #ff7771;
          font-size: 13px;
          margin-top: 18px;
        }

        @media (max-width: 650px) {
          .top {
            height: auto;
            min-height: 72px;
            padding: 15px 5vw;
            align-items: flex-start;
            gap: 18px;
            flex-direction: column;
          }

          nav {
            width: 100%;
            gap: 16px;
            flex-wrap: wrap;
          }

          nav a {
            font-size: 9px;
          }

          .composer {
            margin: 45px auto;
          }

          .back {
            margin-bottom: 40px;
          }
        }
      `}</style>
    </main>
  );
}
