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

        .forumDelete {
          padding: 9px 12px;
          border: 1px solid #e43b36;
          background: transparent;
          color: #e43b36;
          font: 10px "DM Mono", monospace;
          letter-spacing: .7px;
          cursor: pointer;
          transition: background .2s, color .2s;
        }

        .forumDelete:hover {
          background: #e43b36;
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
