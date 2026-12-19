
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Compte() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [userId, setUserId] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [savingUsername, setSavingUsername] = useState(false);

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

      setUserId(user.id);
      setEmail(user.email || "");

      const { data: profile } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .maybeSingle();

      const currentUsername = profile?.username || "";

      setUsername(currentUsername);
      setNewUsername(currentUsername);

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

  async function saveUsername() {
    const cleanUsername = newUsername.trim().toLowerCase();

    if (!/^[a-z0-9._]{3,20}$/.test(cleanUsername)) {
      setProfileMessage(
        "Le pseudo doit contenir entre 3 et 20 caractères : lettres, chiffres, points ou tirets bas."
      );
      return;
    }

    if (!userId) return;

    setSavingUsername(true);
    setProfileMessage("");

    const supabase = createClient();

    const { data: existingUser, error: searchError } = await supabase
      .from("profiles")
      .select("id")
      .ilike("username", cleanUsername)
      .neq("id", userId)
      .maybeSingle();

    if (searchError) {
      setProfileMessage("Erreur : " + searchError.message);
      setSavingUsername(false);
      return;
    }

    if (existingUser) {
      setProfileMessage("Ce pseudo est déjà utilisé.");
      setSavingUsername(false);
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .upsert(
        {
          id: userId,
          username: cleanUsername,
        },
        {
          onConflict: "id",
        }
      );

    if (error) {
      setProfileMessage("Erreur : " + error.message);
      setSavingUsername(false);
      return;
    }

    const { error: metadataError } = await supabase.auth.updateUser({
      data: { username: cleanUsername },
    });

    setSavingUsername(false);

    setUsername(cleanUsername);
    setNewUsername(cleanUsername);

    if (metadataError) {
      setProfileMessage(
        "Pseudo enregistré dans le profil, mais les métadonnées n'ont pas été actualisées."
      );
      return;
    }

    setProfileMessage("Ton pseudo a bien été enregistré.");
  }

  function formatDate(date: string | null) {
    if (!date) return "Date non renseignée";

    return new Date(date + "T00:00:00").toLocaleDateString("fr-FR");
  }

  function openPost(post: any) {
    setSelectedPost(post);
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
    setMessage("Modifications enregistrées.");
  }

  async function deletePost() {
    if (!selectedPost || deleting) return;

    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer définitivement cette publication ?"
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
      .eq("user_id", user.id);

    setDeleting(false);

    if (postError) {
      setMessage("Erreur publication : " + postError.message);
      return;
    }

    setPosts((current) =>
      current.filter((post) => post.id !== selectedPost.id)
    );

    setSelectedPost(null);
    setMessage("Publication supprimée.");
  }

  return (
    <main style={{ minHeight: "100vh" }}>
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

      <section
        style={{
          maxWidth: "650px",
          margin: "0 auto",
          padding: "30px 24px 45px",
          borderBottom: "1px solid #292929",
        }}
      >
        <p className="eyebrow">MON PROFIL</p>

        <h2
          style={{
            fontSize: "16px",
            letterSpacing: "1px",
            marginBottom: "20px",
          }}
        >
          MON PSEUDO
        </h2>

        <input
          type="text"
          minLength={3}
          maxLength={20}
          placeholder="Choisis ton pseudo"
          value={newUsername}
          onChange={(e) => setNewUsername(e.target.value)}
          style={fieldStyle}
        />

        <p
          style={{
            color: "#777",
            fontSize: "11px",
            lineHeight: 1.6,
          }}
        >
          Entre 3 et 20 caractères : lettres, chiffres, points ou tirets bas.
          Ton pseudo sera visible publiquement sur tes publications.
        </p>

        <button
          type="button"
          className="button"
          onClick={saveUsername}
          disabled={savingUsername}
          style={{ marginTop: "10px" }}
        >
          {savingUsername ? "ENREGISTREMENT..." : "ENREGISTRER MON PSEUDO"}
        </button>

        {profileMessage && (
          <p className="notice">{profileMessage}</p>
        )}
      </section>

      <section style={{ padding: "30px 6vw 90px" }}>
        <h2
          style={{
            fontSize: "16px",
            letterSpacing: "1px",
            marginBottom: "25px",
          }}
        >
          MES PUBLICATIONS
        </h2>

        {message && !selectedPost && (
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
            }}
          >
            {posts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => openPost(post)}
                style={{
                  padding: 0,
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  width: "100%",
                  overflow: "hidden",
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
            background: "rgba(0,0,0,0.96)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "25px",
            overflowY: "auto",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "1150px",
              minHeight: "500px",
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.4fr) minmax(300px, 0.8fr)",
              background: "#111",
              border: "1px solid #292929",
              alignItems: "stretch",
              margin: "auto",
            }}
          >
            <div
              style={{
                background: "#050505",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: "450px",
                minWidth: 0,
              }}
            >
              {selectedPost.media_type === "video" ? (
                <video
                  src={selectedPost.media_url}
                  controls
                  autoPlay
                  playsInline
                  style={{
                    display: "block",
                    maxWidth: "100%",
                    maxHeight: "80vh",
                    objectFit: "contain",
                  }}
                />
              ) : (
                <img
                  src={selectedPost.media_url}
                  alt={selectedPost.caption || "Publication"}
                  style={{
                    display: "block",
                    maxWidth: "100%",
                    maxHeight: "80vh",
                    objectFit: "contain",
                  }}
                />
              )}
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "24px",
                minWidth: 0,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "1px solid #292929",
                  paddingBottom: "18px",
                  marginBottom: "22px",
                }}
              >
                <div>
                  <strong style={{ fontSize: "14px" }}>
                    {username || "Membre de MÉMOIRE"}
                  </strong>
                  <p
                    style={{
                      fontSize: "11px",
                      color: "#888",
                      margin: "5px 0 0",
                    }}
                  >
                    MODIFIER LA PUBLICATION
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPost(null)}
                  style={{
                    background: "transparent",
                    color: "white",
                    border: "none",
                    fontSize: "25px",
                    cursor: "pointer",
                  }}
                >
                  ×
                </button>
              </div>

              <div
                style={{
                  display: "grid",
                  gap: "17px",
                  flex: 1,
                }}
              >
                <div>
                  <label className="eyebrow">DATE</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    style={fieldStyle}
                  />
                </div>

                <div>
                  <label className="eyebrow">LIEU</label>
                  <input
                    type="text"
                    required
                    placeholder="Ville"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    style={fieldStyle}
                  />
                </div>

                <div>
                  <label className="eyebrow">LÉGENDE</label>
                  <textarea
                    placeholder="Ajouter une légende..."
                    value={editCaption}
                    onChange={(e) => setEditCaption(e.target.value)}
                    style={{
                      ...fieldStyle,
                      minHeight: "130px",
                      resize: "vertical",
                    }}
                  />
                </div>

                <div
                  style={{
                    fontSize: "11px",
                    color: "#888",
                    borderTop: "1px solid #292929",
                    paddingTop: "15px",
                  }}
                >
                  DATE ACTUELLE : {formatDate(selectedPost.event_date)}
                </div>

                {message && (
                  <p className="notice">{message}</p>
                )}
              </div>

              <div
                style={{
                  display: "grid",
                  gap: "12px",
                  marginTop: "25px",
                }}
              >
                <button
                  type="button"
                  className="button"
                  onClick={saveChanges}
                  disabled={editing || deleting}
                  style={{ width: "100%" }}
                >
                  {editing ? "ENREGISTREMENT..." : "ENREGISTRER"}
                </button>

                <button
                  type="button"
                  onClick={deletePost}
                  disabled={editing || deleting}
                  style={{
                    width: "100%",
                    padding: "14px",
                    background: "transparent",
                    color: "#e45b55",
                    border: "1px solid #7e302c",
                    font: "11px 'DM Mono', monospace",
                    letterSpacing: "1px",
                    cursor: "pointer",
                  }}
                >
                  {deleting ? "SUPPRESSION..." : "SUPPRIMER LA PUBLICATION"}
                </button>
              </div>

              <p
                style={{
                  fontSize: "10px",
                  color: "#666",
                  marginTop: "20px",
                  textAlign: "center",
                }}
              >
                MÉMOIRE. · DOCUMENTATION ET ARCHIVES
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

const fieldStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  marginTop: "9px",
  padding: "13px",
  background: "#1a1a1a",
  border: "1px solid #333",
  color: "white",
  font: "13px Manrope, Arial, sans-serif",
  colorScheme: "dark",
  outline: "none",
};
