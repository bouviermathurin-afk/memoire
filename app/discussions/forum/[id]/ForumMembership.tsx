"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Props = {
  forumId: string;
  currentUserId: string;
  isMember: boolean;
  isCreator: boolean;
};

export default function ForumMembership({
  forumId,
  currentUserId,
  isMember,
  isCreator,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const requestInProgress = useRef(false);
  const waitingForRefresh = useRef(false);
  const expectedMembership = useRef<boolean | null>(null);

  useEffect(() => {
    if (
      waitingForRefresh.current &&
      expectedMembership.current === isMember
    ) {
      waitingForRefresh.current = false;
      expectedMembership.current = null;
      requestInProgress.current = false;
      setLoading(false);
    }
  }, [isMember]);

  async function toggleMembership() {
    if (
      requestInProgress.current ||
      !currentUserId ||
      loading ||
      isCreator
    ) {
      return;
    }

    requestInProgress.current = true;
    setLoading(true);
    setError("");

    const nextMembership = !isMember;

    try {
      const supabase = createClient();

      if (isMember) {
        const { error: leaveError } = await supabase
          .from("forum_members")
          .delete()
          .eq("forum_id", forumId)
          .eq("user_id", currentUserId);

        if (leaveError) {
          setError(leaveError.message);
          requestInProgress.current = false;
          setLoading(false);
          return;
        }
      } else {
        const { error: joinError } = await supabase
          .from("forum_members")
          .insert({
            forum_id: forumId,
            user_id: currentUserId,
          });

        if (joinError) {
          setError(joinError.message);
          requestInProgress.current = false;
          setLoading(false);
          return;
        }
      }

      expectedMembership.current = nextMembership;
      waitingForRefresh.current = true;

      router.refresh();
    } catch {
      waitingForRefresh.current = false;
      expectedMembership.current = null;
      requestInProgress.current = false;
      setLoading(false);
      setError("Une erreur est survenue. Réessaie.");
    }
  }

  if (isCreator) {
    return (
      <div className="membershipRight">
        <span className="creatorLabel">CRÉATEUR</span>

        <style jsx>{`
          .membershipRight {
            display: flex;
            flex-shrink: 0;
            align-items: center;
            justify-content: flex-end;
          }

          .creatorLabel {
            padding: 10px 15px;
            border: 1px solid #333;
            color: #78aaff;
            font: 10px monospace;
            letter-spacing: 1px;
          }
        `}</style>
      </div>
    );
  }

  if (!currentUserId) {
    return (
      <div className="membershipRight">
        <Link href="/connexion" className="joinButton">
          SE CONNECTER
        </Link>

        <style jsx>{`
          .membershipRight {
            display: flex;
            flex-shrink: 0;
            justify-content: flex-end;
          }

          .joinButton {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-height: 39px;
            padding: 0 15px;
            border: 1px solid #e43b36;
            background: #e43b36;
            color: white;
            text-decoration: none;
            font: 10px monospace;
            letter-spacing: 1px;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="membershipRight">
      {!isMember && (
        <p className="joinNotice">
          Rejoins ce forum pour pouvoir écrire.
        </p>
      )}

      <button
        type="button"
        className={isMember ? "leaveButton" : "joinButton"}
        onClick={() => void toggleMembership()}
        disabled={loading}
        aria-busy={loading}
      >
        {loading
          ? "CHARGEMENT..."
          : isMember
            ? "QUITTER"
            : "REJOINDRE"}
      </button>

      {error && <p className="membershipError">{error}</p>}

      <style jsx>{`
        .membershipRight {
          display: flex;
          flex-shrink: 0;
          align-items: center;
          justify-content: flex-end;
          gap: 12px;
          flex-wrap: wrap;
          max-width: 310px;
        }

        .joinNotice {
          max-width: 155px;
          margin: 0;
          color: #999;
          font-size: 11px;
          line-height: 1.5;
        }

        .joinButton,
        .leaveButton {
          display: inline-flex;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          min-height: 39px;
          padding: 0 15px;
          border: 1px solid #e43b36;
          border-radius: 3px;
          background: #e43b36;
          color: white;
          text-decoration: none;
          font: 10px monospace;
          letter-spacing: 1px;
          cursor: pointer;
          transition: background .2s, color .2s;
        }

        .joinButton:hover {
          background: #c92f2a;
        }

        .leaveButton {
          border-color: #555;
          background: transparent;
          color: #aaa;
        }

        .leaveButton:hover {
          border-color: #e43b36;
          color: #ff7777;
        }

        .joinButton:disabled,
        .leaveButton:disabled {
          opacity: .5;
          cursor: wait;
          pointer-events: none;
        }

        .membershipError {
          width: 100%;
          margin: 0;
          color: #ff7777;
          font-size: 11px;
          text-align: right;
          overflow-wrap: anywhere;
        }

        @media (max-width: 600px) {
          .membershipRight {
            gap: 7px;
            max-width: 125px;
          }

          .joinNotice {
            max-width: 125px;
            font-size: 10px;
          }

          .joinButton,
          .leaveButton {
            min-height: 35px;
            padding: 0 10px;
            font-size: 9px;
          }
        }
      `}</style>
    </div>
  );
}
