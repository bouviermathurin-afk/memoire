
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
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadFollowData() {
      const supabase = createClient();

      const [followersResult, followingResult] = await Promise.all([
        supabase
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("following_id", profileId),

        supabase
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("follower_id", profileId),
      ]);

      let following = false;

      if (currentUserId && currentUserId !== profileId) {
        const { data } = await supabase
          .from("follows")
          .select("id")
          .eq("follower_id", currentUserId)
          .eq("following_id", profileId)
          .maybeSingle();

        following = !!data;
      }

      if (!cancelled) {
        setFollowersCount(followersResult.count ?? 0);
        setFollowingCount(followingResult.count ?? 0);
        setIsFollowing(following);
        setLoading(false);
      }
    }

    loadFollowData();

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
        setFollowersCount((count) => Math.max(0, count - 1));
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
        setFollowersCount((count) => count + 1);
      }
    }

    setLoading(false);
  }

  return (
    <div className="followContainer">
      <div className="followStats">
        <span>
          <strong>{followersCount}</strong> abonnés
        </span>
        <span>
          <strong>{followingCount}</strong> abonnements
        </span>
      </div>

      {currentUserId !== profileId && (
        <button
          type="button"
          className={`followButton ${isFollowing ? "following" : ""}`}
          onClick={toggleFollow}
          disabled={loading}
        >
          {loading
            ? "..."
            : isFollowing
              ? "ABONNÉ"
              : "SUIVRE"}
        </button>
      )}

      <style jsx>{`
        .followContainer {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 22px;
          margin-top: 22px;
        }

        .followStats {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          color: #999;
          font-size: 12px;
        }

        .followStats strong {
          color: white;
          font-size: 15px;
          margin-right: 4px;
        }

        .followButton {
          padding: 11px 24px;
          border: 1px solid #e63946;
          background: #e63946;
          color: white;
          font: 11px monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .followButton.following {
          background: transparent;
          border-color: #555;
          color: white;
        }

        .followButton:disabled {
          opacity: 0.6;
          cursor: wait;
        }
      `}</style>
    </div>
  );
}
