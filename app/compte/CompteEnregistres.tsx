
"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type SavedPost = {
  id: string;
  saved_at: string;
  post: {
    id: string;
    user_id: string;
    media_url: string;
    media_type: string;
    caption: string | null;
    city: string | null;
    event_date: string | null;
    username?: string;
  };
};

export default function CompteEnregistres() {
  const [posts, setPosts] = useState<SavedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadSavedPosts = useCallback(async () => {
    const supabase = createClient();

    setLoading(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setPosts([]);
      setLoading(false);
      return;
    }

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
          event_date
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

    const savedItems = (data || []) as unknown as {
      id: string;
      saved_at: string;
      post: SavedPost["post"] | null;
    }[];

    const validItems = savedItems.filter((item) => item.post !== null);

    const userIds = [
      ...new Set(validItems.map((item) => item.post!.user_id)),
    ];

    let profiles: { id: string; username: string }[] = [];

    if (userIds.length > 0) {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("id, username")
        .in("id", userIds);

      profiles = profileData || [];
    }

    const formattedPosts: SavedPost[] = validItems.map((item) => {
      const profile = profiles.find(
        (p) => p.id === item.post!.user_id
      );

      return {
        id: item.id,
        saved_at: item.saved_at,
        post: {
          ...item.post!,
          username: profile?.username || "archiveur",
        },
      };
    });

    setPosts(formattedPosts);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSavedPosts();
  }, [loadSavedPosts]);

  async function removeSavedPost(savedId: string) {
    const supabase = createClient();

    setRemovingId(savedId);

    const { error: deleteError } = await supabase
      .from("saved_posts")
      .delete()
      .eq("id", savedId);

    if (deleteError) {
      console.error(deleteError);
      setError("Impossible de retirer cette publication des enregistrés.");
      setRemovingId(null);
      return;
    }

    setPosts((current) =>
      current.filter((item) => item.id !== savedId)
    );

    setRemovingId(null);
  }

  return (
    <section className="savedSection">
      <div className="savedHeader">
        <div>
          <span className="eyebrow">VOTRE SÉLECTION</span>
          <h2>ENREGISTRÉS</h2>
          <p>Les archives que vous souhaitez retrouver.</p>
        </div>

        <span className="savedCount">
          {posts.length.toString().padStart(2, "0")}
        </span>
      </div>

      {loading ? (
        <p className="savedMessage">Chargement des publications...</p>
      ) : error ? (
        <p className="savedMessage">{error}</p>
      ) : posts.length === 0 ? (
        <p className="savedMessage">
          Vous n'avez pas encore enregistré de publication.
        </p>
      ) : (
        <div className="savedGrid">
          {posts.map((item) => (
            <article className="savedCard" key={item.id}>
              <a
                className="savedMedia"
                href={`/galerie`}
                aria-label="Retrouver cette publication dans la galerie"
              >
                {item.post.media_type === "video" ? (
                  <video
                    src={item.post.media_url}
                    muted
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={item.post.media_url}
                    alt={item.post.caption || "Publication enregistrée"}
                    loading="lazy"
                  />
                )}

                {item.post.media_type === "video" && (
                  <span className="videoLabel">VIDÉO</span>
                )}
              </a>

              <div className="savedDetails">
                <div>
                  <span className="savedAuthor">
                    @{item.post.username}
                  </span>

                  {item.post.city && (
                    <span className="savedCity">
                      {item.post.city}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => removeSavedPost(item.id)}
                  disabled={removingId === item.id}
                  aria-label="Retirer des publications enregistrées"
                >
                  {removingId === item.id ? "..." : "RETIRER ×"}
                </button>
              </div>

              {item.post.caption && (
                <p className="savedCaption">{item.post.caption}</p>
              )}
            </article>
          ))}
        </div>
      )}

      <style jsx>{`
        .savedSection {
          width: 100%;
          color: #fff;
        }

        .savedHeader {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding-bottom: 24px;
          border-bottom: 1px solid #303030;
          margin-bottom: 25px;
        }

        .eyebrow {
          color: #999;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 2px;
        }

        h2 {
          margin: 9px 0;
          font-size: 25px;
          letter-spacing: 1px;
        }

        .savedHeader p {
          margin: 0;
          color: #999;
          font-size: 12px;
        }

        .savedCount {
          font: 22px 'DM Mono', monospace;
          color: #aaa;
        }

        .savedMessage {
          padding: 45px 10px;
          color: #999;
          text-align: center;
          font-size: 13px;
        }

        .savedGrid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }

        .savedCard {
          min-width: 0;
          overflow: hidden;
        }

        .savedMedia {
          position: relative;
          display: block;
          width: 100%;
          aspect-ratio: 4 / 5;
          background: #171717;
          overflow: hidden;
        }

        .savedMedia img,
        .savedMedia video {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
        }

        .videoLabel {
          position: absolute;
          right: 9px;
          bottom: 9px;
          padding: 5px 7px;
          background: rgba(0, 0, 0, 0.7);
          font: 9px 'DM Mono', monospace;
        }

        .savedDetails {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          padding-top: 10px;
        }

        .savedAuthor {
          display: block;
          font-size: 12px;
          font-weight: 700;
        }

        .savedCity {
          display: block;
          margin-top: 4px;
          color: #888;
          font-size: 10px;
        }

        .savedDetails button {
          flex-shrink: 0;
          border: 0;
          background: transparent;
          color: #aaa;
          font: 9px 'DM Mono', monospace;
          cursor: pointer;
        }

        .savedDetails button:hover {
          color: #ff4058;
        }

        .savedDetails button:disabled {
          opacity: 0.5;
          cursor: wait;
        }

        .savedCaption {
          margin: 9px 0 0;
          color: #bbb;
          font-size: 11px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        @media (max-width: 700px) {
          .savedGrid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
          }
        }
      `}</style>
    </section>
  );
}
