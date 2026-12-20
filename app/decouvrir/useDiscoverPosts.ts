
"use client";

import { useCallback, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type DiscoverPost = {
  id: string;
  user_id: string;
  media_url: string;
  media_type: string;
  caption: string | null;
  city: string | null;
  event_date: string | null;
  username: string;
};

const PAGE_SIZE = 10;

export function useDiscoverPosts() {
  const [posts, setPosts] = useState<DiscoverPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [hasMore, setHasMore] = useState(true);

  const cursorRef = useRef<string | null>(null);
  const viewedIdsRef = useRef<Set<string>>(new Set());
  const loadedIdsRef = useRef<Set<string>>(new Set());
  const loadingRef = useRef(false);
  const userIdRef = useRef<string | null>(null);

  const loadPosts = useCallback(async (userId: string | null) => {
    if (loadingRef.current) return;

    loadingRef.current = true;
    userIdRef.current = userId;
    setLoading(true);
    setError("");
    setHasMore(true);
    setPosts([]);
    setLoadingMore(false);

    cursorRef.current = null;
    viewedIdsRef.current = new Set();
    loadedIdsRef.current = new Set();

    const supabase = createClient();

    try {
      if (userId) {
        const { data: views, error: viewsError } = await supabase
          .from("post_views")
          .select("post_id")
          .eq("user_id", userId);

        if (viewsError) throw viewsError;

        viewedIdsRef.current = new Set(
          (views || []).map((view) => view.post_id)
        );
      }

      await fetchNextPage(userId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur de chargement."
      );
      setLoading(false);
    } finally {
      loadingRef.current = false;
    }
  }, []);

  const fetchNextPage = useCallback(async (userId: string | null) => {
    const supabase = createClient();
    let collected: DiscoverPost[] = [];
    let reachedEnd = false;

    while (collected.length < PAGE_SIZE && !reachedEnd) {
      let query = supabase
        .from("posts")
        .select(
          "id,user_id,media_url,media_type,caption,city,event_date,created_at"
        )
        .eq("published", true)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(PAGE_SIZE);

      if (cursorRef.current) {
        const cursor = cursorRef.current;
        query = query.or(
          `created_at.lt.${cursor.split("|")[0]},and(created_at.eq.${cursor.split("|")[0]},id.lt.${cursor.split("|")[1]})`
        );
      }

      const { data: publications, error: postsError } = await query;

      if (postsError) throw postsError;

      if (!publications?.length) {
        reachedEnd = true;
        break;
      }

      const lastPost = publications[publications.length - 1];
      cursorRef.current = `${lastPost.created_at}|${lastPost.id}`;

      const newPublications = publications.filter((post) => {
        if (loadedIdsRef.current.has(post.id)) return false;
        loadedIdsRef.current.add(post.id);

        return !userId || !viewedIdsRef.current.has(post.id);
      });

      if (newPublications.length) {
        const userIds = [
          ...new Set(newPublications.map((post) => post.user_id)),
        ];

        const { data: profiles, error: profilesError } = await supabase
          .from("profiles")
          .select("id,username")
          .in("id", userIds);

        if (profilesError) throw profilesError;

        const profileMap = new Map(
          (profiles || []).map((profile) => [
            profile.id,
            profile.username || "archive",
          ])
        );

        collected.push(
          ...newPublications.map((post) => ({
            ...post,
            username: profileMap.get(post.user_id) || "archive",
          }))
        );
      }

      if (publications.length < PAGE_SIZE) {
        reachedEnd = true;
      }
    }

    setPosts((previous) => {
      const existing = new Set(previous.map((post) => post.id));
      return [
        ...previous,
        ...collected.filter((post) => !existing.has(post.id)),
      ];
    });

    setHasMore(!reachedEnd);
  }, []);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;

    loadingRef.current = true;
    setLoadingMore(true);
    setError("");

    try {
      await fetchNextPage(userIdRef.current);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur de chargement."
      );
    } finally {
      loadingRef.current = false;
      setLoadingMore(false);
    }
  }, [fetchNextPage, hasMore]);

  return {
    posts,
    setPosts,
    loading,
    loadingMore,
    error,
    hasMore,
    loadPosts,
    loadMore,
  };
}
