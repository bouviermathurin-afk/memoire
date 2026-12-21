
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { CSSProperties, FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { useDiscoverSaves } from "@/app/decouvrir/useDiscoverSaves";

export type Post = {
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

type PublicationFeedProps = {
  posts: Post[];
  currentUserId: string | null;
  showSearch?: boolean;
  emptyMessage?: string;
};

export default function PublicationFeed({
  posts: initialPosts,
  currentUserId,
  showSearch = false,
  emptyMessage = "Aucune publication pour le moment.",
}: PublicationFeedProps) {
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

    const cards = grid.querySelectorAll<HTMLElement>(".publicationCard");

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
  }, [posts, searchTerm, resizeGridItems]);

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

  useEffect(() => {
    async function loadUsernames() {
      const userIds = [...new Set(posts.map((post) => post.user_id))];

      if (userIds.length === 0) {
        setUsernames({});
        return;
      }

      const supabase = createClient();

      const { data, error } = await supabase
        .from("profiles")
        .select("id, username")
        .in("id", userIds);

      if (error) {
        console.error("Erreur chargement des pseudos :", error.message);
        return;
      }

      const result: Record<string, string> = {};

      for (const profile of data || []) {
        result[profile.id] = profile.username || "";
      }

      setUsernames(result);
    }

    loadUsernames();
  }, [posts]);

  const sortedPosts = [...posts].sort((a, b) => {
    const likesDifference =
      (likeCounts[b.id] || 0) - (likeCounts[a.id] || 0);

    if (likesDifference !== 0) {
      return likesDifference;
    }

    return (
      new Date(b.created_at).getTime() -
      new Date(a.created_at).getTime()
    );
  });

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

  function clearSearch() {
    setSearchInput("");
    setSearchTerm("");
  }

  const canCancelSearch =
    Boolean(searchTerm) &&
    (!searchInput.trim() ||
      normalizeText(searchInput) === normalizeText(searchTerm));

  function launchSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (canCancelSearch) {
      clearSearch();
      return;
    }

    setSearchTerm(searchInput.trim());
  }

  const searchWords = tokenize(searchTerm);

  const filteredPosts = sortedPosts.filter((post) => {
    if (searchWords.length === 0) return true;

    const searchableFields = [
      usernames[post.user_id] || "",
      post.city || "",
      post.caption || "",
      post.event_date || "",
      formatDate(post.event_date),
      post.media_type || "",
      post.user_id || "",
    ];

    const availableWords = searchableFields.flatMap((field) =>
      tokenize(field)
    );

    return searchWords.every((word) =>
      availableWords.includes(word)
    );
  });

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

  function openPost(post: Post) {
    setSelectedPost(post);
    setEditDate(post.event_date || "");
    setEditCity(post.city || "");
    setEditCaption(post.caption || "");
    setMessage("");
  }

  function closePost() {
    setSelectedPost(null);
  }

  async function saveChanges() {
    if (!selectedPost || !currentUserId || !isOwner) return;

    if (!editDate || !editCity.trim()) {
      setMessage("La date et le lieu sont obligatoires.");
      return;
    }

    setEditing(true);
    setMessage("");

    const supabase = createClient();

    const { error } = await supabase
      .from("posts")
      .update({
        event_date: editDate,
        city: editCity.trim(),
        caption: editCaption.trim() || null,
      })
      .eq("id", selectedPost.id)
      .eq("user_id", currentUserId);

    setEditing(false);

    if (error) {
      setMessage("Erreur : " + error.message);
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
    setMessage("Modifications enregistrées.");
  }

  async function deletePost() {
    if (!selectedPost || !currentUserId || !isOwner || deleting) return;

    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer définitivement cette publication ?"
    );

    if (!confirmed) return;

    setDeleting(true);
    setMessage("");

    const supabase = createClient();

    let storagePath = "";

    try {
      const mediaUrl = new URL(selectedPost.media_url);
      const marker = "/storage/v1/object/public/archives/";
      const markerIndex = mediaUrl.pathname.indexOf(marker);

      if (markerIndex !== -1) {
        storagePath = decodeURIComponent(
          mediaUrl.pathname.slice(markerIndex + marker.length)
        );
      }
    } catch {
      setMessage("Impossible de retrouver le fichier.");
      setDeleting(false);
      return;
    }

    if (!storagePath) {
      setMessage("Chemin du fichier introuvable.");
      setDeleting(false);
      return;
    }

    const { error: storageError } = await supabase.storage
      .from("archives")
      .remove([storagePath]);

    if (storageError) {
      setMessage("Erreur fichier : " + storageError.message);
      setDeleting(false);
      return;
    }

    const { error: postError } = await supabase
      .from("posts")
      .delete()
      .eq("id", selectedPost.id)
      .eq("user_id", currentUserId);

    setDeleting(false);

    if (postError) {
      setMessage("Erreur publication : " + postError.message);
      return;
    }

    setPosts((current) =>
      current.filter((post) => post.id !== selectedPost.id)
    );

    closePost();
  }

  return (
    <>
      {showSearch && (
        <form className="publicationSearch" onSubmit={launchSearch}>
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Pseudo, lieu, date, description..."
            aria-label="Rechercher dans les publications"
          />

          <button
            type="submit"
            className="searchButton"
            disabled={!searchInput.trim() && !searchTerm}
          >
            {canCancelSearch ? "ANNULER" : "RECHERCHER"}
          </button>
        </form>
      )}

      {filteredPosts.length === 0 ? (
        <p className="muted">
          {searchTerm
            ? "Aucune publication ne correspond à votre recherche."
            : emptyMessage}
        </p>
      ) : (
        <div className="publicationGrid" ref={gridRef}>
          {filteredPosts.map((post) => {
            const liked = likedPosts.includes(post.id);
            const saved = savedPosts.includes(post.id);

            return (
              <div className="publicationCard" key={post.id}>
                <button
                  type="button"
                  className="publicationItem"
                  onClick={() => openPost(post)}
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

                <div className="publicationCardActions">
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

                  <div className="publicationPostInfo">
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
                    title={saved ? "Retirer des enregistrements" : "Enregistrer"}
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
          className="publicationOverlay"
          onClick={closePost}
        >
          <div
            className="publicationModal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="publicationMedia">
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

            <div className="publicationDetails">
              <div className="publicationDetailsHeader">
                <a
                  className="publicationAuthor"
                  href={`/profil/${selectedPost.user_id}`}
                >
                  @{usernames[selectedPost.user_id] || "Utilisateur"}
                </a>

                <button
                  type="button"
                  className="closePublication"
                  onClick={closePost}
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
                  aria-label={
                    savedPosts.includes(selectedPost.id)
                      ? "Retirer des publications enregistrées"
                      : "Enregistrer cette publication"
                  }
                  title="Enregistrer"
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

              {isOwner ? (
                <>
                  {/* Présentation du propriétaire : inchangée */}
                  <div className="publicDetails ownerPublicDetails">
                    <p className="publicationDate">
                      <span className="publicationLabel">
                        DATE DE LA MANIFESTATION
                      </span>
                      {formatDate(selectedPost.event_date)}
                    </p>

                    <p className="publicationCity">
                      <span className="publicationLabel">LIEU</span>
                      {selectedPost.city || "Lieu non précisé"}
                    </p>
                  </div>

                  <div className="licenseDetails">
                    <p className="publicationLabel">DROITS D'UTILISATION</p>
                    <p className="licenseValue">
                      {formatLicense(selectedPost.cc_license)}
                    </p>
                  </div>

                  <div className="descriptionDetails">
                    <p className="publicationLabel">DESCRIPTION</p>
                    <p className="publicationCaption">
                      {selectedPost.caption || "Aucune description."}
                    </p>
                  </div>

                  <div className="ownerEditing">
                    <p className="eyebrow">MODIFIER LA PUBLICATION</p>

                    <label className="publicationLabel">DATE</label>
                    <input
                      type="date"
                      value={editDate}
                      onChange={(event) => setEditDate(event.target.value)}
                      style={fieldStyle}
                    />

                    <label className="publicationLabel">LIEU</label>
                    <input
                      type="text"
                      placeholder="Ville"
                      value={editCity}
                      onChange={(event) => setEditCity(event.target.value)}
                      style={fieldStyle}
                    />

                    <label className="publicationLabel">DESCRIPTION</label>
                    <textarea
                      placeholder="Ajouter une description..."
                      value={editCaption}
                      onChange={(event) => setEditCaption(event.target.value)}
                      style={{
                        ...fieldStyle,
                        minHeight: "120px",
                        resize: "vertical",
                      }}
                    />

                    {message && <p className="notice">{message}</p>}

                    <button
                      type="button"
                      className="button"
                      onClick={saveChanges}
                      disabled={editing || deleting}
                      style={{ width: "100%", marginTop: "15px" }}
                    >
                      {editing ? "ENREGISTREMENT..." : "ENREGISTRER"}
                    </button>

                    <button
                      type="button"
                      onClick={deletePost}
                      disabled={editing || deleting}
                      className="deletePublication"
                    >
                      {deleting
                        ? "SUPPRESSION..."
                        : "SUPPRIMER LA PUBLICATION"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Présentation des publications des autres utilisateurs */}
                  <div className="publicDetails otherPublicDetails">
                    <p className="publicationCity otherPublicationCity">
                      {(selectedPost.city || "Lieu non précisé").toLocaleUpperCase("fr")}
                    </p>

                    <p className="publicationDate otherPublicationDate">
                      {formatDate(selectedPost.event_date)}
                    </p>
                  </div>

                  <div className="licenseDetails">
                    <p className="publicationLabel">DROITS D'UTILISATION</p>
                    <p className="licenseValue">
                      {formatLicense(selectedPost.cc_license)}
                    </p>
                  </div>

                  {selectedPost.caption?.trim() && (
                    <div className="descriptionDetails otherDescriptionDetails">
                      <p className="publicationCaption">
                        {selectedPost.caption}
                      </p>
                    </div>
                  )}
                </>
              )}

              {message && !isOwner && (
                <p className="notice">{message}</p>
              )}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .publicationSearch {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          max-width: 700px;
          min-height: 48px;
          margin: 0 auto 28px;
          padding: 0 12px;
          border: 1px solid #333;
          border-radius: 6px;
          background: #111;
          color: #999;
          box-sizing: border-box;
        }

        .publicationSearch:focus-within {
          border-color: #777;
        }

        .publicationSearch input {
          flex: 1;
          min-width: 0;
          padding: 13px 0;
          border: 0;
          outline: none;
          background: transparent;
          color: white;
          font: 12px 'DM Mono', monospace;
        }

        .publicationSearch input::placeholder {
          color: #777;
        }

        .publicationSearch input::-webkit-search-cancel-button {
          display: none;
        }

        .searchButton {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          padding: 12px 16px;
          border: 1px solid #555;
          border-radius: 4px;
          background: #222;
          color: white;
          font: 11px 'DM Mono', monospace;
          cursor: pointer;
          transition: background 0.2s ease;
        }

        .searchButton:hover {
          background: #444;
        }

        .searchButton:disabled {
          opacity: 0.4;
          cursor: default;
        }

        .publicationGrid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          grid-auto-rows: 10px;
          gap: 14px;
          width: 100%;
          align-items: start;
        }

        .publicationCard {
          min-width: 0;
          grid-row-end: span 1;
        }

        .publicationItem {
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

        .publicationItem img,
        .publicationItem video {
          display: block;
          width: 100%;
          height: auto;
          object-fit: contain;
          border-radius: 6px;
        }

        .publicationCardActions {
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

        .publicationPostInfo {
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

        .publicationPostInfo span:last-child {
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

        .publicationOverlay {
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

        .publicationModal {
          display: grid;
          grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.8fr);
          width: 100%;
          max-width: 1150px;
          min-height: 450px;
          background: #111;
          border: 1px solid #292929;
          margin: auto;
        }

        .publicationMedia {
          min-width: 0;
          min-height: 450px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #050505;
          overflow: hidden;
          padding: 8px;
        }

        .publicationMedia img,
        .publicationMedia video {
          display: block;
          width: 100%;
          height: auto;
          max-width: 100%;
          max-height: 80vh;
          object-fit: contain;
          border-radius: 6px;
        }

        .publicationDetails {
          display: flex;
          flex-direction: column;
          padding: 24px;
          min-width: 0;
        }

        .publicationDetailsHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #292929;
          padding-bottom: 18px;
          margin-bottom: 22px;
          font-size: 13px;
        }

        .publicationAuthor {
          color: white;
          text-decoration: none;
          font-family: 'DM Mono', monospace;
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.5px;
          overflow-wrap: anywhere;
          transition: color 0.2s ease;
        }

        .publicationAuthor:hover {
          color: #bd3449;
        }

        .closePublication {
          border: 0;
          background: transparent;
          color: white;
          font-size: 27px;
          cursor: pointer;
        }

        .publicDetails {
          padding: 8px 0 0;
        }

        .publicationDate {
          color: #888;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 1px;
          line-height: 1.7;
        }

        .publicationCity {
          color: white;
          font-size: 15px;
          line-height: 1.7;
        }

        .otherPublicDetails .otherPublicationCity {
          margin: 0 0 8px;
          color: white;
          font-size: 15px;
          line-height: 1.7;
          text-transform: uppercase;
        }

        .otherPublicDetails .otherPublicationDate {
          margin: 0;
          color: #888;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 1px;
          line-height: 1.7;
        }

        .publicationCaption {
          color: #bbb;
          font-size: 13px;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .publicationLabel {
          display: block;
          margin-top: 18px;
          color: #888;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .publicationDate .publicationLabel,
        .publicationCity .publicationLabel {
          margin-top: 0;
          margin-bottom: 6px;
        }

        .licenseDetails {
          margin: 18px 0;
          padding: 12px 0;
          border-top: 1px solid #292929;
          border-bottom: 1px solid #292929;
        }

        .licenseDetails .publicationLabel {
          margin-top: 0;
        }

        .licenseValue {
          margin: 8px 0 0;
          color: #aaa;
          font: 12px 'DM Mono', monospace;
          overflow-wrap: anywhere;
        }

        .descriptionDetails {
          margin-top: 8px;
        }

        .descriptionDetails .publicationLabel {
          margin-top: 0;
        }

        .otherDescriptionDetails {
          margin-top: 8px;
        }

        .otherDescriptionDetails .publicationCaption {
          margin: 0;
        }

        .ownerEditing {
          margin-top: 22px;
          padding-top: 18px;
          border-top: 1px solid #292929;
        }

        .ownerEditing .publicationLabel {
          margin-top: 18px;
        }

        .deletePublication {
          margin-top: 12px;
          padding: 14px;
          width: 100%;
          background: transparent;
          color: #e45b55;
          border: 1px solid #7e302c;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        @media (max-width: 750px) {
          .publicationSearch {
            margin-bottom: 20px;
          }

          .publicationSearch input {
            font-size: 11px;
          }

          .searchButton {
            padding: 11px 10px;
            font-size: 10px;
          }

          .publicationGrid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .publicationOverlay {
            padding: 10px;
          }

          .publicationModal {
            grid-template-columns: 1fr;
          }

          .publicationMedia {
            min-height: 250px;
          }

          .publicationMedia img,
          .publicationMedia video {
            max-height: 55vh;
          }

          .publicationDetails {
            padding: 20px;
          }
        }
      `}</style>
    </>
  );
}

const fieldStyle: CSSProperties = {
  display: "block",
  width: "100%",
  marginTop: "8px",
  padding: "13px",
  background: "#1a1a1a",
  border: "1px solid #333",
  color: "white",
  font: "13px Manrope, Arial, sans-serif",
  colorScheme: "dark",
  outline: "none",
};
