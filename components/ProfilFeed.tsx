
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useDiscoverSaves } from "@/app/decouvrir/useDiscoverSaves";

type Post = {
  id: string;
  user_id: string;
  media_url: string;
  media_type: string;
  caption: string | null;
  city: string | null;
  event_date: string | null;
  created_at: string;
  cc_license: string | null;
};

export default function ProfilFeed({
  posts: initialPosts,
  currentUserId,
}: {
  posts: Post[];
  currentUserId: string | null;
}) {
  const [posts, setPosts] = useState(initialPosts);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [likedPosts, setLikedPosts] = useState<string[]>([]);
  const [likingPost, setLikingPost] = useState<string | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);

  const {
    savedPosts,
    savingPost,
    loadSavedPosts,
    toggleSave,
  } = useDiscoverSaves(currentUserId);

  const isOwner =
    !!currentUserId && selectedPost?.user_id === currentUserId;

  const resizeGridItems = useCallback(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const styles = window.getComputedStyle(grid);
    const rowHeight = parseFloat(styles.getPropertyValue("grid-auto-rows"));
    const rowGap = parseFloat(styles.getPropertyValue("row-gap"));

    if (!rowHeight) return;

    const cards = grid.querySelectorAll<HTMLElement>(".profileCard");

    cards.forEach((card) => {
      const contentHeight = card.getBoundingClientRect().height;
      const rowSpan = Math.ceil(
        (contentHeight + rowGap) / (rowHeight + rowGap)
      );

      card.style.gridRowEnd = `span ${rowSpan}`;
    });
  }, []);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    let animationFrame = requestAnimationFrame(resizeGridItems);

    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(animationFrame);
      animationFrame = requestAnimationFrame(resizeGridItems);
    });

    observer.observe(grid);

    grid.querySelectorAll("img, video").forEach((media) => {
      observer.observe(media);
    });

    return () => {
      cancelAnimationFrame(animationFrame);
      observer.disconnect();
    };
  }, [posts, resizeGridItems]);

  useEffect(() => {
    async function loadLikes() {
      if (posts.length === 0) {
        setLikeCounts({});
        setLikedPosts([]);
        return;
      }

      const supabase = createClient();
      const postIds = posts.map((post) => post.id);

      const { data, error } = await supabase
        .from("likes")
        .select("post_id,user_id")
        .in("post_id", postIds);

      if (error) {
        console.error("Erreur chargement likes :", error.message);
        return;
      }

      const counts: Record<string, number> = {};
      const liked: string[] = [];

      for (const like of data || []) {
        counts[like.post_id] = (counts[like.post_id] || 0) + 1;

        if (currentUserId && like.user_id === currentUserId) {
          liked.push(like.post_id);
        }
      }

      setLikeCounts(counts);
      setLikedPosts(liked);
    }

    loadLikes();
  }, [posts, currentUserId]);

  useEffect(() => {
    loadSavedPosts(posts.map((post) => post.id));
  }, [posts, loadSavedPosts]);

  function formatDate(date: string | null) {
    if (!date) return "Date non renseignée";

    const parsedDate = new Date(date + "T00:00:00");

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date non renseignée";
    }

    return parsedDate.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }

  function formatLicense(license: string | null) {
    if (!license || license === "all-rights-reserved") {
      return "Tous droits réservés";
    }

    return license;
  }

  async function toggleLike(postId: string) {
    if (!currentUserId) {
      alert("Connectez-vous pour aimer une publication.");
      return;
    }

    if (likingPost === postId) return;

    setLikingPost(postId);

    const supabase = createClient();
    const alreadyLiked = likedPosts.includes(postId);

    if (alreadyLiked) {
      const { error } = await supabase
        .from("likes")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", currentUserId);

      if (error) {
        alert("Impossible de retirer le like : " + error.message);
      } else {
        setLikedPosts((current) =>
          current.filter((id) => id !== postId)
        );

        setLikeCounts((current) => ({
          ...current,
          [postId]: Math.max(0, (current[postId] || 0) - 1),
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
        alert("Impossible d'ajouter le like : " + error.message);
      } else {
        setLikedPosts((current) => [...current, postId]);

        setLikeCounts((current) => ({
          ...current,
          [postId]: (current[postId] || 0) + 1,
        }));
      }
    }

    setLikingPost(null);
  }

  return (
    <>
      {posts.length === 0 ? (
        <p className="empty">
          Cet utilisateur n'a pas encore publié.
        </p>
      ) : (
        <div className="profileGrid" ref={gridRef}>
          {posts.map((post) => {
            const liked = likedPosts.includes(post.id);
            const saved = savedPosts.includes(post.id);

            return (
              <div className="profileCard" key={post.id}>
                <button
                  type="button"
                  className="profileItem"
                  onClick={() => setSelectedPost(post)}
                  aria-label="Afficher la publication"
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
                      alt={post.caption || "Publication"}
                      loading="lazy"
                      onLoad={resizeGridItems}
                    />
                  )}
                </button>

                <div className="profileCardActions">
                  <button
                    type="button"
                    className={`likeButton ${liked ? "liked" : ""}`}
                    onClick={() => toggleLike(post.id)}
                    disabled={likingPost === post.id}
                    aria-label={liked ? "Retirer le like" : "Aimer"}
                  >
                    <span>{liked ? "♥" : "♡"}</span>
                    <span>{likeCounts[post.id] || 0}</span>
                  </button>

                  <div className="postInfo">
                    <span>{post.city || "Lieu non précisé"}</span>
                    <span>{formatDate(post.event_date)}</span>
                  </div>

                  <button
                    type="button"
                    className={`bookmarkButton ${saved ? "saved" : ""}`}
                    onClick={() => toggleSave(post.id)}
                    disabled={savingPost === post.id}
                    aria-label={
                      saved
                        ? "Retirer des enregistrements"
                        : "Enregistrer la publication"
                    }
                    title="Enregistrer"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="29"
                      height="29"
                      fill={saved ? "currentColor" : "none"}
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
      )}

      {selectedPost && (
        <div
          className="profileOverlay"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="profileModal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="profileMedia">
              {selectedPost.media_type === "video" ? (
                <video
                  src={selectedPost.media_url}
                  controls
                  autoPlay
                  playsInline
                />
              ) : (
                <img
                  src={selectedPost.media_url}
                  alt={selectedPost.caption || "Publication"}
                />
              )}
            </div>

            <div className="profileDetails">
              <div className="detailsHeader">
                <strong>MÉMOIRE.</strong>
                <button
                  type="button"
                  className="closeProfile"
                  onClick={() => setSelectedPost(null)}
                  aria-label="Fermer"
                >
                  ×
                </button>
              </div>

              <div className="modalActions">
                <button
                  type="button"
                  className={`modalLike ${
                    likedPosts.includes(selectedPost.id) ? "liked" : ""
                  }`}
                  onClick={() => toggleLike(selectedPost.id)}
                  disabled={likingPost === selectedPost.id}
                >
                  <span>
                    {likedPosts.includes(selectedPost.id) ? "♥" : "♡"}
                  </span>
                  {likeCounts[selectedPost.id] || 0} J'AIME
                </button>

                <button
                  type="button"
                  className={`modalBookmark ${
                    savedPosts.includes(selectedPost.id) ? "saved" : ""
                  }`}
                  onClick={() => toggleSave(selectedPost.id)}
                  disabled={savingPost === selectedPost.id}
                  aria-label="Enregistrer cette publication"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="25"
                    height="25"
                    fill={
                      savedPosts.includes(selectedPost.id)
                        ? "currentColor"
                        : "none"
                    }
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-4-6 4V4.75Z" />
                  </svg>
                </button>
              </div>

              <div className="publicDetails">
                <p className="galleryCity">
                  {selectedPost.city || "Lieu non précisé"}
                </p>

                <p className="galleryDate">
                  {formatDate(selectedPost.event_date)}
                </p>

                <div className="licenseDetails">
                  <p className="licenseLabel">DROITS D'UTILISATION</p>
                  <p className="licenseValue">
                    {formatLicense(selectedPost.cc_license)}
                  </p>
                </div>

                {selectedPost.caption && (
                  <p className="galleryCaption">
                    {selectedPost.caption}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .empty {
          color: #999;
          text-align: center;
          padding: 40px 10px;
        }

        .profileGrid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          grid-auto-rows: 10px;
          gap: 14px;
          width: 100%;
          align-items: start;
        }

        .profileCard {
          min-width: 0;
          grid-row-end: span 1;
        }

        .profileItem {
          display: block;
          width: 100%;
          height: auto;
          padding: 0;
          border: 0;
          background: transparent;
          overflow: hidden;
          cursor: pointer;
          border-radius: 6px;
          line-height: 0;
        }

        .profileItem img,
        .profileItem video {
          display: block;
          width: 100%;
          height: auto;
          object-fit: contain;
          border-radius: 6px;
        }

        .profileCardActions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }

        .likeButton,
        .bookmarkButton {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          margin-top: 7px;
          padding: 5px 8px;
          border: 0;
          background: transparent;
          color: #aaa;
          font-size: 12px;
          cursor: pointer;
        }

        .likeButton span:first-child {
          font-size: 21px;
        }

        .likeButton.liked,
        .modalLike.liked {
          color: #ed4545;
        }

        .postInfo {
          display: flex;
          flex: 1;
          min-width: 0;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 3px;
          margin-top: 7px;
          color: #aaa;
          font: 10px 'DM Mono', monospace;
          text-align: center;
          overflow-wrap: anywhere;
        }

        .postInfo span:last-child {
          color: #777;
        }

        .bookmarkButton {
          color: white;
          transition: color 0.2s ease;
        }

        .bookmarkButton.saved,
        .modalBookmark.saved {
          color: #ffd700;
        }

        .bookmarkButton:active svg,
        .modalBookmark:active svg {
          transform: scale(1.15);
        }

        .likeButton:disabled,
        .bookmarkButton:disabled,
        .modalLike:disabled,
        .modalBookmark:disabled {
          opacity: 0.5;
          cursor: wait;
        }

        .modalActions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 24px;
        }

        .modalLike,
        .modalBookmark {
          display: flex;
          align-items: center;
          gap: 9px;
          width: fit-content;
          padding: 9px 13px;
          background: #1b1b1b;
          border: 1px solid #333;
          border-radius: 5px;
          color: white;
          font: 11px 'DM Mono', monospace;
          cursor: pointer;
        }

        .modalLike span {
          font-size: 23px;
        }

        .modalBookmark {
          transition: color 0.2s ease;
        }

        .profileOverlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background: rgba(0, 0, 0, 0.94);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 25px;
          overflow-y: auto;
        }

        .profileModal {
          display: grid;
          grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.8fr);
          width: 100%;
          max-width: 1150px;
          min-height: 450px;
          background: #111;
          border: 1px solid #292929;
          margin: auto;
        }

        .profileMedia {
          min-width: 0;
          min-height: 450px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #050505;
          overflow: hidden;
          padding: 8px;
        }

        .profileMedia img,
        .profileMedia video {
          display: block;
          width: 100%;
          height: auto;
          max-width: 100%;
          max-height: 80vh;
          object-fit: contain;
          border-radius: 6px;
        }

        .profileDetails {
          display: flex;
          flex-direction: column;
          padding: 24px;
          min-width: 0;
        }

        .detailsHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #292929;
          padding-bottom: 18px;
          margin-bottom: 22px;
          font-size: 13px;
        }

        .closeProfile {
          border: 0;
          background: transparent;
          color: white;
          font-size: 27px;
          cursor: pointer;
        }

        .publicDetails {
          padding-top: 8px;
        }

        .galleryDate {
          color: #888;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .galleryCity {
          color: white;
          font-size: 15px;
        }

        .licenseDetails {
          margin: 18px 0;
          padding: 12px 0;
          border-top: 1px solid #292929;
          border-bottom: 1px solid #292929;
        }

        .licenseLabel {
          margin: 0;
          color: #888;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .licenseValue {
          margin: 8px 0 0;
          color: #ddd;
          font: 12px 'DM Mono', monospace;
          overflow-wrap: anywhere;
        }

        .galleryCaption {
          color: #bbb;
          font-size: 13px;
          line-height: 1.7;
          white-space: pre-wrap;
        }

        @media (max-width: 750px) {
          .profileGrid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .profileOverlay {
            padding: 10px;
          }

          .profileModal {
            grid-template-columns: 1fr;
          }

          .profileMedia {
            min-height: 250px;
          }

          .profileMedia img,
          .profileMedia video {
            max-height: 55vh;
          }

          .profileDetails {
            padding: 20px;
          }
        }
      `}</style>
    </>
  );
}
