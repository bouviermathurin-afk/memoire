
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
  created_at: string;
  username: string;
  cc_license: string | null;
};

type PostCursor = {
  created_at: string;
  id: string;
};

export function useDiscoverPosts() {
  const [posts, setPosts] = useState<DiscoverPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [hasMore, setHasMore] = useState(true);

  const cursorRef = useRef<PostCursor | null>(null);
  const viewedIdsRef = useRef<Set<string>>(new Set());
  const loadedIdsRef = useRef<Set<string>>(new Set());
  const loadingRef = useRef(false);
  const hasMoreRef = useRef(true);
  const userIdRef = useRef<string | null>(null);

  const fetchPosts = useCallback(async (count: number) => {
    const supabase = createClient();
    const collected: DiscoverPost[] = [];
    let reachedEnd = false;

    while (collected.length < count && !reachedEnd) {
      const remaining = count - collected.length;

      let query = supabase
        .from("posts")
        .select(
          "id,user_id,media_url,media_type,caption,city,event_date,created_at,cc_license"
        )
        .eq("published", true)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(remaining);

      const cursor = cursorRef.current;

      if (cursor) {
        query = query.or(
          `created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`
        );
      }

      const { data: publications, error: postsError } = await query;

      if (postsError) {
        throw postsError;
      }

      if (!publications?.length) {
        reachedEnd = true;
        break;
      }

      const lastPost = publications[publications.length - 1];

      cursorRef.current = {
        created_at: lastPost.created_at,
        id: lastPost.id,
      };

      const newPublications = publications.filter((post) => {
        if (loadedIdsRef.current.has(post.id)) {
          return false;
        }

        loadedIdsRef.current.add(post.id);

        return (
          !userIdRef.current ||
          !viewedIdsRef.current.has(post.id)
        );
      });

      if (newPublications.length > 0) {
        const userIds = [
          ...new Set(newPublications.map((post) => post.user_id)),
        ];

        const { data: profiles, error: profilesError } = await supabase
          .from("profiles")
          .select("id,username")
          .in("id", userIds);

        if (profilesError) {
          throw profilesError;
        }

        const profileMap = new Map(
          (profiles || []).map((profile) => [
            profile.id,
            profile.username,
          ])
        );

        for (const post of newPublications) {
          collected.push({
            ...post,
            username: profileMap.get(post.user_id) || "archive",
          });
        }
      }

      if (publications.length < remaining) {
        reachedEnd = true;
      }
    }

    hasMoreRef.current = !reachedEnd;
    setHasMore(!reachedEnd);

    setPosts((previous) => {
      const existingIds = new Set(previous.map((post) => post.id));

      return [
        ...previous,
        ...collected.filter((post) => !existingIds.has(post.id)),
      ];
    });
  }, []);

  const loadPosts = useCallback(async (userId: string | null) => {
    if (loadingRef.current) return;

    loadingRef.current = true;
    userIdRef.current = userId;

    setLoading(true);
    setLoadingMore(false);
    setError("");
    setPosts([]);
    setHasMore(true);

    hasMoreRef.current = true;
    cursorRef.current = null;
    viewedIdsRef.current = new Set();
    loadedIdsRef.current = new Set();

    try {
      if (userId) {
        const supabase = createClient();

        const { data: views, error: viewsError } = await supabase
          .from("post_views")
          .select("post_id")
          .eq("user_id", userId);

        if (viewsError) {
          throw viewsError;
        }

        viewedIdsRef.current = new Set(
          (views || []).map((view) => view.post_id)
        );
      }

      await fetchPosts(20);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Impossible de charger les archives.";

      setError(message);
      setPosts([]);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [fetchPosts]);

  const loadMore = useCallback(async (count = 1) => {
    if (loadingRef.current || !hasMoreRef.current || count <= 0) {
      return;
    }

    loadingRef.current = true;
    setLoadingMore(true);
    setError("");

    try {
      await fetchPosts(count);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Impossible de charger les publications suivantes.";

      setError(message);
    } finally {
      loadingRef.current = false;
      setLoadingMore(false);
    }
  }, [fetchPosts]);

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
