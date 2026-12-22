"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import TopBar from "@/components/TopBar";

export default function NouveauPostPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastPostAt, setLastPostAt] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/connexion");
        return;
      }

      setIsLoggedIn(true);

      const { data } = await supabase
        .from("feed_posts")
        .select("created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      setLastPostAt(data?.created_at ?? null);
    }

    loadUser();
  }, [router, supabase]);

  useEffect(() => {
    function updateCountdown() {
      if (!lastPostAt) {
        setRemaining(0);
        return;
      }

      const availableAt =
        new Date(lastPostAt).getTime() + 5 * 60 * 1000;

      setRemaining(
        Math.max(0, Math.ceil((availableAt - Date.now()) / 1000))
      );
    }

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [lastPostAt]);

  function formatTime(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${minutes}:${String(secs).padStart(2, "0")}`;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading || remaining > 0) return;

    const trimmedContent = content.trim();

    if (!trimmedContent) {
      setError("Écris quelque chose avant de publier.");
      return;
    }

    setLoading(true);
    setError("");

    const { data, error: publishError } = await supabase.rpc(
      "create_feed_post_with_cooldown",
      { p_content: trimmedContent }
    );

    if (publishError) {
      setError("Impossible de publier. Réessaie dans un instant.");
      setLoading(false);
      return;
    }

    const result = data as {
      ok?: boolean;
      retry_at?: string;
    };

    if (!result?.ok) {
      if (result?.retry_at) {
        setLastPostAt(
          new Date(
            new Date(result.retry_at).getTime() - 5 * 60 * 1000
          ).toISOString()
        );
      }

      setError("Tu dois attendre 5 minutes entre deux publications.");
      setLoading(false);
      return;
    }

    router.push("/fil");
    router.refresh();
  }

  return (
    <main className="newPostPage">
      <TopBar isLoggedIn={isLoggedIn} />

      <section className="newPostContent">
        <div className="pageTop">
          <Link href="/" className="backLink">
            ← RETOUR À L'ACCUEIL
          </Link>

          <p className="limitMessage">
            <span className="limitDot" />
            1 PUBLICATION TOUTES LES 5 MIN
          </p>
        </div>

        <h1>
          Publier<span>.</span>
        </h1>

        <form onSubmit={handleSubmit}>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Qu'as-tu envie de partager ?"
            maxLength={10000}
            required
          />

          <div className="formMeta">
            <span>{content.length} / 10 000</span>

            {remaining > 0 && (
              <span className="cooldown">
                PROCHAINE PUBLICATION DANS {formatTime(remaining)}
              </span>
            )}
          </div>

          {error && <p className="errorMessage">{error}</p>}

          <button
            type="submit"
            disabled={loading || remaining > 0 || !content.trim()}
          >
            {loading
              ? "PUBLICATION..."
              : remaining > 0
                ? `ATTENDS ${formatTime(remaining)}`
                : "PUBLIER"}
          </button>
        </form>
      </section>

      <footer className="newPostFooter">TRIBUNE.</footer>

      <style jsx>{`
        .newPostPage {
          min-height: 100vh;
          color: white;
          background: transparent;
        }

        .newPostContent {
          width: min(100% - 40px, 700px);
          margin: 0 auto;
          padding: 48px 0 90px;
        }

        .pageTop {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 48px;
        }

        .backLink {
          color: #e43b36;
          text-decoration: none;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          transition: color .2s;
        }

        .backLink:hover {
          color: white;
        }

        .limitMessage {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 0;
          color: #aaa;
          font: 9px "DM Mono", monospace;
          letter-spacing: .7px;
          text-align: right;
        }

        .limitDot {
          width: 6px;
          height: 6px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #e43b36;
        }

        h1 {
          margin: 0 0 30px;
          font-size: clamp(34px, 5vw, 46px);
          line-height: 1;
          letter-spacing: -2px;
        }

        h1 span {
          color: #e43b36;
        }

        form {
          width: 100%;
        }

        textarea {
          display: block;
          width: 100%;
          min-height: 220px;
          resize: vertical;
          padding: 18px;
          border: 1px solid #333;
          border-radius: 0;
          outline: none;
          background: rgba(10, 10, 10, .65);
          color: white;
          font: inherit;
          font-size: 15px;
          line-height: 1.8;
          transition: border-color .2s;
        }

        textarea:focus {
          border-color: #777;
        }

        textarea::placeholder {
          color: #777;
        }

        .formMeta {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          margin: 12px 0 22px;
          color: #777;
          font: 10px "DM Mono", monospace;
        }

        .cooldown {
          color: #e4a34a;
        }

        button {
          width: 100%;
          padding: 16px;
          border: 0;
          background: #e43b36;
          color: white;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1px;
          cursor: pointer;
          transition: background .2s;
        }

        button:hover:not(:disabled) {
          background: #c92f2a;
        }

        button:disabled {
          background: #555;
          color: #aaa;
          cursor: not-allowed;
        }

        .errorMessage {
          margin: 0 0 18px;
          color: #ff7772;
          font-size: 12px;
        }

        .newPostFooter {
          padding: 30px 20px;
          border-top: 1px solid #292929;
          background: #000;
          text-align: center;
          font-weight: 700;
        }

        @media (max-width: 550px) {
          .newPostContent {
            padding-top: 30px;
          }

          .pageTop {
            align-items: flex-start;
            flex-direction: column;
            gap: 17px;
            margin-bottom: 38px;
          }

          .limitMessage {
            text-align: left;
          }
        }
      `}</style>
    </main>
  );
}
