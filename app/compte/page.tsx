
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Compte() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [posts, setPosts] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<any>(null);

  const [editDate, setEditDate] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function loadAccount() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        window.location.href = "/connexion";
        return;
      }

      setEmail(user.email || "");

      const { data: profile } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .maybeSingle();

      setUsername(profile?.username || "");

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
      } else {
        setPosts(data || []);
      }

      setLoading(false);
    }

    loadAccount();
  }, []);

  function formatDate(date: string | null) {
    if (!date) return "Date non renseignée";

    return new Date(date + "T00:00:00").toLocaleDateString("fr-FR");
  }

  function openEdit(post: any) {
    setEditDate(post.event_date || "");
    setEditCity(post.city || "");
    setEditCaption(post.caption || "");
    setMessage("");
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

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      window.location.href = "/connexion";
      return;
    }

    const { error } = await supabase
      .from("posts")
      .update({
        event_date: editDate,
        city: editCity.trim(),
        caption: editCaption.trim() || null,
      })
      .eq("id", selectedPost.id)
      .eq("user_id", user.id);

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
    setMessage("Publication modifiée avec succès.");
  }

  async function deletePost() {
    if (!selectedPost || deleting) return;

    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer définitivement cette publication ? Cette action est irréversible."
    );

    if (!confirmed) return;

    setDeleting(true);
    setMessage("");

    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      window.location.href = "/connexion";
      return;
    }

    // Récupération du chemin du fichier dans le bucket archives.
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
      setMessage("Impossible de retrouver le fichier à supprimer.");
      setDeleting(false);
      return;
    }

    if (!storagePath) {
      setMessage("Chemin du fichier introuvable. Suppression annulée.");
      setDeleting(false);
      return;
    }

    // Suppression du fichier dans Supabase Storage.
    const { error: storageError } = await supabase.storage
      .from("archives")
      .remove([storagePath]);

    if (storageError) {
      setMessage(
        "Erreur lors de la suppression du fichier : " +
          storageError.message
      );
      setDeleting(false);
      return;
    }

    // Suppression de la publication appartenant à l'utilisateur.
    const { error: postError } = await supabase
      .from("posts")
      .delete()
      .eq("id", selectedPost.id)
      .eq("user_id", user.id);

    setDeleting(false);

    if (postError) {
      setMessage(
        "Le fichier a été supprimé, mais la publication n'a pas pu être supprimée : " +
          postError.message
      );
      return;
    }

    setPosts((current) =>
      current.filter((post) => post.id !== selectedPost.id)
    );

    setSelectedPost(null);
    setMessage("Publication supprimée.");
  }

  return (
    <main>
      <header className="top">
        <a className="brand" href="/">
          MÉMOIRE<span>.</span>
        </a>

        <nav>
          <a href="/">ACCUEIL</a>
          <a href="/galerie">GALERIE</a>
          <a href="/publier">PUBLIER</a>
          <a href="/compte">MON COMPTE</a>
        </nav>
      </header>

      <section className="intro">
        <p className="eyebrow">ESPACE PERSONNEL</p>
        <h1>Mon compte.</h1>
        <p className="muted">
          {username || "Membre de MÉMOIRE"}
        </p>
        <p className="muted">{email}</p>
      </section>

      <section id="feed" style={{ padding: "20px" }}>
        <h2>Mes publications</h2>

        {message && (
          <p className="notice">{message}</p>
        )}

        {loading ? (
          <p className="muted">Chargement...</p>
        ) : posts.length > 0 ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
              gap: "14px",
              alignItems: "start",
              marginTop: "24px",
            }}
          >
            {posts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => {
                  setSelectedPost(post);
                  openEdit(post);
                }}
                aria-label="Ouvrir la publication"
                style={{
                  padding: 0,
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  width: "100%",
                  overflow: "hidden",
                  borderRadius: "8px",
                }}
              >
                {post.media_type === "video" ? (
                  <video
                    src={post.media_url}
                    muted
                    playsInline
                    preload="metadata"
                    style={{
                      display: "block",
                      width: "100%",
                      height: "auto",
                      objectFit: "contain",
                    }}
                  />
                ) : (
                  <img
                    src={post.media_url}
                    alt={post.caption || "Ma publication"}
                    loading="lazy"
                    style={{
                      display: "block",
                      width: "100%",
                      height: "auto",
                      objectFit: "contain",
                    }}
                  />
                )}
              </button>
            ))}
          </div>
        ) : (
          <p className="muted">
            Aucune publication trouvée pour ce compte.
          </p>
        )}
      </section>

      {selectedPost && (
        <div
          onClick={() => setSelectedPost(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.94)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            overflowY: "auto",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "800px",
              color: "white",
              textAlign: "center",
              padding: "10px",
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedPost(null)}
              style={{
                display: "block",
                marginLeft: "auto",
                marginBottom: "12px",
                background: "transparent",
                color: "white",
                border: "none",
                fontSize: "28px",
                cursor: "pointer",
              }}
            >
              ✕
            </button>

            {selectedPost.media_type === "video" ? (
              <video
                src={selectedPost.media_url}
                controls
                autoPlay
                playsInline
                style={{
                  maxWidth: "100%",
                  maxHeight: "55vh",
                  objectFit: "contain",
                }}
              />
            ) : (
              <img
                src={selectedPost.media_url}
                alt={selectedPost.caption || "Publication"}
                style={{
                  maxWidth: "100%",
                  maxHeight: "55vh",
                  objectFit: "contain",
                }}
              />
            )}

            <div
              style={{
                maxWidth: "500px",
                margin: "25px auto",
                display: "grid",
                gap: "12px",
                textAlign: "left",
              }}
            >
              <label className="eyebrow">DATE</label>
              <input
                type="date"
                required
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                style={{
                  width: "100%",
                  padding: "14px",
                  background: "#141414",
                  border: "1px solid #292929",
                  color: "white",
                  font: "13px Manrope, Arial, sans-serif",
                  colorScheme: "dark",
                }}
              />

              <label className="eyebrow">LIEU</label>
              <input
                required
                placeholder="Ville"
                value={editCity}
                onChange={(e) => setEditCity(e.target.value)}
                style={{
                  width: "100%",
                  padding: "14px",
                  background: "#141414",
                  border: "1px solid #292929",
                  color: "white",
                  font: "13px Manrope, Arial, sans-serif",
                }}
              />

              <label className="eyebrow">LÉGENDE</label>
              <textarea
                placeholder="Légende facultative"
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                style={{
                  width: "100%",
                  minHeight: "100px",
                  padding: "14px",
                  background: "#141414",
                  border: "1px solid #292929",
                  color: "white",
                  font: "13px Manrope, Arial, sans-serif",
                }}
              />

              <button
                type="button"
                className="button"
                onClick={saveChanges}
                disabled={editing || deleting}
              >
                {editing ? "ENREGISTREMENT..." : "ENREGISTRER LES MODIFICATIONS"}
              </button>

              <button
                type="button"
                onClick={deletePost}
                disabled={editing || deleting}
                style={{
                  padding: "15px 20px",
                  background: "#8f211d",
                  color: "white",
                  border: "none",
                  font: "12px 'DM Mono', monospace",
                  letterSpacing: "1px",
                  cursor: "pointer",
                  opacity: deleting ? 0.6 : 1,
                }}
              >
                {deleting ? "SUPPRESSION..." : "SUPPRIMER LA PUBLICATION"}
              </button>

              <p className="notice">
                {message}
              </p>

              <p className="muted" style={{ fontSize: "11px" }}>
                Date actuelle de la publication :{" "}
                {formatDate(selectedPost.event_date)}
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
