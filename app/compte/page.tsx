
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Compte() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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
        setMessage("Erreur de chargement : " + error.message);
      } else {
        setPosts(
          (data || []).map((post: any) => ({
            ...post,
            profiles: { username: profile?.username || "" },
          }))
        );
      }

      setLoading(false);
    }

    loadAccount();
  }, []);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();

    if (password.length < 6) {
      setMessage("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    setMessage("Modification en cours...");

    const supabase = createClient();

    const { error } = await supabase.auth.updateUser({
      password: password,
    });

    if (error) {
      setMessage("Erreur : " + error.message);
    } else {
      setMessage("Ton mot de passe a bien été modifié.");
      setPassword("");
    }
  }

  return (
    <main>
      <header className="top">
        <a className="brand" href="/">
          MÉMOIRE<span>.</span>
        </a>
        <nav>
          <a href="/">FIL</a>
          <a href="/galerie">GALERIE</a>
          <a href="/publier">PUBLIER</a>
        </nav>
      </header>

      <section className="intro">
        <p className="eyebrow">ESPACE PERSONNEL</p>
        <h1>Mon compte.</h1>
        <p className="muted">
          {username || "Membre de MÉMOIRE"}
        </p>
        <p className="muted">{email}</p>

        <form onSubmit={changePassword}>
          <h2>Modifier mon mot de passe</h2>

          <input
            type={showPassword ? "text" : "password"}
            placeholder="Nouveau mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />

          <button
            type="button"
            className="button"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? "Masquer" : "Voir le mot de passe"}
          </button>

          <button type="submit" className="button">
            Modifier mon mot de passe
          </button>
        </form>

        <p className="notice">{message}</p>
      </section>

      <section id="feed">
        <h2>Mes publications</h2>

        {loading ? (
          <p className="muted">Chargement...</p>
        ) : posts.length > 0 ? (
          <div>
            {posts.map((post) => (
              <article key={post.id}>
                {post.media_type === "video" ? (
                  <video
                    src={post.media_url}
                    controls
                    style={{ maxWidth: "100%" }}
                  />
                ) : (
                  <img
                    src={post.media_url}
                    alt={post.caption || "Publication"}
                    style={{ maxWidth: "100%" }}
                  />
                )}
                {post.caption && <p>{post.caption}</p>}
                {post.city && <p className="muted">{post.city}</p>}
              </article>
            ))}
          </div>
        ) : (
          <p className="muted">
            Aucune publication trouvée pour ce compte.
          </p>
        )}
      </section>
    </main>
  );
}
