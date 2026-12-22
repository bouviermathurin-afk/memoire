"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import TopBar from "@/components/TopBar";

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
      <TopBar isLoggedIn={true} />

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

        .composer {
          width: min(760px, 88%);
          margin: 75px auto;
        }

        .back {
          display: inline-block;
          margin-bottom: 55px;
          color: #999;
          font-size: 10px;
          letter-spacing: 1.2px;
          text-decoration: none;
          transition: color 0.2s;
        }

        .back:hover {
          color: white;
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
