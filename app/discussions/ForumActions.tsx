
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = {
  forumId: string;
  userId: string | null;
  initialMemberCount: number;
  initialLikeCount: number;
  initiallyJoined: boolean;
  initiallyLiked: boolean;
};

export default function ForumActions({
  forumId,
  userId,
  initialMemberCount,
  initialLikeCount,
  initiallyJoined,
  initiallyLiked,
}: Props) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [memberCount, setMemberCount] = useState(initialMemberCount);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [joined, setJoined] = useState(initiallyJoined);
  const [liked, setLiked] = useState(initiallyLiked);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function toggleLike() {
    if (!userId) {
      router.push("/connexion");
      return;
    }

    if (loading) return;

    setLoading(true);
    setError("");

    if (liked) {
      const { error } = await supabase
        .from("forum_likes")
        .delete()
        .eq("forum_id", forumId)
        .eq("user_id", userId);

      if (error) {
        setError("Impossible de retirer le like.");
      } else {
        setLiked(false);
        setLikeCount((count) => Math.max(0, count - 1));
      }
    } else {
      const { error } = await supabase.from("forum_likes").insert({
        forum_id: forumId,
        user_id: userId,
      });

      if (error) {
        setError("Impossible d'ajouter le like.");
      } else {
        setLiked(true);
        setLikeCount((count) => count + 1);
      }
    }

    setLoading(false);
  }

  async function toggleMembership() {
    if (!userId) {
      router.push("/connexion");
      return;
    }

    if (loading) return;

    setLoading(true);
    setError("");

    if (joined) {
      const { error } = await supabase
        .from("forum_members")
        .delete()
        .eq("forum_id", forumId)
        .eq("user_id", userId);

      if (error) {
        setError("Impossible de quitter ce forum.");
      } else {
        setJoined(false);
        setMemberCount((count) => Math.max(0, count - 1));
      }
    } else {
      const { error } = await supabase.from("forum_members").insert({
        forum_id: forumId,
        user_id: userId,
      });

      if (error) {
        setError("Impossible de rejoindre ce forum.");
      } else {
        setJoined(true);
        setMemberCount((count) => count + 1);
      }
    }

    setLoading(false);
  }

  return (
    <div className="forumActions">
      <div className="forumActionRow">
        <span className="forumMemberCount">
          {memberCount} membre{memberCount > 1 ? "s" : ""}
        </span>

        <button
          type="button"
          className={liked ? "forumLike liked" : "forumLike"}
          onClick={toggleLike}
          disabled={loading}
          aria-label={liked ? "Retirer le like" : "Liker ce forum"}
          aria-pressed={liked}
        >
          <span>{liked ? "♥" : "♡"}</span>
          {likeCount}
        </button>
      </div>

      <button
        type="button"
        className={joined ? "forumJoin joined" : "forumJoin"}
        onClick={toggleMembership}
        disabled={loading}
      >
        {loading ? "..." : joined ? "QUITTER LE FORUM" : "REJOINDRE"}
      </button>

      {error && <p className="forumActionError">{error}</p>}

      <style jsx>{`
        .forumActions {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 10px;
          min-width: 0;
        }

        .forumActionRow {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .forumMemberCount {
          color: #888;
          font: 11px "DM Mono", monospace;
        }

        .forumLike {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 0;
          border: 0;
          background: transparent;
          color: #aaa;
          font: 12px "DM Mono", monospace;
          cursor: pointer;
        }

        .forumLike span {
          font-size: 19px;
          line-height: 1;
        }

        .forumLike:hover,
        .forumLike.liked {
          color: #e43b36;
        }

        .forumJoin {
          padding: 9px 12px;
          border: 1px solid #e43b36;
          background: transparent;
          color: white;
          font: 10px "DM Mono", monospace;
          letter-spacing: .7px;
          cursor: pointer;
        }

        .forumJoin:hover,
        .forumJoin.joined {
          background: #e43b36;
        }

        .forumJoin:disabled,
        .forumLike:disabled {
          opacity: .5;
          cursor: wait;
        }

        .forumActionError {
          margin: 0;
          color: #ff7770;
          font-size: 11px;
        }
      `}</style>
    </div>
  );
}
