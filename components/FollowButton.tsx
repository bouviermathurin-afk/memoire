
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Props = {
  profileId: string;
  currentUserId: string | null;
};

export default function FollowButton({
  profileId,
  currentUserId,
}: Props) {
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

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

      if (!cancelled) {
        if (error) {
          console.error("Erreur de vérification du suivi :", error);
        } else {
          setIsFollowing(!!data);
        }
        setLoading(false);
      }
    }

    checkFollow();

    return () => {
      cancelled = true;
    };
  }, [profileId, currentUserId]);

  async function toggleFollow() {
    if (!currentUserId) {
      alert("Connectez-vous pour suivre ce créateur.");
      return;
    }

    if (currentUserId === profileId || loading) return;

    setLoading(true);

    const supabase = createClient();

    if (isFollowing) {
      const { error } = await supabase
        .from("follows")
        .delete()
        .eq("follower_id", currentUserId)
        .eq("following_id", profileId);

      if (error) {
        alert("Impossible de vous désabonner : " + error.message);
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
        alert("Impossible de suivre ce créateur : " + error.message);
      } else {
        setIsFollowing(true);
      }
    }

    setLoading(false);
  }

  if (currentUserId === profileId) return null;

  return (
    <button
      type="button"
      className={`followButton ${isFollowing ? "following" : ""}`}
      onClick={toggleFollow}
      disabled={loading}
      aria-label={isFollowing ? "Se désabonner" : "Suivre ce créateur"}
    >
      {loading ? (
        <span className="loadingMark">...</span>
      ) : isFollowing ? (
        <>
          <span className="checkIcon">✓</span>
          <span>ABONNÉ</span>
        </>
      ) : (
        <>
          <span className="plusIcon">+</span>
          <span>SUIVRE</span>
        </>
      )}

      <style jsx>{`
        .followButton {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-width: 122px;
          padding: 11px 19px;
          border: 1px solid #e63946;
          border-radius: 2px;
          background: #e63946;
          color: white;
          font-family: 'DM Mono', monospace;
          font-size: 10px;
          font-weight: 500;
          letter-spacing: 1.8px;
          cursor: pointer;
          transition:
            background 0.25s ease,
            color 0.25s ease,
            border-color 0.25s ease,
            transform 0.25s ease;
        }

        .followButton:hover:not(:disabled) {
          background: transparent;
          color: #ff5965;
          border-color: #ff5965;
          transform: translateY(-2px);
        }

        .followButton.following {
          background: transparent;
          color: #aaa;
          border-color: #444;
        }

        .followButton.following:hover:not(:disabled) {
          color: white;
          border-color: #e63946;
          background: rgba(230, 57, 70, 0.08);
        }

        .plusIcon {
          font-family: Arial, sans-serif;
          font-size: 18px;
          font-weight: 300;
          line-height: 10px;
        }

        .checkIcon {
          font-size: 13px;
        }

        .loadingMark {
          letter-spacing: 3px;
        }

        .followButton:disabled {
          opacity: 0.6;
          cursor: wait;
        }
      `}</style>
    </button>
  );
}
