
"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import VideoPlayer from "./VideoPlayer";
import { usePostViews } from "./usePostViews";
import { useDiscoverPosts } from "./useDiscoverPosts";
import { useDiscoverLikes } from "./useDiscoverLikes";
import { useDiscoverSaves } from "./useDiscoverSaves";

export default function Decouvrir() {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [userLoaded, setUserLoaded] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const { posts, loading, error, loadPosts } = useDiscoverPosts();

  const { initializeViewedPosts, markAsViewed } =
    usePostViews(currentUserId);

  const {
    likeCounts,
    likedPosts,
    likingPost,
    loadLikes,
    toggleLike,
  } = useDiscoverLikes(currentUserId);

  const {
    savedPosts,
    savingPost,
    loadSavedPosts,
    toggleSave,
  } = useDiscoverSaves(currentUserId);

  // Récupération du compte connecté.
  useEffect(() => {
    async function loadUser() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      setCurrentUserId(user?.id || null);
      setUserLoaded(true);
    }

    loadUser();
  }, []);

  // Chargement des publications, des vues, des J’aime et des enregistrements.
  useEffect(() => {
    if (!userLoaded) return;

    async function initializeFeed() {
      const supabase = createClient();

      let viewedIds: string[] = [];

      if (currentUserId) {
        const { data: views, error: viewsError } = await supabase
          .from("post_views")
          .select("post_id")
          .eq("user_id", currentUserId);

        if (viewsError) {
          console.error("Erreur historique :", viewsError.message);
          return;
        }

        viewedIds = (views || []).map((view) => view.post_id);
      }

      initializeViewedPosts(viewedIds);

      await loadPosts(currentUserId);

      const { data: publications, error: publicationsError } =
        await supabase
          .from("posts")
          .select("id")
          .eq("published", true)
          .order("created_at", { ascending: false })
          .limit(200);

      if (publicationsError) {
        console.error("Erreur de chargement des publications :", publicationsError);
        return;
      }

      const availableIds = (publications || [])
        .map((post) => post.id)
        .filter((id) => !viewedIds.includes(id));

      await Promise.all([
        loadLikes(availableIds),
        loadSavedPosts(availableIds),
      ]);
    }

    initializeFeed();
  }, [
    userLoaded,
    currentUserId,
    initializeViewedPosts,
    loadPosts,
    loadLikes,
    loadSavedPosts,
  ]);

  // Détection des photos et vidéos visibles.
  useEffect(() => {
    const container = containerRef.current;

    if (!container || loading || posts.length === 0) return;

    const timers = new Map<Element, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const article = entry.target as HTMLElement;
          const video = article.querySelector("video");

          if (entry.isIntersecting) {
            if (!video) {
              const postId = article.dataset.postId;
              if (postId) markAsViewed(postId);
              return;
            }

            video.play().then(() => {
              if (timers.has(article)) return;

              const timer = window.setTimeout(() => {
                if (!video.paused) {
                  const postId = article.dataset.postId;
                  if (postId) markAsViewed(postId);
                }

                timers.delete(article);
              }, 2000);

              timers.set(article, timer);
            }).catch(() => {});
          } else {
            const timer = timers.get(article);

            if (timer !== undefined) {
              window.clearTimeout(timer);
              timers.delete(article);
            }

            if (video) {
              video.pause();
              video.currentTime = 0;
            }
          }
        });
      },
      {
        root: container,
        threshold: 0.1,
      }
    );

    container.querySelectorAll(".discoverPost").forEach((article) => {
      observer.observe(article);
    });

    return () => {
      observer.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, [posts, loading, markAsViewed]);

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

      {!userLoaded || loading ? (
        <div className="status">Chargement des archives...</div>
      ) : error ? (
        <div className="status">{error}</div>
      ) : posts.length === 0 ? (
        <div className="status">
          {currentUserId
            ? "Vous avez découvert toutes les archives disponibles."
            : "Aucune publication pour le moment."}
        </div>
      ) : (
        <div className="discoverFeed" ref={containerRef}>
          {posts.map((post) => (
            <article
              className="discoverPost"
              key={post.id}
              data-post-id={post.id}
            >
              <div className="discoverMedia">
                {post.media_type === "video" ? (
                  <VideoPlayer src={post.media_url} />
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

              <div className="discoverActions">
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

                <button
                  type="button"
                  className={`saveButton ${
                    savedPosts.includes(post.id) ? "saved" : ""
                  }`}
                  onClick={() => toggleSave(post.id)}
                  disabled={savingPost === post.id}
                  aria-label={
                    savedPosts.includes(post.id)
                      ? "Retirer des publications enregistrées"
                      : "Enregistrer cette publication"
                  }
                  title={
                    savedPosts.includes(post.id)
                      ? "Publication enregistrée"
                      : "Enregistrer"
                  }
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="29"
                    height="29"
                    fill={savedPosts.includes(post.id) ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-4-6 4V4.75Z" />
                  </svg>

                  <span className="saveLabel">
                    {savingPost === post.id
                      ? "..."
                      : savedPosts.includes(post.id)
                        ? "ENREGISTRÉ"
                        : "ENREGISTRER"}
                  </span>
                </button>
              </div>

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

        .discoverMedia img {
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
          right: 110px;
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

        .discoverActions {
          position: absolute;
          z-index: 3;
          right: 6vw;
          bottom: 95px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
        }

        .likeButton,
        .saveButton {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 5px;
          padding: 8px;
          border: none;
          background: transparent;
          color: white;
          cursor: pointer;
          font-family: inherit;
        }

        .likeButton:disabled,
        .saveButton:disabled {
          opacity: 0.5;
          cursor: wait;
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

        .saveButton {
          color: white;
          transition: color 0.2s ease;
        }

        .saveButton.saved {
          color: #ff4058;
        }

        .saveButton:active svg {
          transform: scale(1.15);
        }

        .saveLabel {
          font: 8px 'DM Mono', monospace;
          letter-spacing: 0.5px;
          white-space: nowrap;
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
            right: 85px;
            bottom: 25px;
          }

          .discoverActions {
            right: 12px;
            bottom: 85px;
            gap: 16px;
          }

          .discoverCounter {
            right: 18px;
            bottom: 30px;
          }

          .discoverMedia {
            padding: 5px;
          }
        }
      `}</style>
    </main>
  );
}
