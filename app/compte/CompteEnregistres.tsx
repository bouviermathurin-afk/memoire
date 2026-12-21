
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
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState<string | null>(null);

  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [likedPosts, setLikedPosts] = useState<string[]>([]);
  const [likingPost, setLikingPost] = useState(false);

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

    const postIds = formattedPosts.map((item) => item.post.id);

    if (postIds.length > 0) {
      const { data: likes, error: likesError } = await supabase
        .from("likes")
        .select("post_id,user_id")
        .in("post_id", postIds);

      if (likesError) {
        console.error("Erreur de chargement des J'aime :", likesError);
      } else if (likes) {
        const counts: Record<string, number> = {};

        likes.forEach((like) => {
          counts[like.post_id] = (counts[like.post_id] || 0) + 1;
        });

        setLikeCounts(counts);
        setLikedPosts(
          likes
            .filter((like) => like.user_id === user.id)
            .map((like) => like.post_id)
        );
      }
    } else {
      setLikeCounts({});
      setLikedPosts([]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadSavedPosts();
  }, [loadSavedPosts]);

  async function toggleLike(postId: string) {
    if (!userId || likingPost) return;

    const supabase = createClient();
    const alreadyLiked = likedPosts.includes(postId);

    setLikingPost(true);

    if (alreadyLiked) {
      const { error: likeError } = await supabase
        .from("likes")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", userId);

      if (likeError) {
        alert("Impossible de retirer votre J'aime : " + likeError.message);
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
      const { error: likeError } = await supabase
        .from("likes")
        .insert({
          post_id: postId,
          user_id: userId,
        });

      if (likeError) {
        alert("Impossible d'ajouter votre J'aime : " + likeError.message);
      } else {
        setLikedPosts((previous) => [...previous, postId]);

        setLikeCounts((previous) => ({
          ...previous,
          [postId]: (previous[postId] || 0) + 1,
        }));
      }
    }

    setLikingPost(false);
  }

  async function removeSavedPost(savedId: string) {
    const supabase = createClient();

    setRemovingId(savedId);

    const { error: deleteError } = await supabase
      .from("saved_posts")
      .delete()
      .eq("id", savedId)
      .eq("user_id", userId);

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
          <div className="accountMasonry">
            {posts.map((item) => {
              const post = item.post;
              const liked = likedPosts.includes(post.id);

              return (
                <div key={item.id} className="accountCard">
                  <a
                    className="accountItem"
                    href={`/galerie?publication=${post.id}`}
                    aria-label="Ouvrir cette publication"
                  >
                    {post.media_type === "video" ? (
                      <video
                        src={post.media_url}
                        muted
                        playsInline
                        preload="metadata"
                      />
                    ) : (
                      <img
                        src={post.media_url}
                        alt={post.caption || "Publication enregistrée"}
                        loading="lazy"
                      />
                    )}
                  </a>

                  <div className="accountCardActions">
                    <button
                      type="button"
                      className={`accountLike ${liked ? "liked" : ""}`}
                      onClick={() => toggleLike(post.id)}
                      disabled={likingPost}
                      aria-label={liked ? "Retirer le J'aime" : "Aimer"}
                    >
                      <span className="accountHeart">
                        {liked ? "♥" : "♡"}
                      </span>
                      <span>{likeCounts[post.id] || 0}</span>
                    </button>

                    <button
                      type="button"
                      className="accountSave saved"
                      onClick={() => removeSavedPost(item.id)}
                      disabled={removingId === item.id}
                      aria-label="Retirer des publications enregistrées"
                      title="Retirer des enregistrés"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="25"
                        height="25"
                        fill="currentColor"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-4-6 4V4.75Z" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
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

        .accountMasonry {
          column-count: 6;
          column-gap: 14px;
          width: 100%;
        }

        .accountCard {
          display: inline-block;
          width: 100%;
          margin: 0 0 14px;
          break-inside: avoid;
          vertical-align: top;
          position: relative;
          background: #111;
          border-radius: 6px;
          overflow: hidden;
        }

        .accountItem {
          display: block;
          width: 100%;
          padding: 0;
          border: 0;
          background: transparent;
          cursor: pointer;
          line-height: 0;
          text-decoration: none;
        }

        .accountItem img,
        .accountItem video {
          display: block;
          width: 100%;
          height: auto;
          object-fit: contain;
        }

        .accountCardActions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 8px;
          background: #111;
        }

        .accountLike,
        .accountSave {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 9px 5px;
          border: none;
          background: transparent;
          color: #ddd;
          cursor: pointer;
        }

        .accountLike {
          font: 11px 'DM Mono', monospace;
        }

        .accountHeart {
          font-size: 20px;
          line-height: 1;
        }

        .accountLike.liked {
          color: #ff3b5c;
        }

        .accountSave {
          color: white;
          transition: color 0.2s ease;
        }

        .accountSave.saved {
          color: #ffd700;
        }

        .accountSave:active svg {
          transform: scale(1.15);
        }

        .accountLike:disabled,
        .accountSave:disabled {
          opacity: 0.5;
          cursor: wait;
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

        @media (max-width: 1100px) {
          .accountMasonry {
            column-count: 4;
          }
        }

        @media (max-width: 700px) {
          .accountMasonry {
            column-count: 2;
            column-gap: 10px;
          }

          .accountCard {
            margin-bottom: 10px;
          }
        }
      `}</style>
    </>
  );
}
