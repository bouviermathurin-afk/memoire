
"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Post = {
  id: string;
  user_id: string;
  media_url: string;
  media_type: string;
  caption: string | null;
  city: string | null;
  event_date: string | null;
  username: string;
};

export default function Decouvrir() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [likedPosts, setLikedPosts] = useState<string[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [likingPost, setLikingPost] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadPosts() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      setCurrentUserId(user?.id || null);

      const { data: publications, error: postsError } = await supabase
        .from("posts")
        .select(
          "id,user_id,media_url,media_type,caption,city,event_date"
        )
        .eq("published", true)
        .order("created_at", { ascending: false })
        .limit(200);

      if (postsError) {
        setError(postsError.message);
        setLoading(false);
        return;
      }

      if (!publications || publications.length === 0) {
        setPosts([]);
        setLoading(false);
        return;
      }

      const userIds = [
        ...new Set(publications.map((post) => post.user_id)),
      ];

      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id,username")
        .in("id", userIds);

      if (profilesError) {
        setError(profilesError.message);
        setLoading(false);
        return;
      }

      const postsWithUsernames: Post[] = publications.map((post) => {
        const profile = profiles?.find(
          (item) => item.id === post.user_id
        );

        return {
          ...post,
          username: profile?.username || "archive",
        };
      });

      for (let i = postsWithUsernames.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [
          postsWithUsernames[i],
          postsWithUsernames[j],
        ] = [
          postsWithUsernames[j],
          postsWithUsernames[i],
        ];
      }

      setPosts(postsWithUsernames);

      const postIds = postsWithUsernames.map((post) => post.id);

      const { data: likes } = await supabase
        .from("likes")
        .select("post_id,user_id")
        .in("post_id", postIds);

      if (likes) {
        const counts: Record<string, number> = {};

        likes.forEach((like) => {
          counts[like.post_id] = (counts[like.post_id] || 0) + 1;
        });

        setLikeCounts(counts);

        if (user) {
          setLikedPosts(
            likes
              .filter((like) => like.user_id === user.id)
              .map((like) => like.post_id)
          );
        }
      }

      setLoading(false);
    }

    loadPosts();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const videos = container.querySelectorAll("video");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target as HTMLVideoElement;

          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
            video.currentTime = 0;
          }
        });
      },
      {
        root: container,
        threshold: 0.65,
      }
    );

    videos.forEach((video) => observer.observe(video));

    return () => observer.disconnect();
  }, [posts]);

  async function toggleLike(postId: string) {
    if (!currentUserId) {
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
        .eq("user_id", currentUserId);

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
          user_id: currentUserId,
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
  }

  function formatDate(date: string | null) {
    if (!date) return "Date non renseignée";

    return new Date(date + "T00:00:00").toLocaleDateString("fr-FR");
  }

  return (
    <main className="discoverPage">
      <header className="top">
        <a className="brand" href="/">
          MÉMOIRE<span>.</span>
        </a>

        <nav>
          <a href="/">ACCUEIL</a>
          <a href="/galerie">GALERIE</a>
          <a href="/decouvrir" className="active">
            DÉCOUVRIR
          </a>

          {currentUserId ? (
            <>
              <a href="/publier">PUBLIER</a>
              <a href="/compte">MON COMPTE</a>
            </>
          ) : (
            <a href="/connexion">CONNEXION</a>
          )}
        </nav>
      </header>

      <div className="discoverHeading">
        <span>EXPLORER LES ARCHIVES</span>
        <span>FAITES DÉFILER ↓</span>
      </div>

      {loading ? (
        <div className="status">Chargement des archives...</div>
      ) : error ? (
        <div className="status">{error}</div>
      ) : posts.length === 0 ? (
        <div className="status">
          Aucune publication pour le moment.
        </div>
      ) : (
        <div className="discoverFeed" ref={containerRef}>
          {posts.map((post) => (
            <article className="discoverPost" key={post.id}>
              <div className="discoverMedia">
                {post.media_type === "video" ? (
                  <video
                    src={post.media_url}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={post.media_url}
                    alt={post.caption || "Archive photographique"}
                    loading="lazy"
                  />
                )}
              </div>

              <div className="discoverGradient" />

              <div className="discoverInfo">
                <p className="discoverAuthor">
                  @{post.username}
                </p>

                <p className="discoverDate">
                  {formatDate(post.event_date)}
                  {" · "}
                  {post.city || "Lieu non précisé"}
                </p>

                {post.caption && (
                  <p className="discoverCaption">
                    {post.caption}
                  </p>
                )}
              </div>

              <button
                type="button"
                className={`likeButton ${
                  likedPosts.includes(post.id) ? "liked" : ""
                }`}
                onClick={() => toggleLike(post.id)}
                disabled={likingPost === post.id}
                aria-label={
                  likedPosts.includes(post.id)
                    ? "Retirer votre J'aime"
                    : "Aimer cette publication"
                }
              >
                <span className="heart">
                  {likedPosts.includes(post.id) ? "♥" : "♡"}
                </span>
                <span className="likeCount">
                  {likeCounts[post.id] || 0}
                </span>
              </button>

              <div className="discoverCounter">
                <span>ARCHIVE</span>
              </div>
            </article>
          ))}
        </div>
      )}

      <style jsx>{`
        .discoverPage {
          height: 100vh;
          height: 100dvh;
          overflow: hidden;
          background: #090909;
          display: flex;
          flex-direction: column;
        }

        .top {
          flex-shrink: 0;
        }

        .active {
          color: white !important;
        }

        .discoverHeading {
          flex-shrink: 0;
          display: flex;
          justify-content: space-between;
          padding: 13px 6vw;
          border-bottom: 1px solid #292929;
          color: #888;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .discoverFeed {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          scroll-snap-type: y mandatory;
          overscroll-behavior-y: contain;
          scrollbar-width: none;
        }

        .discoverFeed::-webkit-scrollbar {
          display: none;
        }

        .discoverPost {
          position: relative;
          height: 100%;
          min-height: 100%;
          scroll-snap-align: start;
          scroll-snap-stop: always;
          display: flex;
          justify-content: center;
          align-items: center;
          background: #050505;
          overflow: hidden;
        }

        .discoverMedia {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 15px;
        }

        .discoverMedia img,
        .discoverMedia video {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          border-radius: 6px;
        }

        .discoverGradient {
          position: absolute;
          inset: 40% 0 0;
          pointer-events: none;
          background: linear-gradient(
            to bottom,
            transparent,
            rgba(0, 0, 0, 0.35) 35%,
            rgba(0, 0, 0, 0.88)
          );
        }

        .discoverInfo {
          position: absolute;
          z-index: 2;
          left: 6vw;
          right: 100px;
          bottom: 35px;
          max-width: 650px;
          pointer-events: none;
        }

        .discoverAuthor {
          font-size: 15px;
          font-weight: 800;
          margin: 0 0 10px;
        }

        .discoverDate {
          font: 11px 'DM Mono', monospace;
          color: #ddd;
          margin-bottom: 12px;
        }

        .discoverCaption {
          font-size: 13px;
          line-height: 1.6;
          white-space: pre-wrap;
          color: #eee;
        }

        .likeButton {
          position: absolute;
          z-index: 3;
          right: 6vw;
          bottom: 105px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
          padding: 10px;
          border: none;
          background: transparent;
          color: white;
          cursor: pointer;
          font-family: inherit;
        }

        .heart {
          font-size: 38px;
          line-height: 1;
          transition: transform 0.2s ease, color 0.2s ease;
        }

        .likeButton:active .heart {
          transform: scale(1.3);
        }

        .likeButton.liked .heart {
          color: #ff3b5c;
        }

        .likeCount {
          font: 11px 'DM Mono', monospace;
          color: white;
        }

        .discoverCounter {
          position: absolute;
          z-index: 2;
          right: 6vw;
          bottom: 40px;
          color: #aaa;
          font: 9px 'DM Mono', monospace;
          letter-spacing: 1px;
          writing-mode: vertical-rl;
        }

        .status {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #888;
          font-size: 13px;
          padding: 20px;
          text-align: center;
        }

        @media (max-width: 600px) {
          .top {
            padding: 0 14px;
          }

          nav {
            gap: 10px;
          }

          nav a {
            font-size: 8px;
          }

          .discoverHeading {
            padding: 12px 18px;
            font-size: 8px;
          }

          .discoverInfo {
            left: 20px;
            right: 75px;
            bottom: 25px;
          }

          .discoverCounter {
            right: 18px;
            bottom: 30px;
          }

          .likeButton {
            right: 12px;
            bottom: 95px;
          }

          .discoverMedia {
            padding: 5px;
          }
        }
      `}</style>
    </main>
  );
}
