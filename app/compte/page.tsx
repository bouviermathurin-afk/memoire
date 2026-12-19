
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
        .select("id,caption,city,created_at,media_url,media_type")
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

        {loading ? (
          <p className="muted">Chargement...</p>
        ) : message ? (
          <p className="notice">{message}</p>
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
                onClick={() => setSelectedPost(post)}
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
            background: "rgba(0,0,0,0.92)",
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
                  maxHeight: "70vh",
                  objectFit: "contain",
                }}
              />
            ) : (
              <img
                src={selectedPost.media_url}
                alt={selectedPost.caption || "Publication"}
                style={{
                  maxWidth: "100%",
                  maxHeight: "70vh",
                  objectFit: "contain",
                }}
              />
            )}

            {selectedPost.caption && (
              <p>{selectedPost.caption}</p>
            )}

            {selectedPost.city && (
              <p style={{ opacity: 0.7 }}>
                {selectedPost.city}
              </p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
