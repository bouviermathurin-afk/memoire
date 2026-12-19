
"use client";

import { useCallback, useState } from "react";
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

export function useDiscoverPosts() {
  const [posts, setPosts] = useState<DiscoverPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPosts = useCallback(async (userId: string | null) => {
    const supabase = createClient();

    setLoading(true);
    setError("");

    const { data: publications, error: postsError } = await supabase
      .from("posts")
      .select("id,user_id,media_url,media_type,caption,city,event_date")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(200);

    if (postsError) {
      setError(postsError.message);
      setPosts([]);
      setLoading(false);
      return;
    }

    if (!publications?.length) {
      setPosts([]);
      setLoading(false);
      return;
    }

    const userIds = [...new Set(publications.map((post) => post.user_id))];

    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id,username")
      .in("id", userIds);

    if (profilesError) {
      setError(profilesError.message);
      setPosts([]);
      setLoading(false);
      return;
    }

    let viewedIds: string[] = [];

    if (userId) {
      const { data: views, error: viewsError } = await supabase
        .from("post_views")
        .select("post_id")
        .eq("user_id", userId);

      if (viewsError) {
        setError(viewsError.message);
        setPosts([]);
        setLoading(false);
        return;
      }

      viewedIds = (views || []).map((view) => view.post_id);
    }

    const availablePosts: DiscoverPost[] = publications
      .filter((post) => !userId || !viewedIds.includes(post.id))
      .map((post) => {
        const profile = profiles?.find((item) => item.id === post.user_id);

        return {
          ...post,
          username: profile?.username || "archive",
        };
      });

    setPosts(availablePosts);
    setLoading(false);
  }, []);

  return {
    posts,
    setPosts,
    loading,
    error,
    loadPosts,
  };
}
