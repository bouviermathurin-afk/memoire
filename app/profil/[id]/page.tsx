
import ProfilFeed from "@/components/ProfilFeed";
import FollowButton from "@/components/FollowButton";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ProfilPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("id", id)
    .maybeSingle();

  if (!profile) {
    notFound();
  }

  const [
    { data: posts, error },
    followersResult,
    followingResult,
  ] = await Promise.all([
    supabase
      .from("posts")
      .select(
        "id, user_id, media_url, media_type, caption, city, event_date, created_at, cc_license"
      )
      .eq("user_id", id)
      .eq("published", true)
      .order("created_at", { ascending: false }),

    supabase
      .from("follows")
      .select("id", { count: "exact", head: true })
      .eq("following_id", id),

    supabase
      .from("follows")
      .select("id", { count: "exact", head: true })
      .eq("follower_id", id),
  ]);

  const postCount = posts?.length ?? 0;
  const followersCount = followersResult.count ?? 0;
  const followingCount = followingResult.count ?? 0;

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

          {user ? (
            <>
              <a href="/publier">PUBLIER</a>
              <a href="/compte">MON COMPTE</a>
            </>
          ) : (
            <a href="/connexion">SE CONNECTER</a>
          )}
        </nav>
      </header>

      <section className="profileHeader">
        <p className="eyebrow">PROFIL PUBLIC</p>

        <div className="profileTitle">
          <h1>@{profile.username || "Utilisateur"}</h1>

          <FollowButton
            profileId={profile.id}
            currentUserId={user?.id || null}
          />
        </div>

        <div className="profileStats">
          <span>
            <strong>{postCount}</strong> publications
          </span>

          <span>
            <strong>{followersCount}</strong> abonnés
          </span>

          <span>
            <strong>{followingCount}</strong> abonnements
          </span>
        </div>
      </section>

      <section className="profilePublications">
        <h2>PUBLICATIONS</h2>

        {error ? (
          <p className="empty">
            Impossible de charger les publications.
          </p>
        ) : (
          <ProfilFeed
            posts={posts || []}
            currentUserId={user?.id || null}
          />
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

        .profileTitle {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 22px;
        }

        .profileTitle h1 {
          margin: 15px 0;
          font-size: clamp(32px, 6vw, 58px);
          overflow-wrap: anywhere;
        }

        .profileStats {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 24px;
          margin-top: 12px;
          color: #999;
          font-family: 'DM Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.3px;
        }

        .profileStats strong {
          color: white;
          font-size: 13px;
          font-weight: 600;
          margin-right: 4px;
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

          .profileHeader,
          .profilePublications {
            padding-left: 20px;
            padding-right: 20px;
          }

          .profileTitle {
            gap: 12px;
          }

          .profileTitle h1 {
            font-size: clamp(28px, 8vw, 42px);
          }

          .profileStats {
            gap: 14px;
            font-size: 10px;
          }
        }
      `}</style>
    </main>
  );
}
