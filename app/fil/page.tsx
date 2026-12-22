import { createClient } from "@/lib/supabase/server";
import FeedPost from "./FeedPost";
import FeedComposer from "./FeedComposer";
import TopBar from "@/components/TopBar";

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

  const [{ data: posts, error }, lastPostResult] = await Promise.all([
    supabase
      .from("feed_posts")
      .select("id, user_id, content, created_at")
      .order("created_at", { ascending: false })
      .limit(50),

    user
      ? supabase
          .from("feed_posts")
          .select("created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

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
    (profiles || []).map((profile) => [
      profile.id,
      profile.username || "Utilisateur",
    ])
  );

  for (const profile of replyProfiles || []) {
    usernames[profile.id] = profile.username || "Utilisateur";
  }

  return (
    <main className="feedPage">
      <TopBar isLoggedIn={!!user} />

      <section className="feedContent">
        <header className="feedHeader">
          <div>
            <p className="eyebrow">ESPACE PUBLIC</p>
            <h1>
              Le fil<span>.</span>
            </h1>
            <p className="feedSubtitle">
              Les idées et les conversations de la communauté.
            </p>
          </div>

          <div className="feedCounter">
            <span>PUBLICATIONS</span>
            <strong>{posts?.length ?? 0}</strong>
          </div>
        </header>

        <div className="feedList">
          {error ? (
            <p className="feedEmpty">
              Impossible de charger le fil.
            </p>
          ) : !posts?.length ? (
            <div className="feedEmpty">
              <h2>Le fil est encore vide.</h2>
              <p>
                Prends la parole et lance la première conversation.
              </p>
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

      <FeedComposer
        isLoggedIn={!!user}
        lastPostAt={lastPostResult.data?.created_at ?? null}
      />

      <footer className="feedFooter">TRIBUNE.</footer>

      <style>{`
        .feedPage {
          min-height: 100vh;
          color: white;
          background: transparent;
          padding-bottom: 150px;
        }

        .feedContent {
          width: min(100% - 40px, 760px);
          margin: 0 auto;
          padding: 48px 0 70px;
        }

        .feedHeader {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
          margin-bottom: 30px;
          padding-bottom: 24px;
          border-bottom: 1px solid #292929;
        }

        .feedHeader h1 {
          margin: 12px 0 0;
          font-size: clamp(42px, 7vw, 65px);
          line-height: 1;
          letter-spacing: -4px;
        }

        .feedHeader h1 span {
          color: #e43b36;
        }

        .feedSubtitle {
          margin: 13px 0 0;
          color: #888;
          font-size: 13px;
          line-height: 1.6;
        }

        .feedCounter {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 5px;
          color: #777;
          font: 9px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        .feedCounter strong {
          color: white;
          font-size: 20px;
          font-weight: 500;
        }

        .feedList {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .feedEmpty {
          padding: 55px 20px;
          border: 1px solid #292929;
          background: rgba(15, 15, 15, .9);
          color: #aaa;
          text-align: center;
          line-height: 1.8;
        }

        .feedEmpty h2 {
          color: white;
          font-size: 20px;
        }

        .feedEmpty p {
          font-size: 13px;
        }

        .feedFooter {
          padding: 30px 20px;
          border-top: 1px solid #292929;
          background: #000;
          text-align: center;
          font-weight: 700;
        }

        @media (max-width: 550px) {
          .feedContent {
            padding-top: 30px;
          }

          .feedHeader {
            align-items: flex-end;
          }

          .feedSubtitle {
            max-width: 260px;
          }
        }
      `}</style>
    </main>
  );
}
