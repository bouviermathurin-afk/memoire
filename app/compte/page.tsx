
"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { createClient } from "@/lib/supabase/client";

type ProfileField = "username" | "email" | "password" | null;

export default function Compte() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [userId, setUserId] = useState("");

  const [posts, setPosts] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<any>(null);

  const [activeField, setActiveField] = useState<ProfileField>(null);
  const [newValue, setNewValue] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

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

      setUsername(profile?.username || "");

      const { data, error } = await supabase
        .from("posts")
        .select("id,caption,city,created_at,event_date,media_url,media_type")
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

  function openProfileEditor(field: ProfileField) {
    setActiveField(field);
    setProfileMessage("");
    setConfirmPassword("");

    if (field === "username") setNewValue(username);
    if (field === "email") setNewValue(email);
    if (field === "password") setNewValue("");
  }

  async function saveProfile() {
    if (!activeField || savingProfile) return;

    const supabase = createClient();
    setSavingProfile(true);
    setProfileMessage("");

    if (activeField === "username") {
      const cleanUsername = newValue.trim().toLowerCase();

      if (!/^[a-z0-9._]{3,20}$/.test(cleanUsername)) {
        setProfileMessage(
          "Le pseudo doit contenir entre 3 et 20 caractères : lettres, chiffres, points ou tirets bas."
        );
        setSavingProfile(false);
        return;
      }

      const { data: existingUser, error: searchError } = await supabase
        .from("profiles")
        .select("id")
        .ilike("username", cleanUsername)
        .neq("id", userId)
        .maybeSingle();

      if (searchError) {
        setProfileMessage("Erreur : " + searchError.message);
        setSavingProfile(false);
        return;
      }

      if (existingUser) {
        setProfileMessage("Ce pseudo est déjà utilisé.");
        setSavingProfile(false);
        return;
      }

      const { error } = await supabase
        .from("profiles")
        .upsert(
          {
            id: userId,
            username: cleanUsername,
          },
          { onConflict: "id" }
        );

      if (error) {
        setProfileMessage("Erreur : " + error.message);
        setSavingProfile(false);
        return;
      }

      const { error: metadataError } = await supabase.auth.updateUser({
        data: { username: cleanUsername },
      });

      setUsername(cleanUsername);
      setSavingProfile(false);

      if (metadataError) {
        setProfileMessage(
          "Pseudo enregistré, mais les informations du compte n'ont pas été actualisées."
        );
        return;
      }

      setActiveField(null);
      return;
    }

    if (activeField === "email") {
      const cleanEmail = newValue.trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setProfileMessage("Entre une adresse e-mail valide.");
        setSavingProfile(false);
        return;
      }

      const { error } = await supabase.auth.updateUser({
        email: cleanEmail,
      });

      setSavingProfile(false);

      if (error) {
        setProfileMessage("Erreur : " + error.message);
        return;
      }

      setProfileMessage(
        "Demande enregistrée. Consulte ta boîte mail pour confirmer le changement d'adresse si Supabase le demande."
      );
      return;
    }

    if (activeField === "password") {
      if (newValue.length < 6) {
        setProfileMessage(
          "Le mot de passe doit contenir au moins 6 caractères."
        );
        setSavingProfile(false);
        return;
      }

      if (newValue !== confirmPassword) {
        setProfileMessage("Les deux mots de passe ne correspondent pas.");
        setSavingProfile(false);
        return;
      }

      const { error } = await supabase.auth.updateUser({
        password: newValue,
      });

      setSavingProfile(false);

      if (error) {
        setProfileMessage("Erreur : " + error.message);
        return;
      }

      setActiveField(null);
      setNewValue("");
      setConfirmPassword("");
    }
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

  const modalTitle =
    activeField === "username"
      ? "MODIFIER LE PSEUDO"
      : activeField === "email"
      ? "MODIFIER L'ADRESSE E-MAIL"
      : "MODIFIER LE MOT DE PASSE";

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
        <p className="muted">{username || "Membre de MÉMOIRE"}</p>
      </section>

      <section
        style={{
          maxWidth: "980px",
          margin: "0 auto",
          padding: "35px 24px 50px",
          borderBottom: "1px solid #292929",
          textAlign: "left",
        }}
      >
        <p className="eyebrow">MON PROFIL</p>

        <div style={{ marginTop: "25px" }}>
          <div className="profileRow" style={profileRowStyle}>
            <span style={profileLabelStyle}>Username</span>
            <span className="profileValue" style={profileValueStyle}>
              {username ? `@${username}` : "Non renseigné"}
            </span>
            <button
              type="button"
              style={modifyButtonStyle}
              onClick={() => openProfileEditor("username")}
            >
              MODIFIER
            </button>
          </div>

          <div className="profileRow" style={profileRowStyle}>
            <span style={profileLabelStyle}>Adresse e-mail</span>
            <span className="profileValue" style={profileValueStyle}>
              {email}
            </span>
            <button
              type="button"
              style={modifyButtonStyle}
              onClick={() => openProfileEditor("email")}
            >
              MODIFIER
            </button>
          </div>

          <div className="profileRow" style={profileRowStyle}>
            <span style={profileLabelStyle}>Mot de passe</span>
            <span className="profileValue" style={profileValueStyle}>
              ••••••••••
            </span>
            <button
              type="button"
              style={modifyButtonStyle}
              onClick={() => openProfileEditor("password")}
            >
              MODIFIER
            </button>
          </div>
        </div>
      </section>

      <section className="myPublications">
        <h2 className="publicationsTitle">MES PUBLICATIONS</h2>

        {message && !selectedPost && (
          <p className="notice">{message}</p>
        )}

        {loading ? (
          <p className="muted">Chargement...</p>
        ) : posts.length > 0 ? (
          <div className="accountMasonry">
            {posts.map((post) => (
              <button
                key={post.id}
                type="button"
                className="accountItem"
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
                    alt={post.caption || "Ma publication"}
                    loading="lazy"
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

      {activeField && (
        <div onClick={() => setActiveField(null)} style={overlayStyle}>
          <div
            onClick={(e) => e.stopPropagation()}
            style={profileModalStyle}
          >
            <div style={modalHeaderStyle}>
              <strong>{modalTitle}</strong>
              <button
                type="button"
                onClick={() => setActiveField(null)}
                style={closeButtonStyle}
              >
                ×
              </button>
            </div>

            {activeField === "username" && (
              <>
                <label className="eyebrow">NOUVEAU PSEUDO</label>
                <input
                  type="text"
                  minLength={3}
                  maxLength={20}
                  placeholder="Ton nouveau pseudo"
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  style={fieldStyle}
                />
                <p className="notice">
                  Entre 3 et 20 caractères : lettres minuscules, chiffres,
                  points ou tirets bas.
                </p>
              </>
            )}

            {activeField === "email" && (
              <>
                <label className="eyebrow">NOUVELLE ADRESSE E-MAIL</label>
                <input
                  type="email"
                  placeholder="nouvelle-adresse@exemple.fr"
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  style={fieldStyle}
                />
                <p className="notice">
                  Une confirmation par e-mail peut être nécessaire pour
                  finaliser le changement.
                </p>
              </>
            )}

            {activeField === "password" && (
              <>
                <label className="eyebrow">NOUVEAU MOT DE PASSE</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Nouveau mot de passe"
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  style={fieldStyle}
                />

                <label
                  className="eyebrow"
                  style={{ display: "block", marginTop: "20px" }}
                >
                  CONFIRMER LE MOT DE PASSE
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Confirmer le mot de passe"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={fieldStyle}
                />
                <p className="notice">6 caractères minimum.</p>
              </>
            )}

            {profileMessage && (
              <p className="notice">{profileMessage}</p>
            )}

            <button
              type="button"
              className="button"
              onClick={saveProfile}
              disabled={savingProfile}
              style={{ width: "100%", marginTop: "20px" }}
            >
              {savingProfile ? "ENREGISTREMENT..." : "ENREGISTRER"}
            </button>
          </div>
        </div>
      )}

      {selectedPost && (
        <div
          onClick={() => setSelectedPost(null)}
          style={postOverlayStyle}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={postModalStyle}
          >
            <div className="accountModalMedia">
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

            <div style={postDetailsStyle}>
              <div style={modalHeaderStyle}>
                <div>
                  <strong style={{ fontSize: "14px" }}>
                    {username || "Membre de MÉMOIRE"}
                  </strong>
                  <p className="notice">MODIFIER LA PUBLICATION</p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPost(null)}
                  style={closeButtonStyle}
                >
                  ×
                </button>
              </div>

              <div style={{ display: "grid", gap: "17px", flex: 1 }}>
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

                {message && <p className="notice">{message}</p>}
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
                  {deleting
                    ? "SUPPRESSION..."
                    : "SUPPRIMER LA PUBLICATION"}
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

      <style jsx>{`
        .myPublications {
          padding: 30px 6vw 90px;
        }

        .publicationsTitle {
          font-size: 16px;
          letter-spacing: 1px;
          margin-bottom: 25px;
        }

        /* Disposition Masonry façon Pinterest */
        .accountMasonry {
          column-count: 6;
          column-gap: 14px;
          width: 100%;
        }

        .accountItem {
          display: inline-block;
          width: 100%;
          margin: 0 0 14px;
          padding: 0;
          border: 0;
          background: transparent;
          overflow: hidden;
          cursor: pointer;
          border-radius: 6px;
          break-inside: avoid;
          vertical-align: top;
          line-height: 0;
        }

        .accountItem img,
        .accountItem video {
          display: block;
          width: 100%;
          height: auto;
          object-fit: contain;
          border-radius: 6px;
        }

        .accountModalMedia {
          background: #050505;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 0;
          min-height: 450px;
          padding: 8px;
          overflow: hidden;
        }

        .accountModalMedia img,
        .accountModalMedia video {
          display: block;
          max-width: 100%;
          max-height: 80vh;
          width: auto;
          height: auto;
          object-fit: contain;
          border-radius: 6px;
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

          .accountItem {
            margin-bottom: 10px;
          }

          .profileRow {
            grid-template-columns: 1fr auto !important;
          }

          .profileValue {
            grid-column: 1 / -1;
            grid-row: 2;
          }

          .accountModalMedia {
            min-height: 250px;
          }

          .accountModalMedia img,
          .accountModalMedia video {
            max-height: 55vh;
          }

          .postModal {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </main>
  );
}

const profileRowStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "180px minmax(0, 1fr) auto",
  alignItems: "center",
  gap: "18px",
  padding: "19px 0",
  borderBottom: "1px solid #292929",
};

const profileLabelStyle: CSSProperties = {
  fontSize: "13px",
  color: "#f4f4f4",
};

const profileValueStyle: CSSProperties = {
  fontSize: "12px",
  color: "#888",
  overflowWrap: "anywhere",
};

const modifyButtonStyle: CSSProperties = {
  background: "transparent",
  border: "1px solid #444",
  color: "#ddd",
  padding: "10px 13px",
  font: "10px 'DM Mono', monospace",
  letterSpacing: "1px",
  cursor: "pointer",
};

const overlayStyle: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 1100,
  background: "rgba(0,0,0,0.88)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "20px",
};

const profileModalStyle: CSSProperties = {
  width: "100%",
  maxWidth: "460px",
  background: "#111",
  border: "1px solid #333",
  padding: "28px",
};

const modalHeaderStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  borderBottom: "1px solid #292929",
  paddingBottom: "18px",
  marginBottom: "22px",
};

const closeButtonStyle: CSSProperties = {
  background: "transparent",
  color: "white",
  border: "none",
  fontSize: "25px",
  cursor: "pointer",
};

const fieldStyle: CSSProperties = {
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

const postOverlayStyle: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 1000,
  background: "rgba(0,0,0,0.96)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "25px",
  overflowY: "auto",
};

const postModalStyle: CSSProperties = {
  width: "100%",
  maxWidth: "1150px",
  minHeight: "500px",
  display: "grid",
  gridTemplateColumns: "minmax(0, 1.4fr) minmax(300px, 0.8fr)",
  background: "#111",
  border: "1px solid #292929",
  alignItems: "stretch",
  margin: "auto",
};

const postDetailsStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  padding: "24px",
  minWidth: 0,
};
