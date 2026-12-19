
"use client";

import { useState } from "react";

type Post = {
  id: string;
  caption: string | null;
  city: string | null;
  created_at: string;
  media_url: string;
  media_type: string;
  profiles?: { username: string } | null;
};

export default function Feed({
  initialPosts,
}: {
  initialPosts: Post[];
}) {
  const [posts] = useState(initialPosts);

  return (
    <section
      id="feed"
      className="feed"
      style={{
        border: "none",
        paddingTop: "20px",
      }}
    >
      {posts.length === 0 ? (
        <div
          className="empty"
          style={{
            border: "none",
            borderTop: "none",
          }}
        >
          <p>Les premières archives arrivent ici.</p>
          <a className="button" href="/connexion">
            CONTRIBUER
          </a>
        </div>
      ) : (
        <div className="stream">
          {posts.map((p) => (
            <article className="post" key={p.id}>
              <div className="media">
                {p.media_type === "video" ? (
                  <video
                    src={p.media_url}
                    controls
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={p.media_url}
                    alt={p.caption || "Archive photographique"}
                  />
                )}
              </div>

              <div className="postMeta">
                <b>@{p.profiles?.username || "archive"}</b>

                <span>
                  {p.city || "Lieu non précisé"} ·{" "}
                  {new Date(p.created_at).toLocaleDateString("fr-FR")}
                </span>
              </div>

              {p.caption && (
                <p className="caption">{p.caption}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
