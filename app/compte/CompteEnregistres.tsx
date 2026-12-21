
"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import PublicationFeed, {
  type Post,
} from "@/components/PublicationFeed";

type SavedPost = {
  id: string;
  saved_at: string;
  post: Post | null;
};

export default function CompteEnregistres() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSavedPosts = useCallback(async () => {
    const supabase = createClient();

    setLoading(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setPosts([]);
      setUserId(null);
      setLoading(false);
      return;
    }

    setUserId(user.id);

    const { data, error: savedError } = await supabase
      .from("saved_posts")
      .select(`
        id,
        saved_at,
        post:posts (
          id,
          user_id,
          media_url,
          media_type,
          caption,
          city,
          event_date,
          created_at,
          cc_license
        )
      `)
      .eq("user_id", user.id)
      .order("saved_at", { ascending: false });

    if (savedError) {
      console.error(savedError);
      setError("Impossible de charger les publications enregistrées.");
      setLoading(false);
      return;
    }

    const savedItems = (data || []) as unknown as SavedPost[];

    const validPosts = savedItems
      .map((item) => item.post)
      .filter((post): post is Post => post !== null);

    setPosts(validPosts);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSavedPosts();
  }, [loadSavedPosts]);

  return (
    <>
      <section className="myPublications">
        <div className="publicationHeading">
          <h2>ENREGISTRÉS</h2>
          <span>{posts.length}</span>
        </div>

        {error && (
          <p className="publicationMessage">{error}</p>
        )}

        {loading ? (
          <p className="muted">Chargement...</p>
        ) : posts.length > 0 ? (
          <PublicationFeed
            posts={posts}
            currentUserId={userId}
            emptyMessage="Vous n'avez pas encore enregistré de publication."
          />
        ) : (
          <p className="muted">
            Vous n'avez pas encore enregistré de publication.
          </p>
        )}
      </section>

      <style jsx>{`
        .myPublications {
          padding: 30px 6vw 90px;
          width: 100%;
          color: white;
        }

        .publicationHeading {
          display: flex;
          align-items: center;
          gap: 12px;
          border-bottom: 1px solid #333;
          margin-bottom: 25px;
          padding-bottom: 15px;
        }

        .publicationHeading h2 {
          margin: 0;
          color: white;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .publicationHeading span {
          color: #777;
          font: 10px 'DM Mono', monospace;
        }

        .muted {
          padding: 35px 0;
          color: #888;
          font-size: 13px;
        }

        .publicationMessage {
          color: #ddd;
          font-size: 13px;
          line-height: 1.6;
        }
      `}</style>
    </>
  );
}

