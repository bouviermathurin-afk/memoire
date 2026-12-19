
"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Post = {
  id: string;
  user_id: string;
  media_url: string;
  media_type: string;
  caption: string | null;
  city: string | null;
  event_date: string | null;
  username: string;
};

export default function Decouvrir() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadPosts() {
      const supabase = createClient();

      const { data: publications, error: postsError } = await supabase
        .from("posts")
        .select(
          "id,user_id,media_url,media_type,caption,city,event_date"
        )
        .eq("published", true)
        .order("created_at", { ascending: false })
        .limit(200);

      if (postsError) {
        setError(postsError.message);
        setLoading(false);
        return;
      }

      if (!publications || publications.length === 0) {
        setPosts([]);
        setLoading(false);
        return;
      }

      const userIds = [
        ...new Set(publications.map((post) => post.user_id)),
      ];

      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id,username")
        .in("id", userIds);

      if (profilesError) {
        setError(profilesError.message);
        setLoading(false);
        return;
      }

      const postsWithUsernames: Post[] = publications.map((post) => {
        const profile = profiles?.find(
          (item) => item.id === post.user_id
        );

        return {
          ...post,
          username: profile?.username || "archive",
        };
      });

      for (let i = postsWithUsernames.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [
          postsWithUsernames[i],
          postsWithUsernames[j],
        ] = [
          postsWithUsernames[j],
          postsWithUsernames[i],
        ];
      }

      setPosts(postsWithUsernames);
      setLoading(false);
    }

    loadPosts();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const videos = container.querySelectorAll("video");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target as HTMLVideoElement;

          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
            video.currentTime = 0;
          }
        });
      },
      {
        root: container,
        threshold: 0.65,
      }
    );

    videos.forEach((video) => observer.observe(video));

    return () => observer.disconnect();
  }, [posts]);

  function formatDate(date: string | null) {
    if (!date) return "Date non renseignée";

    return new Date(date + "T00:00:00").toLocaleDateString("fr-FR");
  }

  return (
    <main className="discoverPage">
      <header className="top">
        <a className="brand" href="/">
          MÉMOIRE<span>.</span>
        </a>

        <nav>
          <a href="/">ACCUEIL</a>
          <a href="/galerie">GALERIE</a>
          <a href="/decouvrir" className="active">
            DÉCOUVRIR
          </a>
          <a href="/publier">PUBLIER</a>
          <a href="/compte">MON COMPTE</a>
        </nav>
      </header>

      <div className="discoverHeading">
        <span>EXPLORER LES ARCHIVES</span>
        <span>FAITES DÉFILER ↓</span>
      </div>

      {loading ? (
        <div className="status">Chargement des archives...</div>
      ) : error ? (
        <div className="status">{error}</div>
      ) : posts.length === 0 ? (
        <div className="status">
          Aucune publication pour le moment.
        </div>
      ) : (
        <div className="discoverFeed" ref={containerRef}>
          {posts.map((post) => (
            <article className="discoverPost" key={post.id}>
              <div className="discoverMedia">
                {post.media_type === "video" ? (
                  <video
                    src={post.media_url}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={post.media_url}
                    alt={post.caption || "Archive photographique"}
                    loading="lazy"
                  />
                )}
              </div>

              <div className="discoverGradient" />

              <div className="discoverInfo">
                <p className="discoverAuthor">
                  @{post.username}
                </p>

                <p className="discoverDate">
                  {formatDate(post.event_date)}
                  {" · "}
                  {post.city || "Lieu non précisé"}
                </p>

                {post.caption && (
                  <p className="discoverCaption">
                    {post.caption}
                  </p>
                )}

                <p className="discoverSignature">
                  MÉMOIRE. · DOCUMENTATION ET ARCHIVES
                </p>
              </div>

              <div className="discoverCounter">
                <span>ARCHIVE</span>
              </div>
            </article>
          ))}
        </div>
      )}

      <style jsx>{`
        .discoverPage {
          height: 100vh;
          height: 100dvh;
          overflow: hidden;
          background: #090909;
          display: flex;
          flex-direction: column;
        }

        .top {
          flex-shrink: 0;
        }

        .active {
          color: white !important;
        }

        .discoverHeading {
          flex-shrink: 0;
          display: flex;
          justify-content: space-between;
          padding: 13px 6vw;
          border-bottom: 1px solid #292929;
          color: #888;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .discoverFeed {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          scroll-snap-type: y mandatory;
          overscroll-behavior-y: contain;
          scrollbar-width: none;
        }

        .discoverFeed::-webkit-scrollbar {
          display: none;
        }

        .discoverPost {
          position: relative;
          height: 100%;
          min-height: 100%;
          scroll-snap-align: start;
          scroll-snap-stop: always;
          display: flex;
          justify-content: center;
          align-items: center;
          background: #050505;
          overflow: hidden;
        }

        .discoverMedia {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 15px;
        }

        .discoverMedia img,
        .discoverMedia video {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          border-radius: 6px;
        }

        .discoverGradient {
          position: absolute;
          inset: 40% 0 0;
          pointer-events: none;
          background: linear-gradient(
            to bottom,
            transparent,
            rgba(0, 0, 0, 0.35) 35%,
            rgba(0, 0, 0, 0.88)
          );
        }

        .discoverInfo {
          position: absolute;
          z-index: 2;
          left: 6vw;
          right: 80px;
          bottom: 35px;
          max-width: 650px;
        }

        .discoverAuthor {
          font-size: 15px;
          font-weight: 800;
          margin: 0 0 10px;
        }

        .discoverDate {
          font: 11px 'DM Mono', monospace;
          color: #ddd;
          margin-bottom: 12px;
        }

        .discoverCaption {
          font-size: 13px;
          line-height: 1.6;
          white-space: pre-wrap;
          color: #eee;
        }

        .discoverSignature {
          margin-top: 20px;
          color: #aaa;
          font: 9px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .discoverCounter {
          position: absolute;
          z-index: 2;
          right: 6vw;
          bottom: 40px;
          color: #aaa;
          font: 9px 'DM Mono', monospace;
          letter-spacing: 1px;
          writing-mode: vertical-rl;
        }

        .status {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #888;
          font-size: 13px;
          padding: 20px;
          text-align: center;
        }

        @media (max-width: 600px) {
          .top {
            padding: 0 14px;
          }

          nav {
            gap: 10px;
          }

          nav a {
            font-size: 8px;
          }

          .discoverHeading {
            padding: 12px 18px;
            font-size: 8px;
          }

          .discoverInfo {
            left: 20px;
            right: 55px;
            bottom: 25px;
          }

          .discoverCounter {
            right: 18px;
            bottom: 30px;
          }

          .discoverMedia {
            padding: 5px;
          }
        }
      `}</style>
    </main>
  );
}
