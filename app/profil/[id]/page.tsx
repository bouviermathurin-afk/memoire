import ProfilFeed from "@/components/ProfilFeed";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ProfilPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("id", id)
    .maybeSingle();

  if (!profile) {
    notFound();
  }

  const { data: posts, error } = await supabase
    .from("posts")
    .select("id, media_url, media_type, caption, city, event_date, created_at")
    .eq("user_id", id)
    .eq("published", true)
    .order("created_at", { ascending: false });

  return (
    <main className="profilePage">
      <header className="top">
        <a className="brand" href="/">
          MÉMOIRE<span>.</span>
        </a>

        <nav>
          <a href="/">ACCUEIL</a>
          <a href="/galerie">GALERIE</a>
          <a href="/decouvrir">DÉCOUVRIR</a>
          <a href="/publier">PUBLIER</a>
          <a href="/compte">MON COMPTE</a>
        </nav>
      </header>

      <section className="profileHeader">
        <p className="eyebrow">PROFIL PUBLIC</p>
        <h1>@{profile.username || "Utilisateur"}</h1>
        <p className="postCount">
          {(posts?.length ?? 0)} publication{(posts?.length ?? 0) > 1 ? "s" : ""}
        </p>
      </section>

      <section className="profilePublications">
        <h2>PUBLICATIONS</h2>

        {error ? (
          <p>Impossible de charger les publications.</p>
        ) : !posts || posts.length === 0 ? (
          <p className="empty">Cet utilisateur n'a pas encore publié.</p>
        ) : (
          <div className="profileGrid">
            {posts.map((post) => (
              <article className="profileCard" key={post.id}>
                {post.media_type === "video" ? (
                  <video
                    src={post.media_url}
                    controls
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

                {post.caption && (
                  <p className="caption">{post.caption}</p>
                )}

                {(post.city || post.event_date) && (
                  <p className="details">
                    {[post.city, post.event_date].filter(Boolean).join(" · ")}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <footer>
        MÉMOIRE. Documenter. Archiver. Transmettre.
      </footer>

      <style>{`
        .profilePage {
          min-height: 100vh;
          background: #080808;
          color: white;
        }

        .top {
          min-height: 75px;
          padding: 20px 6vw;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          border-bottom: 1px solid #222;
        }

        .brand {
          color: white;
          text-decoration: none;
          font-size: 22px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .brand span {
          color: #e63946;
        }

        nav {
          display: flex;
          flex-wrap: wrap;
          gap: 22px;
        }

        nav a {
          color: #aaa;
          text-decoration: none;
          font-size: 10px;
          letter-spacing: 1px;
        }

        nav a:hover {
          color: white;
        }

        .profileHeader {
          padding: 65px 6vw 45px;
          border-bottom: 1px solid #222;
        }

        .eyebrow {
          color: #e63946;
          font: 11px monospace;
          letter-spacing: 2px;
        }

        h1 {
          margin: 15px 0;
          font-size: clamp(32px, 6vw, 58px);
          overflow-wrap: anywhere;
        }

        .postCount {
          color: #999;
          font-size: 13px;
        }

        .profilePublications {
          padding: 40px 6vw;
          min-height: 350px;
        }

        .profilePublications h2 {
          font-size: 13px;
          letter-spacing: 2px;
          margin-bottom: 30px;
        }

        .profileGrid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 15px;
        }

        .profileCard {
          min-width: 0;
          background: #151515;
          overflow: hidden;
        }

        .profileCard img,
        .profileCard video {
          display: block;
          width: 100%;
          height: auto;
          max-height: 600px;
          object-fit: cover;
        }

        .caption {
          padding: 12px 12px 0;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .details {
          padding: 0 12px 12px;
          color: #888;
          font-size: 11px;
        }

        .empty {
          color: #999;
        }

        footer {
          padding: 35px 6vw;
          margin-top: 40px;
          border-top: 1px solid #222;
          color: #999;
          font-size: 12px;
        }

        @media (max-width: 700px) {
          .top {
            align-items: flex-start;
            flex-direction: column;
          }

          nav {
            gap: 14px;
          }

          .profileGrid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 9px;
          }

          .profileHeader,
          .profilePublications {
            padding-left: 20px;
            padding-right: 20px;
          }
        }
      `}</style>
    </main>
  );
}
