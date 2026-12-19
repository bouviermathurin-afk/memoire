
"use client";

import { useCallback, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function useDiscoverSaves(userId: string | null) {
  const [savedPosts, setSavedPosts] = useState<string[]>([]);
  const [savingPost, setSavingPost] = useState<string | null>(null);

  const loadSavedPosts = useCallback(async (postIds: string[]) => {
    if (!userId || postIds.length === 0) {
      setSavedPosts([]);
      return;
    }

    const supabase = createClient();

    const { data, error } = await supabase
      .from("saved_posts")
      .select("post_id")
      .eq("user_id", userId)
      .in("post_id", postIds);

    if (error) {
      console.error("Erreur de chargement des enregistrements :", error);
      return;
    }

    setSavedPosts((data || []).map((item) => item.post_id));
  }, [userId]);

  const toggleSave = useCallback(async (postId: string) => {
    if (!userId) {
      alert("Connectez-vous pour enregistrer une publication.");
      return;
    }

    if (savingPost) return;

    const supabase = createClient();
    const alreadySaved = savedPosts.includes(postId);

    setSavingPost(postId);

    if (alreadySaved) {
      const { error } = await supabase
        .from("saved_posts")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", userId);

      if (error) {
        alert("Impossible de retirer cette publication : " + error.message);
      } else {
        setSavedPosts((previous) =>
          previous.filter((id) => id !== postId)
        );
      }
    } else {
      const { error } = await supabase
        .from("saved_posts")
        .insert({
          post_id: postId,
          user_id: userId,
        });

      if (error) {
        alert("Impossible d'enregistrer cette publication : " + error.message);
      } else {
        setSavedPosts((previous) => [...previous, postId]);
      }
    }

    setSavingPost(null);
  }, [userId, savingPost, savedPosts]);

  return {
    savedPosts,
    savingPost,
    loadSavedPosts,
    toggleSave,
  };
}
