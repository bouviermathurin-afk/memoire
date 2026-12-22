"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = {
  isLoggedIn: boolean;
  lastPostAt: string | null;
};

const COOLDOWN_MS = 5 * 60 * 1000;

export default function FeedComposer({
  isLoggedIn,
  lastPostAt,
}: Props) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(
    lastPostAt
      ? new Date(lastPostAt).getTime() + COOLDOWN_MS
      : null
  );
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  const remaining = cooldownUntil
    ? Math.max(0, cooldownUntil - now)
    : 0;

  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);

  const coolingDown = remaining > 0;

  async function publishPost(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isLoggedIn) {
      router.push("/connexion");
      return;
    }

    const text = content.trim();

    if (!text || text.length > 10000 || loading || coolingDown) {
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
      setLoading(false);
      return;
    }

    const { data, error: insertError } = await supabase.rpc(
      "create_feed_post_with_cooldown",
      { p_content: text }
    );

    if (insertError) {
      setError("Impossible de publier. Réessaie.");
      setLoading(false);
      return;
    }

    const result = data as {
      ok?: boolean;
      retry_at?: string;
    } | null;

    if (!result?.ok) {
      if (result?.retry_at) {
        setCooldownUntil(new Date(result.retry_at).getTime());
        setNow(Date.now());
      }

      setError("Tu as déjà publié récemment. Attends avant de publier à nouveau.");
      setLoading(false);
      return;
    }

    setContent("");
    setCooldownUntil(Date.now() + COOLDOWN_MS);
    setNow(Date.now());
    setLoading(false);

    router.refresh();
  }

  return (
    <div className="composerDock">
      <div className="composerInner">
        {isLoggedIn ? (
          <form onSubmit={publishPost} className="composerForm">
            <div className="composerTop">
              <span className="composerLabel">
                <span className="composerDot" />
                PRENDRE LA PAROLE
              </span>

              <span className="composerCount">
                {content.length.toLocaleString("fr-FR")} / 10 000
              </span>
            </div>

            <div className="composerInputRow">
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Qu'as-tu à partager ?"
                rows={1}
                maxLength={10000}
                disabled={coolingDown || loading}
              />

              <button
                type="submit"
                disabled={
                  loading ||
                  coolingDown ||
                  !content.trim()
                }
              >
                {loading
                  ? "ENVOI..."
                  : coolingDown
                    ? "ATTENDS"
                    : "ENVOYER"}
                {!loading && !coolingDown && <span> ↗</span>}
              </button>
            </div>

            <div className="composerBottom">
              {error ? (
                <span className="composerError">{error}</span>
              ) : coolingDown ? (
                <span className="cooldownText">
                  Prochaine publication dans {minutes}:{String(seconds).padStart(2, "0")}
                </span>
              ) : (
                <span className="composerHint">
                  Entrée libre · Un nouveau post toutes les 5 minutes
                </span>
              )}
            </div>
          </form>
        ) : (
          <div className="guestComposer">
            <span>Une idée à partager ?</span>
            <Link href="/connexion">
              CONNECTE-TOI POUR ÉCRIRE →
            </Link>
          </div>
        )}
      </div>

      <style jsx>{`
        .composerDock {
          position: fixed;
          z-index: 50;
          right: 0;
          bottom: 0;
          left: 0;
          padding: 14px 20px max(14px, env(safe-area-inset-bottom));
          border-top: 1px solid #333;
          background: rgba(8, 8, 8, .97);
          backdrop-filter: blur(18px);
        }

        .composerInner {
          width: min(100%, 760px);
          margin: 0 auto;
        }

        .composerForm {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .composerTop,
        .composerBottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .composerLabel {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #ddd;
          font: 9px "DM Mono", monospace;
          letter-spacing: 1.2px;
        }

        .composerDot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #e43b36;
        }

        .composerCount,
        .composerHint,
        .cooldownText {
          color: #777;
          font: 9px "DM Mono", monospace;
        }

        .composerInputRow {
          display: flex;
          align-items: stretch;
          gap: 10px;
        }

        .composerInputRow textarea {
          flex: 1;
          min-width: 0;
          min-height: 48px;
          max-height: 110px;
          resize: vertical;
          box-sizing: border-box;
          padding: 13px 15px;
          border: 1px solid #353535;
          border-radius: 2px;
          outline: none;
          background: #151515;
          color: white;
          font: 13px Arial, sans-serif;
          line-height: 1.5;
        }

        .composerInputRow textarea:focus {
          border-color: #777;
        }

        .composerInputRow textarea::placeholder {
          color: #777;
        }

        .composerInputRow button {
          min-width: 112px;
          padding: 0 17px;
          border: 1px solid #e43b36;
          border-radius: 2px;
          background: #e43b36;
          color: white;
          font: 10px "DM Mono", monospace;
          letter-spacing: .8px;
          cursor: pointer;
        }

        .composerInputRow button:hover:not(:disabled) {
          background: #c92e2a;
        }

        .composerInputRow button:disabled {
          opacity: .45;
          cursor: not-allowed;
        }

        .composerError {
          color: #ff7770;
          font: 10px "DM Mono", monospace;
        }

        .guestComposer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          min-height: 65px;
          color: #ccc;
          font-size: 13px;
        }

        .guestComposer a {
          color: #e43b36;
          font: 10px "DM Mono", monospace;
          text-decoration: none;
        }

        @media (max-width: 550px) {
          .composerDock {
            padding-right: 12px;
            padding-left: 12px;
          }

          .composerInputRow {
            gap: 7px;
          }

          .composerInputRow button {
            min-width: 88px;
            padding: 0 10px;
            font-size: 9px;
          }

          .composerInputRow textarea {
            font-size: 12px;
          }

          .composerHint,
          .cooldownText,
          .composerError {
            font-size: 8px;
          }
        }
      `}</style>
    </div>
  );
}
