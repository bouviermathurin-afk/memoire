
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Discussion = {
  id: string;
  user_id: string;
  title: string;
  content: string;
  category: string;
  created_at: string;
};

export default function ProfilFeed({
  discussions: initialDiscussions,
  currentUserId,
}: {
  discussions: Discussion[];
  currentUserId: string | null;
}) {
  const [discussions] = useState(initialDiscussions);
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [likedDiscussions, setLikedDiscussions] = useState<string[]>([]);
  const [likingDiscussion, setLikingDiscussion] = useState<string | null>(null);

  const categories: Record<string, string> = {
    manifestations: "Manifestations",
    "mouvements-sociaux": "Mouvements sociaux",
    temoignages: "Témoignages",
    debats: "Débats",
    actualites: "Actualités",
  };

  useEffect(() => {
    let cancelled = false;

    async function loadLikes() {
      if (discussions.length === 0) {
        setLikeCounts({});
        setLikedDiscussions([]);
        return;
      }

      const supabase = createClient();
      const discussionIds = discussions.map((discussion) => discussion.id);

      const { data, error } = await supabase
        .from("discussion_likes")
        .select("discussion_id,user_id")
        .in("discussion_id", discussionIds);

      if (cancelled) return;

      if (error) {
        console.error("Erreur chargement des likes :", error.message);
        return;
      }

      const counts: Record<string, number> = {};
      const liked: string[] = [];

      for (const like of data || []) {
        counts[like.discussion_id] =
          (counts[like.discussion_id] || 0) + 1;

        if (currentUserId && like.user_id === currentUserId) {
          liked.push(like.discussion_id);
        }
      }

      setLikeCounts(counts);
      setLikedDiscussions(liked);
    }

    loadLikes();

    return () => {
      cancelled = true;
    };
  }, [discussions, currentUserId]);

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  async function toggleLike(discussionId: string) {
    if (!currentUserId) {
      window.location.href = "/connexion";
      return;
    }

    if (likingDiscussion === discussionId) return;

    setLikingDiscussion(discussionId);

    const supabase = createClient();
    const alreadyLiked = likedDiscussions.includes(discussionId);

    if (alreadyLiked) {
      const { error } = await supabase
        .from("discussion_likes")
        .delete()
        .eq("discussion_id", discussionId)
        .eq("user_id", currentUserId);

      if (error) {
        alert("Impossible de retirer le like : " + error.message);
      } else {
        setLikedDiscussions((current) =>
          current.filter((id) => id !== discussionId)
        );

        setLikeCounts((current) => ({
          ...current,
          [discussionId]: Math.max(
            0,
            (current[discussionId] || 0) - 1
          ),
        }));
      }
    } else {
      const { error } = await supabase
        .from("discussion_likes")
        .insert({
          discussion_id: discussionId,
          user_id: currentUserId,
        });

      if (error) {
        alert("Impossible d'ajouter le like : " + error.message);
      } else {
        setLikedDiscussions((current) => [...current, discussionId]);

        setLikeCounts((current) => ({
          ...current,
          [discussionId]: (current[discussionId] || 0) + 1,
        }));
      }
    }

    setLikingDiscussion(null);
  }

  if (discussions.length === 0) {
    return (
      <div className="profileDiscussionsEmpty">
        Cet utilisateur n'a pas encore publié de discussion.

        <style jsx>{`
          .profileDiscussionsEmpty {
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
    <section className="profileDiscussions">
      <div className="profileDiscussionList">
        {discussions.map((discussion) => {
          const liked = likedDiscussions.includes(discussion.id);

          return (
            <article className="profileDiscussionCard" key={discussion.id}>
              <div className="discussionMeta">
                <span className="discussionCategory">
                  {categories[discussion.category] || discussion.category}
                </span>

                <time>{formatDate(discussion.created_at)}</time>
              </div>

              <Link
                href={`/discussions/${discussion.id}`}
                className="discussionTitle"
              >
                {discussion.title}
              </Link>

              <p className="discussionContent">
                {discussion.content.length > 280
                  ? discussion.content.slice(0, 280) + "…"
                  : discussion.content}
              </p>

              <div className="discussionFooter">
                <button
                  type="button"
                  className={`likeButton ${liked ? "liked" : ""}`}
                  onClick={() => toggleLike(discussion.id)}
                  disabled={likingDiscussion === discussion.id}
                >
                  <span>{liked ? "♥" : "♡"}</span>
                  {likeCounts[discussion.id] || 0}
                </button>

                <Link
                  href={`/discussions/${discussion.id}`}
                  className="readDiscussion"
                >
                  VOIR LA DISCUSSION →
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      <style jsx>{`
        .profileDiscussions {
          width: 100%;
        }

        .profileDiscussionList {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .profileDiscussionCard {
          padding: 24px;
          background: #111;
          border: 1px solid #292929;
          transition: border-color 0.2s ease;
        }

        .profileDiscussionCard:hover {
          border-color: #555;
        }

        .discussionMeta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          color: #888;
          font: 10px 'DM Mono', monospace;
          text-transform: uppercase;
        }

        .discussionCategory {
          color: #e43b36;
        }

        .discussionTitle {
          display: block;
          margin: 18px 0 10px;
          color: white;
          font-size: 20px;
          font-weight: 600;
          line-height: 1.4;
          text-decoration: none;
        }

        .discussionTitle:hover {
          color: #e43b36;
        }

        .discussionContent {
          margin: 0;
          color: #aaa;
          font-size: 13px;
          line-height: 1.8;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .discussionFooter {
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

        .readDiscussion {
          color: #888;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
          text-decoration: none;
        }

        .readDiscussion:hover {
          color: #e43b36;
        }

        @media (max-width: 600px) {
          .profileDiscussionCard {
            padding: 18px;
          }

          .discussionTitle {
            font-size: 17px;
          }

          .discussionFooter {
            align-items: flex-start;
          }
        }
      `}</style>
    </section>
  );
}
