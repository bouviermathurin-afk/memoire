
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
  const [showDeleteModal, setShowDeleteModal] = useState(false);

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
      setShowDeleteModal(false);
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
          onClick={() => setShowDeleteModal(true)}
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

      {showDeleteModal && (
        <div
          className="confirmationOverlay"
          onClick={() => {
            if (!loading) setShowDeleteModal(false);
          }}
        >
          <div
            className="confirmationModal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="confirmationClose"
              onClick={() => setShowDeleteModal(false)}
              disabled={loading}
            >
              ×
            </button>

            <h2>Supprimer ce forum ?</h2>

            <p className="deleteWarning">
              Attention : cette action est définitive.
            </p>

            <p className="deleteDescription">
              Ce forum, tous ses messages et ses membres seront supprimés.
            </p>

            <div className="confirmationActions">
              <button
                type="button"
                className="cancelButton"
                onClick={() => setShowDeleteModal(false)}
                disabled={loading}
              >
                ANNULER
              </button>

              <button
                type="button"
                className="confirmDeleteButton"
                onClick={deleteForum}
                disabled={loading}
              >
                {loading ? "SUPPRESSION..." : "SUPPRIMER"}
              </button>
            </div>
          </div>
        </div>
      )}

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

        .confirmationOverlay {
          position: fixed;
          inset: 0;
          z-index: 1200;
          background: rgba(0, 0, 0, .94);
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px;
          animation: fadeIn .2s ease;
        }

        .confirmationModal {
          position: relative;
          width: 100%;
          max-width: 480px;
          box-sizing: border-box;
          background: #111;
          border: 1px solid #572b2b;
          padding: 35px;
          animation: modalIn .25s ease;
        }

        .confirmationModal h2 {
          color: white;
          font-size: 22px;
          font-weight: 400;
          margin: 15px 0 22px;
        }

        .confirmationClose {
          position: absolute;
          right: 18px;
          top: 12px;
          color: white;
          background: transparent;
          border: none;
          font-size: 26px;
          cursor: pointer;
        }

        .confirmationClose:disabled {
          opacity: .5;
          cursor: wait;
        }

        .deleteWarning {
          color: #e43b36;
          font-size: 11px;
          line-height: 1.7;
          letter-spacing: .5px;
          margin: 20px 0;
        }

        .deleteDescription {
          color: #aaa;
          font-size: 13px;
          line-height: 1.8;
          margin: 0;
        }

        .confirmationActions {
          display: flex;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 30px;
        }

        .confirmationActions button {
          padding: 13px 16px;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          cursor: pointer;
          transition: background .2s, color .2s;
        }

        .cancelButton {
          color: #aaa;
          background: transparent;
          border: 1px solid #555;
        }

        .cancelButton:hover:not(:disabled) {
          color: white;
          border-color: white;
        }

        .confirmDeleteButton {
          color: #e43b36;
          background: transparent;
          border: 1px solid #e43b36;
        }

        .confirmDeleteButton:hover:not(:disabled) {
          color: white;
          background: #e43b36;
        }

        .confirmationActions button:disabled {
          opacity: .5;
          cursor: wait;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes modalIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 600px) {
          .confirmationModal {
            padding: 25px;
          }

          .confirmationActions {
            flex-direction: column-reverse;
          }

          .confirmationActions button {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
