
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Post = {
  id: string;
  caption: string | null;
  city: string | null;
  created_at: string;
  event_date: string | null;
  media_url: string;
  media_type: string;
};

export default function ComptePublications() {
  const [userId, setUserId] = useState("");
  const [username, setUsername] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [likedPosts, setLikedPosts] = useState<string[]>([]);
  const [likingPost, setLikingPost] = useState(false);

  const [editDate, setEditDate] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function loadAccountPosts() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        window.location.href = "/connexion";
        return;
      }

      setUserId(user.id);

      const { data: profile } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .maybeSingle();

      setUsername(profile?.username || "Membre de MÉMOIRE");

      const { data, error } = await supabase
        .from("posts")
        .select(
          "id,caption,city,created_at,event_date,media_url,media_type"
        )
        .eq("user_id", user.id)
        .eq("published", true)
        .order("created_at", { ascending: false });

      if (error) {
        setMessage("Erreur : " + error.message);
        setLoading(false);
        return;
      }

      const publications = (data || []) as Post[];
      setPosts(publications);

      if (publications.length > 0) {
        const postIds = publications.map((post) => post.id);

        const { data: likes, error: likesError } = await supabase
          .from("likes")
          .select("post_id,user_id")
          .in("post_id", postIds);

        if (likesError) {
          setMessage("Erreur chargement des J'aime : " + likesError.message);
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
      }

      setLoading(false);
    }

    loadAccountPosts();
  }, []);

  function formatDate(date: string | null) {
    if (!date) return "Date non renseignée";
    return new Date(date + "T00:00:00").toLocaleDateString("fr-FR");
  }

  function openPost(post: Post) {
    setSelectedPost(post);
    setEditDate(post.event_date || "");
    setEditCity(post.city || "");
    setEditCaption(post.caption || "");
    setMessage("");
  }

  async function toggleLike(postId: string) {
    if (!userId || likingPost) return;

    const supabase = createClient();
    const alreadyLiked = likedPosts.includes(postId);
    setLikingPost(true);

    if (alreadyLiked) {
      const { error } = await supabase
        .from("likes")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", userId);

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
      const { error } = await supabase.from("likes").insert({
        post_id: postId,
        user_id: userId,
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

    setLikingPost(false);
  }

  async function saveChanges() {
    if (!selectedPost) return;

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
      .eq("user_id", userId);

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
    if (!selectedPost || deleting) return;

    if (
      !window.confirm(
        "Voulez-vous vraiment supprimer définitivement cette publication ?"
      )
    ) {
      return;
    }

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
      .eq("user_id", userId);

    setDeleting(false);

    if (postError) {
      setMessage("Erreur publication : " + postError.message);
      return;
    }

    setPosts((current) =>
      current.filter((post) => post.id !== selectedPost.id)
    );

    setLikeCounts((current) => {
      const updated = { ...current };
      delete updated[selectedPost.id];
      return updated;
    });

    setLikedPosts((current) =>
      current.filter((id) => id !== selectedPost.id)
    );

    setSelectedPost(null);
    setMessage("Publication supprimée.");
  }

  return (
    <>
      <section className="myPublications">
        <h2 className="publicationsTitle">MES PUBLICATIONS</h2>

        {message && !selectedPost && (
          <p className="publicationMessage">{message}</p>
        )}

        {loading ? (
          <p className="muted">Chargement...</p>
        ) : posts.length > 0 ? (
          <div className="accountMasonry">
            {posts.map((post) => (
              <div key={post.id} className="accountCard">
                <button
                  type="button"
                  className="accountItem"
                  onClick={() => openPost(post)}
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
                      alt={post.caption || "Ma publication"}
                      loading="lazy"
                    />
                  )}
                </button>

                <button
                  type="button"
                  className={`accountLike ${
                    likedPosts.includes(post.id) ? "liked" : ""
                  }`}
                  onClick={() => toggleLike(post.id)}
                  disabled={likingPost}
                >
                  <span className="accountHeart">
                    {likedPosts.includes(post.id) ? "♥" : "♡"}
                  </span>
                  <span>{likeCounts[post.id] || 0}</span>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">Aucune publication pour le moment.</p>
        )}
      </section>

      {selectedPost && (
        <div
          className="postOverlay"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="postModal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modalMedia">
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

            <div className="modalDetails">
              <div className="modalHeader">
                <div>
                  <strong>{username}</strong>
                  <p className="eyebrow">MODIFIER LA PUBLICATION</p>
                </div>

                <button
                  type="button"
                  className="closeButton"
                  onClick={() => setSelectedPost(null)}
                >
                  ×
                </button>
              </div>

              <button
                type="button"
                className={`modalLike ${
                  likedPosts.includes(selectedPost.id) ? "liked" : ""
                }`}
                onClick={() => toggleLike(selectedPost.id)}
                disabled={likingPost}
              >
                <span>
                  {likedPosts.includes(selectedPost.id) ? "♥" : "♡"}
                </span>
                {likeCounts[selectedPost.id] || 0} J'AIME
              </button>

              <div className="editFields">
                <label>
                  DATE
                  <input
                    type="date"
                    value={editDate}
                    onChange={(event) => setEditDate(event.target.value)}
                    required
                  />
                </label>

                <label>
                  LIEU
                  <input
                    type="text"
                    value={editCity}
                    onChange={(event) => setEditCity(event.target.value)}
                    placeholder="Ville"
                    required
                  />
                </label>

                <label>
                  LÉGENDE
                  <textarea
                    value={editCaption}
                    onChange={(event) => setEditCaption(event.target.value)}
                    placeholder="Ajouter une légende..."
                  />
                </label>

                <p className="currentDate">
                  DATE ACTUELLE : {formatDate(selectedPost.event_date)}
                </p>

                {message && <p className="publicationMessage">{message}</p>}
              </div>

              <div className="modalActions">
                <button
                  type="button"
                  className="saveButton"
                  onClick={saveChanges}
                  disabled={editing || deleting}
                >
                  {editing ? "ENREGISTREMENT..." : "ENREGISTRER"}
                </button>

                <button
                  type="button"
                  className="deleteButton"
                  onClick={deletePost}
                  disabled={editing || deleting}
                >
                  {deleting ? "SUPPRESSION..." : "SUPPRIMER LA PUBLICATION"}
                </button>
              </div>

              <p className="modalSignature">
                MÉMOIRE. · DOCUMENTATION ET ARCHIVES
              </p>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .myPublications {
          padding: 30px 6vw 90px;
        }

        .publicationsTitle {
          font-size: 16px;
          letter-spacing: 1px;
          margin-bottom: 25px;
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
        }

        .accountItem img,
        .accountItem video {
          display: block;
          width: 100%;
          height: auto;
          object-fit: contain;
        }

        .accountLike {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          width: 100%;
          padding: 9px;
          border: none;
          background: #111;
          color: #ddd;
          font: 11px 'DM Mono', monospace;
          cursor: pointer;
        }

        .accountHeart {
          font-size: 20px;
          line-height: 1;
        }

        .accountLike.liked,
        .modalLike.liked {
          color: #ff3b5c;
        }

        .postOverlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background: rgba(0, 0, 0, 0.96);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 25px;
          overflow-y: auto;
        }

        .postModal {
          width: 100%;
          max-width: 1150px;
          min-height: 500px;
          display: grid;
          grid-template-columns: minmax(0, 1.4fr) minmax(300px, 0.8fr);
          background: #111;
          border: 1px solid #292929;
          margin: auto;
        }

        .modalMedia {
          background: #050505;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 0;
          min-height: 450px;
          padding: 8px;
        }

        .modalMedia img,
        .modalMedia video {
          display: block;
          max-width: 100%;
          max-height: 80vh;
          width: auto;
          height: auto;
          object-fit: contain;
        }

        .modalDetails {
          display: flex;
          flex-direction: column;
          padding: 25px;
          min-width: 0;
        }

        .modalHeader {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid #292929;
          padding-bottom: 18px;
          margin-bottom: 22px;
        }

        .modalHeader strong {
          font-size: 14px;
        }

        .closeButton {
          background: transparent;
          color: white;
          border: none;
          font-size: 25px;
          cursor: pointer;
        }

        .modalLike {
          display: flex;
          align-items: center;
          gap: 9px;
          width: fit-content;
          padding: 9px 13px;
          margin-bottom: 22px;
          border: 1px solid #444;
          background: transparent;
          color: white;
          font: 11px 'DM Mono', monospace;
          cursor: pointer;
        }

        .modalLike span {
          font-size: 22px;
          line-height: 1;
        }

        .editFields {
          display: grid;
          gap: 17px;
          flex: 1;
        }

        .editFields label {
          display: block;
          color: #aaa;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .editFields input,
        .editFields textarea {
          display: block;
          box-sizing: border-box;
          width: 100%;
          margin-top: 9px;
          padding: 13px;
          background: #1a1a1a;
          border: 1px solid #333;
          color: white;
          font: 13px Arial, sans-serif;
          color-scheme: dark;
          outline: none;
        }

        .editFields textarea {
          min-height: 110px;
          resize: vertical;
        }

        .currentDate {
          font-size: 11px;
          color: #888;
          border-top: 1px solid #292929;
          padding-top: 15px;
        }

        .modalActions {
          display: grid;
          gap: 12px;
          margin-top: 25px;
        }

        .saveButton,
        .deleteButton {
          width: 100%;
          padding: 14px;
          background: transparent;
          color: white;
          border: 1px solid #555;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .deleteButton {
          color: #e45b55;
          border-color: #7e302c;
        }

        .modalSignature {
          font-size: 10px;
          color: #666;
          margin-top: 20px;
          text-align: center;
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

          .postOverlay {
            padding: 10px;
          }

          .postModal {
            display: flex;
            flex-direction: column;
          }

          .modalMedia {
            min-height: 250px;
          }

          .modalMedia img,
          .modalMedia video {
            max-height: 55vh;
          }

          .modalDetails {
            padding: 20px;
          }
        }
      `}</style>
    </>
  );
}
