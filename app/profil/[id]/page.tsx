
import Link from "next/link";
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
      .from("feed_posts")
      .select("id, user_id, content, created_at")
      .eq("user_id", id)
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
        <Link className="brand" href="/">
          TRIBUNE<span>.</span>
        </Link>

        <nav>
          <Link href="/">ACCUEIL</Link>
          <Link href="/discussions">DISCUSSIONS</Link>
          <Link href="/fil">FIL</Link>

          {user ? (
            <>
              <Link href="/fil/nouveau">PUBLIER</Link>
              <Link href="/compte">MON COMPTE</Link>
            </>
          ) : (
            <Link href="/connexion">SE CONNECTER</Link>
          )}
        </nav>
      </header>

      <section className="profileHeader">
        <p className="eyebrow">PROFIL PUBLIC</p>

        <div className="profileTitle">
          <h1>@{profile.username || "Utilisateur"}</h1>

          {user && user.id !== profile.id && (
            <FollowButton
              profileId={profile.id}
              currentUserId={user.id}
            />
          )}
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

      <section className="profilePosts">
        <h2>PUBLICATIONS</h2>

        {error ? (
          <p className="empty">
            Impossible de charger les publications.
          </p>
        ) : postCount === 0 ? (
          <p className="empty">
            Aucune publication pour le moment.
          </p>
        ) : (
          <div className="postList">
            {posts?.map((post) => (
              <article className="postCard" key={post.id}>
                <div className="postMeta">
                  <span>FIL</span>
                  <time>
                    {new Date(post.created_at).toLocaleDateString("fr-FR")}
                  </time>
                </div>

                <p>{post.content}</p>

                <Link href="/fil" className="postLink">
                  RETROUVER DANS LE FIL →
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer>TRIBUNE.</footer>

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
          color: #e43b36;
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
          color: #e43b36;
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

        .profilePosts {
          padding: 40px 6vw;
          min-height: 350px;
        }

        .profilePosts h2 {
          font-size: 13px;
          letter-spacing: 2px;
          margin-bottom: 30px;
        }

        .empty {
          color: #999;
        }

        .postList {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .postCard {
          padding: 24px;
          border: 1px solid #292929;
          background: #111;
        }

        .postMeta {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          color: #888;
          font: 10px monospace;
        }

        .postMeta span {
          color: #e43b36;
          letter-spacing: 1px;
        }

        .postCard p {
          color: #ddd;
          font-size: 14px;
          line-height: 1.8;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .postLink {
          display: inline-block;
          margin-top: 10px;
          color: #e43b36;
          font: 10px monospace;
          letter-spacing: 1px;
          text-decoration: none;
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
          .profilePosts {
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

          .postCard {
            padding: 18px;
          }
        }
      `}</style>
    </main>
  );
}
