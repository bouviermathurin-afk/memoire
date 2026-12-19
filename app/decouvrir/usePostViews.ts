
"use client";

import { useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

export function usePostViews(userId: string | null) {
  const supabase = createClient();
  const viewedPosts = useRef<Set<string>>(new Set());

  const initializeViewedPosts = useCallback((ids: string[]) => {
    viewedPosts.current = new Set(ids);
  }, []);

  const markAsViewed = useCallback(async (postId: string) => {
    if (!userId || viewedPosts.current.has(postId)) return;

    viewedPosts.current.add(postId);

    const { error } = await supabase
      .from("post_views")
      .insert({
        post_id: postId,
        user_id: userId,
      });

    if (error) {
      console.error("Erreur lors de l'enregistrement de la vue :", error);
      viewedPosts.current.delete(postId);
    }
  }, [userId, supabase]);

  return {
    initializeViewedPosts,
    markAsViewed,
    viewedPosts,
  };
}
