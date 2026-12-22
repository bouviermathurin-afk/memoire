import { createClient } from "@/lib/supabase/server";
import FeedPost from "./FeedPost";
import FeedPublishButton from "./FeedPublishButton";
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
          <div className="feedTitle">
            <p className="eyebrow">ESPACE PUBLIC</p>
            <h1>
              Le fil<span>.</span>
            </h1>
          </div>

          <p className="feedWarning">
            Le FIL permet d'informer tout le monde.
            Ce n'est pas un forum : évitez les publications inutiles
            ou répétitives. Les abus pourront entraîner des sanctions.
          </p>

          <FeedPublishButton
            isLoggedIn={!!user}
            lastPostAt={lastPostResult.data?.created_at ?? null}
          />
        </header>

        <div className="feedList">
          {error ? (
            <p className="feedEmpty">Impossible de charger le fil.</p>
          ) : !posts?.length ? (
            <div className="feedEmpty">
              <h2>Le fil est encore vide.</h2>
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
          padding: 48px 0 70px;
        }

        .feedHeader {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 30px;
          padding-bottom: 24px;
          border-bottom: 1px solid #292929;
        }

        .feedTitle {
          flex-shrink: 0;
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

        .feedWarning {
          flex: 1;
          max-width: 310px;
          margin: 0 auto;
          color: #999;
          font-size: 10px;
          line-height: 1.5;
          text-align: center;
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
            gap: 10px;
          }

          .feedHeader h1 {
            font-size: 38px;
            letter-spacing: -3px;
          }

          .feedWarning {
            max-width: 180px;
            font-size: 9px;
            line-height: 1.4;
          }
        }
      `}</style>
    </main>
  );
}
