
"use client";

import { useCallback, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function useDiscoverLikes(userId: string | null) {
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [likedPosts, setLikedPosts] = useState<string[]>([]);
  const [likingPost, setLikingPost] = useState<string | null>(null);

  const loadLikes = useCallback(async (postIds: string[]) => {
    if (postIds.length === 0) {
      setLikeCounts({});
      setLikedPosts([]);
      return;
    }

    const supabase = createClient();

    const { data: likes, error } = await supabase
      .from("likes")
      .select("post_id,user_id")
      .in("post_id", postIds);

    if (error) {
      console.error("Erreur de chargement des J’aime :", error);
      return;
    }

    const counts: Record<string, number> = {};

    (likes || []).forEach((like) => {
      counts[like.post_id] = (counts[like.post_id] || 0) + 1;
    });

    setLikeCounts(counts);

    setLikedPosts(
      userId
        ? (likes || [])
            .filter((like) => like.user_id === userId)
            .map((like) => like.post_id)
        : []
    );
  }, [userId]);

  const toggleLike = useCallback(async (postId: string) => {
    if (!userId) {
      alert("Connectez-vous pour aimer une publication.");
      return;
    }

    if (likingPost) return;

    const supabase = createClient();
    const alreadyLiked = likedPosts.includes(postId);

    setLikingPost(postId);

    if (alreadyLiked) {
      const { error } = await supabase
        .from("likes")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", userId);

      if (error) {
        alert("Impossible de retirer votre J'aime : " + error.message);
      } else {
        setLikedPosts((previous) =>
          previous.filter((id) => id !== postId)
        );

        setLikeCounts((previous) => ({
          ...previous,
          [postId]: Math.max((previous[postId] || 0) - 1, 0),
        }));
      }
    } else {
      const { error } = await supabase
        .from("likes")
        .insert({
          post_id: postId,
          user_id: userId,
        });

      if (error) {
        alert("Impossible d'ajouter votre J'aime : " + error.message);
      } else {
        setLikedPosts((previous) => [...previous, postId]);

        setLikeCounts((previous) => ({
          ...previous,
          [postId]: (previous[postId] || 0) + 1,
        }));
      }
    }

    setLikingPost(null);
  }, [userId, likingPost, likedPosts]);

  return {
    likeCounts,
    likedPosts,
    likingPost,
    loadLikes,
    toggleLike,
  };
}
