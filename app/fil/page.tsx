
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

type PageProps = {
  searchParams: Promise<{ tri?: string }>;
};

export default async function FilPage({ searchParams }: PageProps) {
  const { tri } = await searchParams;
  const sortByLikes = tri === "likes";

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

  const sortedPosts = [...(posts || [])];

  if (sortByLikes) {
    sortedPosts.sort((a, b) => {
      const likesA = (likes || []).filter(
        (like) => like.post_id === a.id
      ).length;

      const likesB = (likes || []).filter(
        (like) => like.post_id === b.id
      ).length;

      return (
        likesB - likesA ||
        new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      );
    });
  }

  return (
    <main className="feedPage">
      <TopBar isLoggedIn={!!user} />

      <section className="feedContent">
        <header className="feedHeader">
          <div className="feedWarning">
            <p className="feedIntro">
              Le Fil n'est pas un forum
            </p>

            <p className="feedDescription">
              C'est un espace d'information générale.
              Évite les messages inutiles, répétitifs ou personnels afin de
              préserver la qualité des publications.
            </p>

            <div className="feedRules">
              <p>
                <span>•</span> Une publication toutes les 5 minutes maximum.
              </p>
              <p>
                <span>•</span> Chaque publication est supprimée automatiquement après 24 heures.
              </p>
            </div>
          </div>

          <FeedPublishButton
            isLoggedIn={!!user}
            lastPostAt={lastPostResult.data?.created_at ?? null}
          />
        </header>

        <div className="feedFilters">
          <span className="feedFilterLabel">AFFICHER :</span>

          <a
            href="/fil"
            className={!sortByLikes ? "feedFilter active" : "feedFilter"}
            aria-current={!sortByLikes ? "page" : undefined}
          >
            PLUS RÉCENTS
          </a>

          <a
            href="/fil?tri=likes"
            className={sortByLikes ? "feedFilter active" : "feedFilter"}
            aria-current={sortByLikes ? "page" : undefined}
          >
            PLUS AIMÉS
          </a>
        </div>

        <div className="feedList">
          {error ? (
            <p className="feedEmpty">Impossible de charger le fil.</p>
          ) : !sortedPosts.length ? (
            <div className="feedEmpty">
              <h2>Le fil est encore vide.</h2>
            </div>
          ) : (
            (sortedPosts as FeedPostData[]).map((post) => {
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
          gap: 24px;
          margin-bottom: 30px;
          padding-bottom: 24px;
          border-bottom: 1px solid #292929;
        }

        .feedWarning {
          flex: 1;
          max-width: 470px;
          margin: 0;
          color: #999;
          font-size: 12px;
          line-height: 1.7;
        }

        .feedIntro {
          margin: 0 0 8px;
          color: white;
          font-size: 17px;
          font-weight: 700;
          letter-spacing: -0.3px;
        }

        .feedDescription {
          margin: 0 0 16px;
        }

        .feedRules {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding-top: 12px;
          color: #ccc;
          font-size: 11px;
        }

        .feedRules p {
          margin: 0;
        }

        .feedRules span {
          margin-right: 7px;
          color: white;
          font-weight: 700;
        }

        .feedFilters {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 18px;
          margin-bottom: 20px;
        }

        .feedFilterLabel {
          color: #777;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .feedFilter {
          color: #888;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
          text-decoration: none;
          transition: color 0.2s ease;
        }

        .feedFilter:hover,
        .feedFilter.active {
          color: white;
        }

        .feedFilter.active {
          text-decoration: underline;
          text-decoration-color: #e43b36;
          text-underline-offset: 6px;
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
            flex-direction: column;
            align-items: stretch;
            gap: 18px;
          }

          .feedWarning {
            max-width: none;
            font-size: 11px;
          }

          .feedIntro {
            font-size: 16px;
          }

          .feedRules {
            font-size: 10px;
          }

          .feedFilters {
            gap: 13px;
          }
        }
      `}</style>
    </main>
  );
}
