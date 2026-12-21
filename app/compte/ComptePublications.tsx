
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Discussion = {
  id: string;
  title: string;
  content: string;
  category: string;
  created_at: string;
};

const categories: Record<string, string> = {
  manifestations: "Manifestations",
  "mouvements-sociaux": "Mouvements sociaux",
  temoignages: "Témoignages",
  debats: "Débats",
  actualites: "Actualités",
};

export default function ComptePublications() {
  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadDiscussions() {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (cancelled) return;

      if (authError || !user) {
        window.location.href = "/connexion";
        return;
      }

      const { data, error } = await supabase
        .from("discussions")
        .select("id,title,content,category,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (error) {
        setMessage("Impossible de charger tes discussions : " + error.message);
      } else {
        setDiscussions((data || []) as Discussion[]);
      }

      setLoading(false);
    }

    loadDiscussions();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="myDiscussions">
      <div className="discussionHeading">
        <h2>MES DISCUSSIONS</h2>
        <span>{discussions.length}</span>
      </div>

      {message && <p className="discussionMessage">{message}</p>}

      {loading ? (
        <p className="muted">Chargement...</p>
      ) : discussions.length === 0 ? (
        <div className="discussionEmpty">
          <p>Tu n'as pas encore publié de discussion.</p>
          <Link href="/discussions/nouvelle">
            CRÉER UNE DISCUSSION
          </Link>
        </div>
      ) : (
        <div className="myDiscussionList">
          {discussions.map((discussion) => (
            <Link
              href={`/discussions/${discussion.id}`}
              className="myDiscussionCard"
              key={discussion.id}
            >
              <div className="myDiscussionMeta">
                <span>
                  {categories[discussion.category] || discussion.category}
                </span>
                <time>
                  {new Date(discussion.created_at).toLocaleDateString("fr-FR")}
                </time>
              </div>

              <h3>{discussion.title}</h3>

              <p>
                {discussion.content.length > 220
                  ? discussion.content.slice(0, 220) + "…"
                  : discussion.content}
              </p>

              <span className="myDiscussionLink">
                VOIR LA DISCUSSION →
              </span>
            </Link>
          ))}
        </div>
      )}

      <style jsx>{`
        .myDiscussions {
          padding: 30px 6vw 90px;
        }

        .discussionHeading {
          display: flex;
          align-items: center;
          gap: 12px;
          border-bottom: 1px solid #333;
          margin-bottom: 25px;
          padding-bottom: 15px;
        }

        .discussionHeading h2 {
          margin: 0;
          color: white;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .discussionHeading span {
          color: #777;
          font: 10px 'DM Mono', monospace;
        }

        .discussionMessage {
          color: #ddd;
          font-size: 13px;
          line-height: 1.6;
        }

        .discussionEmpty {
          padding: 45px 25px;
          border: 1px solid #292929;
          text-align: center;
        }

        .discussionEmpty p {
          color: #888;
          font-size: 14px;
          margin-bottom: 22px;
        }

        .discussionEmpty a {
          color: #e43b36;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
          text-decoration: none;
        }

        .myDiscussionList {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .myDiscussionCard {
          display: block;
          padding: 24px;
          border: 1px solid #292929;
          background: #111;
          color: white;
          text-decoration: none;
          transition: border-color 0.2s ease;
        }

        .myDiscussionCard:hover {
          border-color: #e43b36;
        }

        .myDiscussionMeta {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          color: #888;
          font: 10px 'DM Mono', monospace;
          text-transform: uppercase;
        }

        .myDiscussionCard h3 {
          margin: 18px 0 10px;
          font-size: 20px;
          font-weight: 600;
        }

        .myDiscussionCard p {
          color: #aaa;
          font-size: 13px;
          line-height: 1.8;
          white-space: pre-wrap;
        }

        .myDiscussionLink {
          display: inline-block;
          margin-top: 15px;
          color: #e43b36;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        @media (max-width: 600px) {
          .myDiscussions {
            padding: 20px 0 60px;
          }

          .myDiscussionCard {
            padding: 18px;
          }

          .myDiscussionCard h3 {
            font-size: 17px;
          }
        }
      `}</style>
    </section>
  );
}
