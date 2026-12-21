
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = {
  profileId: string;
  currentUserId: string | null;
};

export default function FollowButton({
  profileId,
  currentUserId,
}: Props) {
  const router = useRouter();
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function checkFollow() {
      if (!currentUserId || currentUserId === profileId) {
        setLoading(false);
        return;
      }

      const supabase = createClient();

      const { data, error } = await supabase
        .from("follows")
        .select("id")
        .eq("follower_id", currentUserId)
        .eq("following_id", profileId)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        console.error(error);
        setErrorMessage("Impossible de vérifier l'abonnement.");
      } else {
        setIsFollowing(!!data);
      }

      setLoading(false);
    }

    checkFollow();

    return () => {
      cancelled = true;
    };
  }, [profileId, currentUserId]);

  async function toggleFollow() {
    if (!currentUserId) {
      router.push("/connexion");
      return;
    }

    if (currentUserId === profileId || loading) return;

    setLoading(true);
    setErrorMessage("");

    const supabase = createClient();

    if (isFollowing) {
      const { error } = await supabase
        .from("follows")
        .delete()
        .eq("follower_id", currentUserId)
        .eq("following_id", profileId);

      if (error) {
        console.error(error);
        setErrorMessage("Impossible de vous désabonner.");
      } else {
        setIsFollowing(false);
      }
    } else {
      const { error } = await supabase
        .from("follows")
        .insert({
          follower_id: currentUserId,
          following_id: profileId,
        });

      if (error) {
        console.error(error);
        setErrorMessage("Impossible de suivre ce membre.");
      } else {
        setIsFollowing(true);
      }
    }

    setLoading(false);
  }

  if (currentUserId === profileId) return null;

  return (
    <div className="followContainer">
      <button
        type="button"
        className={`followButton ${isFollowing ? "following" : ""}`}
        onClick={toggleFollow}
        disabled={loading}
      >
        {loading ? (
          "..."
        ) : isFollowing ? (
          <>
            <span>✓</span> ABONNÉ
          </>
        ) : (
          <>
            <span className="plusIcon">+</span> SUIVRE
          </>
        )}
      </button>

      {errorMessage && (
        <p className="followError">{errorMessage}</p>
      )}

      <style jsx>{`
        .followContainer {
          display: inline-flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 7px;
        }

        .followButton {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-width: 122px;
          padding: 11px 19px;
          border: 1px solid #9f2638;
          border-radius: 2px;
          background: #9f2638;
          color: white;
          font-family: "DM Mono", monospace;
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 1.8px;
          cursor: pointer;
          transition: all 0.25s ease;
        }

        .followButton:hover:not(:disabled) {
          background: #bd3449;
          border-color: #bd3449;
          box-shadow: 0 0 18px rgba(230, 57, 70, 0.3);
          transform: translateY(-2px);
        }

        .followButton.following {
          background: transparent;
          color: #9f2638;
          border-color: #9f2638;
        }

        .followButton.following:hover:not(:disabled) {
          background: rgba(230, 57, 70, 0.12);
          box-shadow: none;
        }

        .plusIcon {
          font-family: Arial, sans-serif;
          font-size: 18px;
          font-weight: 300;
          line-height: 10px;
        }

        .followButton:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .followError {
          color: #e87979;
          font-size: 11px;
        }
      `}</style>
    </div>
  );
}
