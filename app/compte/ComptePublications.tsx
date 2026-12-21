
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import PublicationFeed from "@/components/PublicationFeed";

type Post = {
  id: string;
  user_id: string;
  caption: string | null;
  city: string | null;
  created_at: string;
  event_date: string | null;
  media_url: string;
  media_type: string;
  cc_license: string | null;
};

export default function ComptePublications() {
  const [userId, setUserId] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadAccountPosts() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (cancelled) return;

      if (!user) {
        window.location.href = "/connexion";
        return;
      }

      setUserId(user.id);

      const { data, error } = await supabase
        .from("posts")
        .select(
          "id,user_id,media_url,media_type,caption,city,event_date,created_at,cc_license"
        )
        .eq("user_id", user.id)
        .eq("published", true)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (error) {
        setMessage("Erreur : " + error.message);
        setLoading(false);
        return;
      }

      setPosts((data || []) as Post[]);
      setLoading(false);
    }

    loadAccountPosts();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <section className="myPublications">
        <div className="publicationHeading">
          <h2>MES PUBLICATIONS</h2>
          <span>{posts.length}</span>
        </div>

        {message && (
          <p className="publicationMessage">{message}</p>
        )}

        {loading ? (
          <p className="muted">Chargement...</p>
        ) : (
          <PublicationFeed
            posts={posts}
            currentUserId={userId}
            emptyMessage="Aucune publication pour le moment."
          />
        )}
      </section>

      <style jsx>{`
        .myPublications {
          padding: 30px 6vw 90px;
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

        .publicationMessage {
          color: #ddd;
          font-size: 13px;
          line-height: 1.6;
        }
      `}</style>
    </>
  );
}
