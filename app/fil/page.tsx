
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import FeedPost from "./FeedPost";

export const dynamic = "force-dynamic";

type FeedPostData = {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
};

export default async function FilPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: posts, error } = await supabase
    .from("feed_posts")
    .select("id, user_id, content, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  const postIds = (posts || []).map((post) => post.id);
  const userIds = [...new Set((posts || []).map((post) => post.user_id))];

  const [{ data: profiles }, { data: likes }, { data: replies }] =
    postIds.length
      ? await Promise.all([
          supabase
            .from("profiles")
            .select("id, username")
            .in("id", userIds),
          supabase
            .from("feed_post_likes")
            .select("post_id, user_id")
            .in("post_id", postIds),
          supabase
            .from("feed_replies")
            .select("id, post_id, user_id, content, created_at")
            .in("post_id", postIds)
            .order("created_at", { ascending: true })
            .limit(500),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }];

  const replyUserIds = [
    ...new Set((replies || []).map((reply) => reply.user_id)),
  ];

  const { data: replyProfiles } = replyUserIds.length
    ? await supabase
        .from("profiles")
        .select("id, username")
        .in("id", replyUserIds)
    : { data: [] };

  const usernames: Record<string, string> = Object.fromEntries(
    (profiles || []).map((profile) => [profile.id, profile.username])
  );

  for (const profile of replyProfiles || []) {
    usernames[profile.id] = profile.username;
  }

  return (
    <main className="feedPage">
      <header className="top">
        <Link className="brand" href="/">
          TRIBUNE<span>.</span>
        </Link>

        <nav>
          <Link href="/">ACCUEIL</Link>
          <Link href="/discussions">DISCUSSIONS</Link>
          <Link href="/fil" className="active">FIL</Link>
          {user ? (
            <Link href="/compte">MON COMPTE</Link>
          ) : (
            <Link href="/connexion">CONNEXION</Link>
          )}
        </nav>
      </header>

      <section className="feedContent">
        <div className="feedHeader">
          <div>
            <p className="eyebrow">ESPACE PUBLIC</p>
            <h1>Le fil<span>.</span></h1>
          </div>

          {user && (
            <Link href="/fil/nouveau" className="publishButton">
              + PUBLIER
            </Link>
          )}
        </div>

        <div className="feedList">
          {error ? (
            <p className="feedEmpty">Impossible de charger le fil.</p>
          ) : !posts?.length ? (
            <div className="feedEmpty">
              <h2>Le fil est encore vide.</h2>
              <p>Sois le premier à partager une publication.</p>
              {user && <Link href="/fil/nouveau">ÉCRIRE UNE PUBLICATION →</Link>}
            </div>
          ) : (
            (posts as FeedPostData[]).map((post) => {
              const postLikes = (likes || []).filter(
                (like) => like.post_id === post.id
              );

              const postReplies = (replies || [])
                .filter((reply) => reply.post_id === post.id)
                .map((reply) => ({
                  ...reply,
                  username: usernames[reply.user_id] || "Utilisateur",
                }));

              return (
                <FeedPost
                  key={post.id}
                  post={post}
                  username={usernames[post.user_id] || "Utilisateur"}
                  currentUserId={user?.id || null}
                  initialLikeCount={postLikes.length}
                  initiallyLiked={postLikes.some(
                    (like) => like.user_id === user?.id
                  )}
                  initialReplies={postReplies}
                  usernames={usernames}
                />
              );
            })
          )}
        </div>
      </section>

      <footer className="feedFooter">TRIBUNE.</footer>

      <style>{`
        .feedPage {
          min-height: 100vh;
          color: white;
          background: transparent;
        }

        .feedContent {
          width: min(100% - 40px, 760px);
          margin: 0 auto;
          padding: 55px 0 90px;
        }

        .feedHeader {
          display: flex;
          justify-content: space-between;
          align-items: end;
          gap: 20px;
          margin-bottom: 30px;
        }

        .feedHeader h1 {
          margin: 12px 0 0;
          font-size: clamp(42px, 7vw, 65px);
          line-height: 1;
          letter-spacing: -4px;
        }

        .feedHeader h1 span,
        .brand span {
          color: #e43b36;
        }

        .publishButton {
          padding: 13px 17px;
          border: 1px solid #e43b36;
          color: white;
          text-decoration: none;
          font: 11px "DM Mono", monospace;
          white-space: nowrap;
        }

        .publishButton:hover {
          background: #e43b36;
        }

        .feedList {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .feedEmpty {
          padding: 45px 20px;
          border: 1px solid #292929;
          color: #aaa;
          text-align: center;
          line-height: 1.8;
        }

        .feedEmpty h2 {
          color: white;
        }

        .feedEmpty a {
          color: #e43b36;
          text-decoration: none;
          font: 11px "DM Mono", monospace;
        }

        .feedFooter {
          padding: 30px 20px;
          border-top: 1px solid #292929;
          background: #000;
          text-align: center;
          font-weight: 700;
        }

        @media (max-width: 550px) {
          .feedHeader {
            align-items: flex-start;
          }
        }
      `}</style>
    </main>
  );
}
