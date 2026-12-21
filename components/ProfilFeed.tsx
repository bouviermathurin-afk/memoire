
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Publication = {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
};

export default function ProfilFeed({
  publications: initialPublications,
  currentUserId,
}: {
  publications: Publication[];
  currentUserId: string | null;
}) {
  const [publications] = useState(initialPublications);
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [likedPublications, setLikedPublications] = useState<string[]>([]);
  const [likingPublication, setLikingPublication] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadLikes() {
      if (publications.length === 0) {
        setLikeCounts({});
        setLikedPublications([]);
        return;
      }

      const supabase = createClient();
      const publicationIds = publications.map((publication) => publication.id);

      const { data, error } = await supabase
        .from("feed_post_likes")
        .select("post_id,user_id")
        .in("post_id", publicationIds);

      if (cancelled) return;

      if (error) {
        console.error("Erreur chargement des likes :", error.message);
        return;
      }

      const counts: Record<string, number> = {};
      const liked: string[] = [];

      for (const like of data || []) {
        counts[like.post_id] = (counts[like.post_id] || 0) + 1;

        if (currentUserId && like.user_id === currentUserId) {
          liked.push(like.post_id);
        }
      }

      setLikeCounts(counts);
      setLikedPublications(liked);
    }

    loadLikes();

    return () => {
      cancelled = true;
    };
  }, [publications, currentUserId]);

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  async function toggleLike(publicationId: string) {
    if (!currentUserId) {
      window.location.href = "/connexion";
      return;
    }

    if (likingPublication === publicationId) return;

    setLikingPublication(publicationId);

    const supabase = createClient();
    const alreadyLiked = likedPublications.includes(publicationId);

    if (alreadyLiked) {
      const { error } = await supabase
        .from("feed_post_likes")
        .delete()
        .eq("post_id", publicationId)
        .eq("user_id", currentUserId);

      if (error) {
        alert("Impossible de retirer le like : " + error.message);
      } else {
        setLikedPublications((current) =>
          current.filter((id) => id !== publicationId)
        );

        setLikeCounts((current) => ({
          ...current,
          [publicationId]: Math.max(
            0,
            (current[publicationId] || 0) - 1
          ),
        }));
      }
    } else {
      const { error } = await supabase
        .from("feed_post_likes")
        .insert({
          post_id: publicationId,
          user_id: currentUserId,
        });

      if (error) {
        alert("Impossible d'ajouter le like : " + error.message);
      } else {
        setLikedPublications((current) => [...current, publicationId]);

        setLikeCounts((current) => ({
          ...current,
          [publicationId]: (current[publicationId] || 0) + 1,
        }));
      }
    }

    setLikingPublication(null);
  }

  if (publications.length === 0) {
    return (
      <div className="profilePublicationsEmpty">
        Cet utilisateur n'a pas encore publié de message.

        <style jsx>{`
          .profilePublicationsEmpty {
            padding: 45px 20px;
            color: #999;
            text-align: center;
            font-size: 13px;
            border: 1px solid #292929;
          }
        `}</style>
      </div>
    );
  }

  return (
    <section className="profilePublications">
      <div className="profilePublicationList">
        {publications.map((publication) => {
          const liked = likedPublications.includes(publication.id);

          return (
            <article className="profilePublicationCard" key={publication.id}>
              <div className="publicationMeta">
                <span className="publicationType">FIL</span>
                <time>{formatDate(publication.created_at)}</time>
              </div>

              <p className="publicationContent">
                {publication.content}
              </p>

              <div className="publicationFooter">
                <button
                  type="button"
                  className={`likeButton ${liked ? "liked" : ""}`}
                  onClick={() => toggleLike(publication.id)}
                  disabled={likingPublication === publication.id}
                >
                  <span>{liked ? "♥" : "♡"}</span>
                  {likeCounts[publication.id] || 0}
                </button>

                <Link href="/fil" className="readPublication">
                  VOIR DANS LE FIL →
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      <style jsx>{`
        .profilePublications {
          width: 100%;
        }

        .profilePublicationList {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .profilePublicationCard {
          padding: 24px;
          background: #111;
          border: 1px solid #292929;
          transition: border-color 0.2s ease;
        }

        .profilePublicationCard:hover {
          border-color: #555;
        }

        .publicationMeta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          color: #888;
          font: 10px 'DM Mono', monospace;
        }

        .publicationType {
          color: #e43b36;
          letter-spacing: 1px;
        }

        .publicationContent {
          margin: 18px 0 0;
          color: #ddd;
          font-size: 14px;
          line-height: 1.8;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .publicationFooter {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-top: 20px;
          padding-top: 14px;
          border-top: 1px solid #292929;
        }

        .likeButton {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 5px 0;
          border: 0;
          background: transparent;
          color: #aaa;
          font-size: 12px;
          cursor: pointer;
        }

        .likeButton span {
          font-size: 20px;
        }

        .likeButton.liked {
          color: #e43b36;
        }

        .likeButton:disabled {
          opacity: 0.5;
          cursor: wait;
        }

        .readPublication {
          color: #888;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
          text-decoration: none;
        }

        .readPublication:hover {
          color: #e43b36;
        }

        @media (max-width: 600px) {
          .profilePublicationCard {
            padding: 18px;
          }

          .publicationFooter {
            align-items: flex-start;
          }
        }
      `}</style>
    </section>
  );
}
