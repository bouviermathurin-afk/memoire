
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { CSSProperties, FormEvent } from "react";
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

export default function GalerieFeed({
  posts: initialPosts,
  currentUserId,
}: {
  posts: Post[];
  currentUserId: string | null;
}) {
  const [posts, setPosts] = useState(initialPosts);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  const [editDate, setEditDate] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editCaption, setEditCaption] = useState("");

  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");

  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [likedPosts, setLikedPosts] = useState<string[]>([]);
  const [likingPost, setLikingPost] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [usernames, setUsernames] = useState<Record<string, string>>({});

  const gridRef = useRef<HTMLDivElement>(null);

  const {
    savedPosts,
    savingPost,
    loadSavedPosts,
    toggleSave,
  } = useDiscoverSaves(currentUserId);

  const isOwner =
    !!currentUserId && selectedPost?.user_id === currentUserId;

  function normalizeText(value: string) {
    return value
      .trim()
      .toLocaleLowerCase("fr")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function tokenize(value: string) {
    return normalizeText(value)
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean);
  }

  const resizeGridItems = useCallback(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const styles = window.getComputedStyle(grid);
    const rowHeight = parseFloat(styles.getPropertyValue("grid-auto-rows"));
    const rowGap = parseFloat(styles.getPropertyValue("row-gap"));

    if (!rowHeight) return;

    const cards = grid.querySelectorAll<HTMLElement>(".galleryCard");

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

    grid.querySelectorAll(".galleryCard").forEach((card) => {
      observer.observe(card);
    });

    return () => {
      cancelAnimationFrame(animationFrame);
      observer.disconnect();
    };
  }, [posts, searchTerm, resizeGridItems]);

  useEffect(() => {
    const s = createClient();

    async function loadLikes() {
      const { data } = await s
        .from("post_likes")
        .select("post_id,user_id");

      if (!data) return;

      const counts: Record<string, number> = {};
      const liked: string[] = [];

      data.forEach((like) => {
        counts[like.post_id] = (counts[like.post_id] || 0) + 1;

        if (like.user_id === currentUserId) {
          liked.push(like.post_id);
        }
      });

      setLikeCounts(counts);
      setLikedPosts(liked);
    }

    loadLikes();
  }, [currentUserId]);

  useEffect(() => {
    if (!currentUserId) return;

    loadSavedPosts();
  }, [currentUserId, loadSavedPosts]);

  useEffect(() => {
    const s = createClient();

    async function loadUsernames() {
      const userIds = Array.from(
        new Set(posts.map((post) => post.user_id))
      );

      if (userIds.length === 0) return;

      const { data } = await s
        .from("profiles")
        .select("id,username")
        .in("id", userIds);

      if (!data) return;

      const result: Record<string, string> = {};

      data.forEach((profile) => {
        result[profile.id] = profile.username;
      });

      setUsernames(result);
    }

    loadUsernames();
  }, [posts]);

  function openPost(post: Post) {
    setSelectedPost(post);
    setEditDate(post.event_date || "");
    setEditCity(post.city || "");
    setEditCaption(post.caption || "");
    setEditing(false);
    setMessage("");
  }

  function closePost() {
    setSelectedPost(null);
    setEditing(false);
    setMessage("");
  }

  async function toggleLike(postId: string) {
    if (!currentUserId || likingPost) return;

    const s = createClient();
    setLikingPost(postId);

    const alreadyLiked = likedPosts.includes(postId);

    if (alreadyLiked) {
      const { error } = await s
        .from("post_likes")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", currentUserId);

      if (!error) {
        setLikedPosts((current) =>
          current.filter((id) => id !== postId)
        );

        setLikeCounts((current) => ({
          ...current,
          [postId]: Math.max((current[postId] || 1) - 1, 0),
        }));
      }
    } else {
      const { error } = await s
        .from("post_likes")
        .insert({
          post_id: postId,
          user_id: currentUserId,
        });

      if (!error) {
        setLikedPosts((current) => [...current, postId]);

        setLikeCounts((current) => ({
          ...current,
          [postId]: (current[postId] || 0) + 1,
        }));
      }
    }

    setLikingPost(null);
  }

  async function saveChanges(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!selectedPost || !currentUserId || !isOwner) return;

    setEditing(true);
    setMessage("Enregistrement...");

    const s = createClient();

    const { error } = await s
      .from("posts")
      .update({
        event_date: editDate,
        city: editCity.trim(),
        caption: editCaption.trim() || null,
      })
      .eq("id", selectedPost.id)
      .eq("user_id", currentUserId);

    if (error) {
      setMessage("Impossible de modifier la publication.");
      setEditing(false);
      return;
    }

    const updatedPost = {
      ...selectedPost,
      event_date: editDate,
      city: editCity.trim(),
      caption: editCaption.trim() || null,
    };

    setPosts((current) =>
      current.map((post) =>
        post.id === selectedPost.id ? updatedPost : post
      )
    );

    setSelectedPost(updatedPost);
    setMessage("Publication modifiée.");
    setEditing(false);
  }

  async function deletePost() {
    if (!selectedPost || !currentUserId || !isOwner || deleting) return;

    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer cette publication ?"
    );

    if (!confirmed) return;

    setDeleting(true);
    setMessage("Suppression...");

    const s = createClient();

    try {
      const mediaUrl = new URL(selectedPost.media_url);
      const path = mediaUrl.pathname.split("/archives/")[1];

      if (path) {
        await s.storage
          .from("archives")
          .remove([decodeURIComponent(path)]);
      }

      const { error } = await s
        .from("posts")
        .delete()
        .eq("id", selectedPost.id)
        .eq("user_id", currentUserId);

      if (error) {
        setMessage("Impossible de supprimer la publication.");
        setDeleting(false);
        return;
      }

      setPosts((current) =>
        current.filter((post) => post.id !== selectedPost.id)
      );

      setSelectedPost(null);
      setMessage("");
    } catch (error) {
      console.error(error);
      setMessage("Une erreur est survenue pendant la suppression.");
    }

    setDeleting(false);
  }

  const filteredPosts = posts.filter((post) => {
    if (!searchTerm.trim()) return true;

    const terms = tokenize(searchTerm);

    const content = normalizeText(
      [
        post.caption || "",
        post.city || "",
        post.event_date || "",
        usernames[post.user_id] || "",
      ].join(" ")
    );

    return terms.every((term) => content.includes(term));
  });

  function formatDate(date: string | null) {
    if (!date) return "Date non renseignée";

    return new Date(`${date}T00:00:00`).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  function getLicenseLabel(license: string | null) {
    if (!license || license === "all-rights-reserved") {
      return "Tous droits réservés";
    }

    return license;
  }

  return (
    <>
      <div className="gallerySearch">
        <input
          type="search"
          placeholder="Rechercher une publication, une ville..."
          value={searchInput}
          onChange={(e) => {
            setSearchInput(e.target.value);
            setSearchTerm(e.target.value);
          }}
          aria-label="Rechercher dans la galerie"
        />
      </div>

      {filteredPosts.length === 0 ? (
        <p className="notice">
          Aucune publication trouvée.
        </p>
      ) : (
        <div className="galleryGrid" ref={gridRef}>
          {filteredPosts.map((post) => (
            <article
              className="galleryCard"
              key={post.id}
              onClick={() => openPost(post)}
            >
              <div className="galleryMedia">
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
                  />
                )}
              </div>

              <div className="galleryCardContent">
                <p className="galleryCardCaption">
                  {post.caption || " "}
                </p>

                <div className="galleryCardMeta">
                  <span>{post.city || "Lieu non renseigné"}</span>
                  <span>{formatDate(post.event_date)}</span>
                </div>

                <div className="galleryCardActions">
                  <button
                    type="button"
                    className={
                      likedPosts.includes(post.id) ? "liked" : ""
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleLike(post.id);
                    }}
                    disabled={!currentUserId || likingPost === post.id}
                  >
                    {likedPosts.includes(post.id) ? "♥" : "♡"}
                    {" "}
                    {likeCounts[post.id] || 0}
                  </button>

                  <button
                    type="button"
                    className={
                      savedPosts.includes(post.id) ? "saved" : ""
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSave(post.id);
                    }}
                    disabled={!currentUserId || savingPost === post.id}
                  >
                    {savedPosts.includes(post.id) ? "★" : "☆"}
                    {" "}
                    {savedPosts.includes(post.id)
                      ? "ENREGISTRÉ"
                      : "ENREGISTRER"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedPost && (
        <div
          className="galleryModal"
          onClick={closePost}
          role="presentation"
        >
          <div
            className="galleryModalContent"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <button
              type="button"
              className="galleryClose"
              onClick={closePost}
              aria-label="Fermer"
            >
              ×
            </button>

            <div className="galleryModalMedia">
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

            <div className="galleryModalInfo">
              <a
                className="galleryAuthor"
                href={`/profil/${selectedPost.user_id}`}
              >
                @{usernames[selectedPost.user_id] || "Utilisateur"}
              </a>

              {selectedPost.caption && (
                <p className="galleryCaption">
                  {selectedPost.caption}
                </p>
              )}

              <div className="publicDetails">
                <p className="galleryDate">
                  {formatDate(selectedPost.event_date)}
                </p>
                <p className="galleryCity">
                  {selectedPost.city || "Lieu non renseigné"}
                </p>
              </div>

              <div className="licenseDetails">
                <p className="galleryLabel">
                  DROITS D'UTILISATION
                </p>
                <p className="licenseValue">
                  {getLicenseLabel(selectedPost.cc_license)}
                </p>
              </div>

              <div className="galleryModalActions">
                <button
                  type="button"
                  className={
                    likedPosts.includes(selectedPost.id) ? "liked" : ""
                  }
                  onClick={() => toggleLike(selectedPost.id)}
                  disabled={
                    !currentUserId ||
                    likingPost === selectedPost.id
                  }
                >
                  {likedPosts.includes(selectedPost.id) ? "♥" : "♡"}
                  {" "}
                  {likeCounts[selectedPost.id] || 0} J'AIME
                </button>

                <button
                  type="button"
                  className={
                    savedPosts.includes(selectedPost.id) ? "saved" : ""
                  }
                  onClick={() => toggleSave(selectedPost.id)}
                  disabled={
                    !currentUserId ||
                    savingPost === selectedPost.id
                  }
                >
                  {savedPosts.includes(selectedPost.id)
                    ? "★ ENREGISTRÉ"
                    : "☆ ENREGISTRER"}
                </button>
              </div>

              {isOwner ? (
                <>
                  <p className="eyebrow">
                    MODIFIER LA PUBLICATION
                  </p>

                  <form
                    className="editPostForm"
                    onSubmit={saveChanges}
                  >
                    <label htmlFor="edit-date">DATE</label>
                    <input
                      id="edit-date"
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                    />

                    <label htmlFor="edit-city">LIEU</label>
                    <input
                      id="edit-city"
                      type="text"
                      value={editCity}
                      onChange={(e) => setEditCity(e.target.value)}
                    />

                    <label htmlFor="edit-caption">LÉGENDE</label>
                    <textarea
                      id="edit-caption"
                      value={editCaption}
                      onChange={(e) => setEditCaption(e.target.value)}
                    />

                    <button
                      type="submit"
                      className="button"
                      disabled={editing}
                    >
                      {editing ? "ENREGISTREMENT..." : "ENREGISTRER"}
                    </button>
                  </form>

                  <button
                    type="button"
                    className="deletePostButton"
                    onClick={deletePost}
                    disabled={deleting}
                  >
                    {deleting ? "SUPPRESSION..." : "SUPPRIMER LA PUBLICATION"}
                  </button>
                </>
              ) : null}

              {message && (
                <p className="notice">{message}</p>
              )}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .gallerySearch {
          width: 100%;
          max-width: 560px;
          margin: 0 auto 35px;
        }

        .gallerySearch input {
          width: 100%;
          padding: 14px 16px;
          background: #141414;
          border: 1px solid #292929;
          color: white;
          font: 13px Manrope, Arial, sans-serif;
          outline: none;
        }

        .galleryGrid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          grid-auto-rows: 8px;
          gap: 18px;
          align-items: start;
        }

        .galleryCard {
          min-width: 0;
          background: #111;
          border: 1px solid #252525;
          cursor: pointer;
          overflow: hidden;
          transition: border-color 0.2s ease;
        }

        .galleryCard:hover {
          border-color: #777;
        }

        .galleryMedia {
          width: 100%;
          overflow: hidden;
          background: #080808;
        }

        .galleryMedia img,
        .galleryMedia video {
          display: block;
          width: 100%;
          height: auto;
          object-fit: cover;
        }

        .galleryCardContent {
          padding: 14px;
        }

        .galleryCardCaption {
          color: #eee;
          font-size: 13px;
          line-height: 1.6;
          margin: 0 0 12px;
          overflow-wrap: anywhere;
        }

        .galleryCardMeta {
          display: flex;
          flex-direction: column;
          gap: 5px;
          color: #999;
          font: 10px 'DM Mono', monospace;
          text-transform: uppercase;
        }

        .galleryCardActions {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-top: 14px;
          padding-top: 10px;
          border-top: 1px solid #292929;
        }

        .galleryCardActions button,
        .galleryModalActions button {
          border: 0;
          background: transparent;
          color: #aaa;
          font: 10px 'DM Mono', monospace;
          cursor: pointer;
        }

        .galleryCardActions button:disabled,
        .galleryModalActions button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .liked {
          color: #e65c66 !important;
        }

        .saved {
          color: #e2c47a !important;
        }

        .galleryModal {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          background: rgba(0, 0, 0, 0.88);
          overflow-y: auto;
        }

        .galleryModalContent {
          position: relative;
          display: grid;
          grid-template-columns: minmax(0, 1.3fr) minmax(280px, 0.7fr);
          width: 100%;
          max-width: 1100px;
          max-height: 90vh;
          background: #101010;
          border: 1px solid #292929;
          overflow: auto;
        }

        .galleryClose {
          position: absolute;
          z-index: 3;
          top: 12px;
          right: 12px;
          width: 38px;
          height: 38px;
          border: 1px solid #444;
          border-radius: 50%;
          background: rgba(0, 0, 0, 0.75);
          color: white;
          font-size: 25px;
          cursor: pointer;
        }

        .galleryModalMedia {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 300px;
          background: #050505;
        }

        .galleryModalMedia img,
        .galleryModalMedia video {
          display: block;
          width: 100%;
          max-height: 85vh;
          object-fit: contain;
        }

        .galleryModalInfo {
          padding: 30px 24px;
          overflow-y: auto;
        }

        .galleryAuthor {
          color: white;
          font: 12px 'DM Mono', monospace;
          text-decoration: none;
        }

        .galleryCaption {
          margin: 18px 0;
          color: #ddd;
          font-size: 14px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .publicDetails {
          padding-top: 8px;
        }

        .galleryDate,
        .galleryCity {
          margin: 7px 0;
          color: #999;
          font: 11px 'DM Mono', monospace;
        }

        .licenseDetails {
          margin: 18px 0;
          padding: 12px 0;
          border-top: 1px solid #292929;
          border-bottom: 1px solid #292929;
        }

        .licenseDetails .galleryLabel {
          margin-top: 0;
        }

        .galleryLabel {
          margin: 0;
          color: #999;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .licenseValue {
          margin: 8px 0 0;
          color: #ddd;
          font: 12px 'DM Mono', monospace;
          overflow-wrap: anywhere;
        }

        .galleryModalActions {
          display: flex;
          gap: 20px;
          padding: 16px 0;
          margin-bottom: 20px;
          border-top: 1px solid #292929;
          border-bottom: 1px solid #292929;
        }

        .eyebrow {
          margin: 25px 0 15px;
          color: #aaa;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .editPostForm {
          display: grid;
          gap: 10px;
        }

        .editPostForm label {
          margin-top: 8px;
          color: #999;
          font: 10px 'DM Mono', monospace;
        }

        .editPostForm input,
        .editPostForm textarea {
          width: 100%;
          padding: 12px;
          background: #171717;
          border: 1px solid #333;
          color: white;
          font: 13px Manrope, Arial, sans-serif;
        }

        .editPostForm textarea {
          min-height: 90px;
          resize: vertical;
        }

        .button {
          padding: 14px 18px;
          background: white;
          border: 1px solid white;
          color: black;
          font: 11px 'DM Mono', monospace;
          cursor: pointer;
        }

        .button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .deletePostButton {
          width: 100%;
          margin-top: 15px;
          padding: 13px;
          background: transparent;
          border: 1px solid #743b3b;
          color: #d98b8b;
          font: 10px 'DM Mono', monospace;
          cursor: pointer;
        }

        .deletePostButton:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .notice {
          color: #ccc;
          font-size: 12px;
          line-height: 1.6;
        }

        @media (max-width: 800px) {
          .galleryGrid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .galleryModalContent {
            grid-template-columns: 1fr;
            max-width: 600px;
          }

          .galleryModalMedia img,
          .galleryModalMedia video {
            max-height: 55vh;
          }

          .galleryModalInfo {
            padding: 24px 18px;
          }
        }

        @media (max-width: 480px) {
          .galleryGrid {
            grid-template-columns: 1fr;
          }

          .galleryModal {
            padding: 10px;
          }

          .galleryModalContent {
            max-height: 95vh;
          }
        }
      `}</style>
    </>
  );
}
