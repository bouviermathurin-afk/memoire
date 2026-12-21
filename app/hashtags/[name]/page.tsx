
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const categories: Record<string, string> = {
  manifestations: "MANIFESTATIONS",
  "mouvements-sociaux": "MOUVEMENTS SOCIAUX",
  temoignages: "TÉMOIGNAGES",
  debats: "DÉBATS",
  actualites: "ACTUALITÉS",
};

export default async function HashtagDetailPage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  const hashtagName = decodeURIComponent(name).toLowerCase();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: hashtag, error: hashtagError } = await supabase
    .from("hashtags")
    .select("id,name")
    .eq("name", hashtagName)
    .maybeSingle();

  if (hashtagError || !hashtag) {
    notFound();
  }

  const { data: associations } = await supabase
    .from("discussion_hashtags")
    .select("discussion_id")
    .eq("hashtag_id", hashtag.id);

  const discussionIds = [
    ...new Set((associations || []).map((item) => item.discussion_id)),
  ];

  const { data: discussions, error } = discussionIds.length
    ? await supabase
        .from("discussions")
        .select("id,user_id,title,content,category,created_at")
        .in("id", discussionIds)
        .order("created_at", { ascending: false })
    : { data: [], error: null };

  const userIds = [
    ...new Set((discussions || []).map((discussion) => discussion.user_id)),
  ];

  const { data: profiles } = userIds.length
    ? await supabase
        .from("profiles")
        .select("id,username")
        .in("id", userIds)
    : { data: [] };

  const usernames = Object.fromEntries(
    (profiles || []).map((profile) => [profile.id, profile.username])
  );

  return (
    <main className="hashtagDetailPage">
      <style>{`
        .hashtagDetailPage {
          min-height: 100vh;
          background: #090909;
          color: white;
        }

        .hashtagDetailPage .top {
          min-height: 72px;
          padding: 0 6vw;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          flex-wrap: wrap;
          border-bottom: 1px solid #292929;
          background: rgba(9, 9, 9, 0.95);
        }

        .hashtagDetailPage .brand {
          color: white;
          text-decoration: none;
          font-size: 25px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .hashtagDetailPage .brand span {
          color: #e43b36;
        }

        .hashtagDetailPage nav {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 22px;
        }

        .hashtagDetailPage nav a {
          color: #999;
          text-decoration: none;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        .hashtagDetailPage nav a:hover,
        .hashtagDetailPage nav a.active {
          color: white;
        }

        .hashtagDetailHeading {
          max-width: 1000px;
          margin: auto;
          padding: 45px 25px 55px;
          border-bottom: 1px solid #292929;
        }

        .hashtagDetailHeading .hashtagBack {
          display: inline-block;
          margin-bottom: 45px;
          color: #999;
          text-decoration: none;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        .hashtagDetailHeading .hashtagBack:hover {
          color: white;
        }

        .hashtagDetailHeading .eyebrow {
          color: #e43b36;
          font: 11px "DM Mono", monospace;
          letter-spacing: 2px;
        }

        .hashtagDetailHeading h1 {
          margin: 18px 0;
          font-size: clamp(42px, 8vw, 78px);
          letter-spacing: -4px;
          line-height: 1;
          overflow-wrap: anywhere;
        }

        .hashtagDetailHeading > p:last-child {
          color: #999;
          font: 11px "DM Mono", monospace;
        }

        .hashtagDetailContent {
          max-width: 1000px;
          margin: auto;
          padding: 40px 25px 80px;
        }

        .hashtagDiscussionList {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .hashtagDiscussionCard {
          display: block;
          padding: 25px;
          background: #141414;
          border: 1px solid #292929;
          color: white;
          text-decoration: none;
          transition: border-color 0.2s;
        }

        .hashtagDiscussionCard:hover {
          border-color: #e43b36;
        }

        .hashtagDiscussionMeta {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          color: #888;
          font: 10px "DM Mono", monospace;
          letter-spacing: 0.5px;
        }

        .hashtagDiscussionCard h2 {
          margin: 22px 0 12px;
          font-size: clamp(19px, 3vw, 26px);
          line-height: 1.3;
        }

        .hashtagDiscussionExcerpt {
          color: #aaa;
          font-size: 14px;
          line-height: 1.8;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .hashtagDiscussionAuthor {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 22px;
          padding-top: 15px;
          border-top: 1px solid #292929;
          color: #888;
          font: 10px "DM Mono", monospace;
        }

        .hashtagDiscussionAuthor span {
          color: #e43b36;
          font-size: 16px;
        }

        .hashtagDetailEmpty {
          padding: 55px 20px;
          text-align: center;
          color: #999;
          line-height: 1.8;
        }

        .hashtagDetailEmpty h2 {
          color: white;
          font-size: 20px;
        }

        .hashtagDetailEmpty a {
          display: inline-block;
          margin-top: 20px;
          color: #e43b36;
          text-decoration: none;
          font: 11px "DM Mono", monospace;
        }

        .hashtagDetailFooter {
          padding: 30px 6vw;
          border-top: 1px solid #292929;
          color: #777;
          font: 11px "DM Mono", monospace;
        }

        @media (max-width: 650px) {
          .hashtagDetailPage .top {
            padding: 18px 20px;
            align-items: flex-start;
            flex-direction: column;
          }

          .hashtagDetailPage nav {
            gap: 14px;
          }

          .hashtagDetailHeading {
            padding: 35px 20px 40px;
          }

          .hashtagDetailContent {
            padding: 25px 15px 55px;
          }

          .hashtagDiscussionCard {
            padding: 18px;
          }
        }
      `}</style>

      <header className="top">
        <Link className="brand" href="/">
          TRIBUNE<span>.</span>
        </Link>

        <nav>
          <Link href="/">ACCUEIL</Link>
          <Link href="/discussions">DISCUSSIONS</Link>
          <Link href="/hashtags" className="active">HASHTAGS</Link>
          {user ? (
            <>
              <Link href="/discussions/nouvelle">PUBLIER</Link>
              <Link href="/compte">MON COMPTE</Link>
            </>
          ) : (
            <Link href="/connexion">CONNEXION</Link>
          )}
        </nav>
      </header>

      <section className="hashtagDetailHeading">
        <Link href="/hashtags" className="hashtagBack">
          ← TOUS LES HASHTAGS
        </Link>

        <p className="eyebrow">DISCUSSIONS AUTOUR DU SUJET</p>
        <h1>#{hashtag.name}</h1>
        <p>
          {discussions?.length || 0}{" "}
          {(discussions?.length || 0) > 1
            ? "discussions associées"
            : "discussion associée"}
        </p>
      </section>

      <section className="hashtagDetailContent">
        {error ? (
          <p className="hashtagDetailEmpty">
            Impossible de charger les discussions.
          </p>
        ) : !discussions?.length ? (
          <div className="hashtagDetailEmpty">
            <h2>Aucune discussion pour le moment.</h2>
            <p>
              Ce hashtag n'est pas encore associé à une discussion.
            </p>
            {user && (
              <Link href="/discussions/nouvelle">
                LANCER UNE DISCUSSION
              </Link>
            )}
          </div>
        ) : (
          <div className="hashtagDiscussionList">
            {discussions.map((discussion) => (
              <Link
                href={`/discussions/${discussion.id}`}
                className="hashtagDiscussionCard"
                key={discussion.id}
              >
                <div className="hashtagDiscussionMeta">
                  <span>
                    {categories[discussion.category] || discussion.category}
                  </span>
                  <span>
                    {new Date(discussion.created_at).toLocaleDateString(
                      "fr-FR",
                      {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      }
                    )}
                  </span>
                </div>

                <h2>{discussion.title}</h2>

                <p className="hashtagDiscussionExcerpt">
                  {discussion.content.length > 240
                    ? `${discussion.content.slice(0, 240)}…`
                    : discussion.content}
                </p>

                <div className="hashtagDiscussionAuthor">
                  Par @{usernames[discussion.user_id] || "membre"}
                  <span>→</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <footer className="hashtagDetailFooter">TRIBUNE.</footer>
    </main>
  );
}
