"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = {
  forumId: string;
  userId: string | null;
  createdBy: string;
  initiallyJoined: boolean;
};

export default function ForumActions({
  forumId,
  userId,
  createdBy,
  initiallyJoined,
}: Props) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [joined, setJoined] = useState(initiallyJoined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isCreator = userId === createdBy;

  async function toggleMembership() {
    if (!userId) {
      router.push("/connexion");
      return;
    }

    if (isCreator || loading) return;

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
        router.refresh();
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
        router.refresh();
      }
    }

    setLoading(false);
  }

  async function deleteForum() {
    if (!userId || !isCreator || loading) return;

    const confirmed = window.confirm(
      "Veux-tu vraiment supprimer ce forum ? Cette action est définitive et supprimera également tous ses messages et ses membres."
    );

    if (!confirmed) return;

    setLoading(true);
    setError("");

    const { error } = await supabase
      .from("forums")
      .delete()
      .eq("id", forumId)
      .eq("created_by", userId);

    if (error) {
      setError("Impossible de supprimer le forum : " + error.message);
      setLoading(false);
      return;
    }

    router.push("/discussions");
    router.refresh();
  }

  return (
    <div className="forumActions">
      {isCreator ? (
        <button
          type="button"
          className="forumDelete"
          onClick={deleteForum}
          disabled={loading}
        >
          {loading ? "..." : "SUPPRIMER"}
        </button>
      ) : (
        <button
          type="button"
          className={joined ? "forumJoin joined" : "forumJoin"}
          onClick={toggleMembership}
          disabled={loading}
        >
          {loading ? "..." : joined ? "QUITTER" : "REJOINDRE"}
        </button>
      )}

      {error && <p className="forumActionError">{error}</p>}

      <style jsx>{`
        .forumActions {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 8px;
          min-width: 0;
        }

        .forumJoin {
          padding: 10px 15px;
          border: 1px solid #e43b36;
          border-radius: 2px;
          background: #e43b36;
          color: white;
          font: 10px "DM Mono", monospace;
          font-weight: 700;
          letter-spacing: .8px;
          cursor: pointer;
          transition: background .2s, border-color .2s;
        }

        .forumJoin:hover {
          background: #c92f2a;
          border-color: #c92f2a;
        }

        .forumJoin.joined {
          background: transparent;
          border-color: #777;
          color: #ccc;
        }

        .forumJoin.joined:hover {
          background: #333;
          border-color: #999;
          color: white;
        }

        .forumDelete {
          padding: 10px 15px;
          border: 1px solid #a8322e;
          border-radius: 2px;
          background: rgba(100, 20, 20, .12);
          color: #ff7770;
          font: 10px "DM Mono", monospace;
          font-weight: 700;
          letter-spacing: .8px;
          cursor: pointer;
          transition: background .2s, border-color .2s, color .2s;
        }

        .forumDelete:hover {
          background: #a8322e;
          border-color: #a8322e;
          color: white;
        }

        .forumJoin:disabled,
        .forumDelete:disabled {
          opacity: .5;
          cursor: wait;
        }

        .forumActionError {
          margin: 0;
          color: #ff7770;
          font-size: 11px;
          overflow-wrap: anywhere;
        }
      `}</style>
    </div>
  );
}
