
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const categories = [
  { name: "TOUT", slug: "tout" },
  { name: "MANIFESTATIONS", slug: "manifestations" },
  { name: "MOUVEMENTS SOCIAUX", slug: "mouvements-sociaux" },
  { name: "TÉMOIGNAGES", slug: "temoignages" },
  { name: "DÉBATS", slug: "debats" },
  { name: "ACTUALITÉS", slug: "actualites" },
];

type Discussion = {
  id: string;
  user_id: string;
  title: string;
  content: string;
  category: string;
  created_at: string;
};

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function categoryName(slug: string) {
  return categories.find((category) => category.slug === slug)?.name || slug;
}

export default async function DiscussionsPage({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string }>;
}) {
  const { categorie } = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let query = supabase
    .from("discussions")
    .select("id, user_id, title, content, category, created_at")
    .order("created_at", { ascending: false });

  if (categorie && categorie !== "tout") {
    query = query.eq("category", categorie);
  }

  const { data: discussions, error } = await query;

  const userIds = [...new Set((discussions || []).map((item) => item.user_id))];

  const { data: profiles } = userIds.length
    ? await supabase.from("profiles").select("id, username").in("id", userIds)
    : { data: [] };

  const usernames = new Map(
    (profiles || []).map((profile) => [profile.id, profile.username])
  );

  const discussionIds = (discussions || []).map((item) => item.id);

  const { data: likes } = discussionIds.length
    ? await supabase
        .from("discussion_likes")
        .select("discussion_id, user_id")
        .in("discussion_id", discussionIds)
    : { data: [] };

  const { data: replies } = discussionIds.length
    ? await supabase
        .from("replies")
        .select("discussion_id")
        .in("discussion_id", discussionIds)
    : { data: [] };

  const likeCounts: Record<string, number> = {};
  const replyCounts: Record<string, number> = {};

  for (const like of likes || []) {
    likeCounts[like.discussion_id] =
      (likeCounts[like.discussion_id] || 0) + 1;
  }

  for (const reply of replies || []) {
    replyCounts[reply.discussion_id] =
      (replyCounts[reply.discussion_id] || 0) + 1;
  }

  return (
    <main className="forumPage">
      <header className="top">
        <Link className="brand" href="/">
          TRIBUNE<span>.</span>
        </Link>

        <nav>
          <Link href="/">ACCUEIL</Link>
          <Link href="/discussions" className="active">DISCUSSIONS</Link>
          <Link href="/hashtags">HASHTAGS</Link>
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

      <section className="forumHeading">
        <p className="eyebrow">ESPACE DE DISCUSSION</p>
        <h1>Les discussions<span>.</span></h1>
        <p>
          Des mobilisations citoyennes aux témoignages personnels,
          échangeons autour des mouvements sociaux.
        </p>

        {user ? (
          <Link className="forumPublishButton" href="/discussions/nouvelle">
            + OUVRIR UNE DISCUSSION
          </Link>
        ) : (
          <Link className="forumPublishButton" href="/inscription">
            REJOINDRE LA DISCUSSION
          </Link>
        )}
      </section>

      <section className="forumContent">
        <div className="forumCategories">
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={
                category.slug === "tout"
                  ? "/discussions"
                  : `/discussions?categorie=${category.slug}`
              }
              className={
                (categorie || "tout") === category.slug
                  ? "forumCategory selected"
                  : "forumCategory"
              }
            >
              {category.name}
            </Link>
          ))}
        </div>

        <div className="discussionList">
          {error ? (
            <p className="empty">
              Impossible de charger les discussions.
            </p>
          ) : !discussions?.length ? (
            <div className="discussionEmpty">
              <h2>Aucune discussion pour le moment.</h2>
              <p>Sois le premier à ouvrir le débat.</p>
              {user && (
                <Link href="/discussions/nouvelle">
                  CRÉER UNE DISCUSSION
                </Link>
              )}
            </div>
          ) : (
            discussions.map((discussion: Discussion) => (
              <article className="discussionCard" key={discussion.id}>
                <div className="discussionMeta">
                  <span className="discussionCategory">
                    {categoryName(discussion.category)}
                  </span>
                  <span>{formatDate(discussion.created_at)}</span>
                </div>

                <Link
                  href={`/discussions/${discussion.id}`}
                  className="discussionTitle"
                >
                  {discussion.title}
                </Link>

                <p className="discussionContent">
                  {discussion.content.length > 280
                    ? discussion.content.slice(0, 280) + "…"
                    : discussion.content}
                </p>

                <div className="discussionFooter">
                  <Link
                    href={`/profil/${discussion.user_id}`}
                    className="discussionAuthor"
                  >
                    @{usernames.get(discussion.user_id) || "Utilisateur"}
                  </Link>

                  <div className="discussionStats">
                    <span>♥ {likeCounts[discussion.id] || 0}</span>
                    <span>↩ {replyCounts[discussion.id] || 0}</span>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <footer className="forumFooter">
        TRIBUNE.
      </footer>

      <style jsx>{`
        .forumPage {
          min-height: 100vh;
          background: #090909;
          color: white;
        }

        .top {
          min-height: 72px;
          padding: 0 6vw;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          border-bottom: 1px solid #292929;
          background: rgba(9,9,9,.95);
          flex-wrap: wrap;
        }

        .brand {
          color: white;
          text-decoration: none;
          font-size: 25px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .brand span,
        .forumHeading h1 span {
          color: #e43b36;
        }

        nav {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 22px;
        }

        nav a {
          color: #999;
          text-decoration: none;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        nav a:hover,
        nav a.active {
          color: white;
        }

        .forumHeading {
          max-width: 1000px;
          margin: auto;
          padding: 75px 25px 55px;
          border-bottom: 1px solid #292929;
        }

        .eyebrow {
          color: #e43b36;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 2px;
        }

        .forumHeading h1 {
          margin: 20px 0;
          font-size: clamp(42px, 8vw, 78px);
          letter-spacing: -4px;
          line-height: 1;
        }

        .forumHeading > p:not(.eyebrow) {
          max-width: 600px;
          color: #aaa;
          font-size: 15px;
          line-height: 1.8;
        }

        .forumPublishButton {
          display: inline-block;
          margin-top: 25px;
          padding: 14px 20px;
          background: #e43b36;
          color: white;
          text-decoration: none;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .forumContent {
          max-width: 1000px;
          margin: auto;
          padding: 35px 25px 70px;
        }

        .forumCategories {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 30px;
        }

        .forumCategory {
          padding: 10px 13px;
          border: 1px solid #292929;
          color: #999;
          text-decoration: none;
          font: 10px 'DM Mono', monospace;
          letter-spacing: .5px;
        }

        .forumCategory.selected,
        .forumCategory:hover {
          color: white;
          border-color: #e43b36;
        }

        .discussionList {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .discussionCard {
          padding: 25px;
          background: #141414;
          border: 1px solid #292929;
        }

        .discussionMeta,
        .discussionFooter,
        .discussionStats {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
        }

        .discussionMeta {
          justify-content: space-between;
          gap: 12px;
          color: #777;
          font: 10px 'DM Mono', monospace;
        }

        .discussionCategory {
          color: #e43b36;
          letter-spacing: 1px;
        }

        .discussionTitle {
          display: block;
          margin-top: 17px;
          color: white;
          text-decoration: none;
          font-size: 22px;
          font-weight: 700;
          line-height: 1.35;
        }

        .discussionTitle:hover {
          color: #e43b36;
        }

        .discussionContent {
          margin: 12px 0 22px;
          color: #aaa;
          font-size: 14px;
          line-height: 1.8;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .discussionFooter {
          justify-content: space-between;
          gap: 15px;
          padding-top: 15px;
          border-top: 1px solid #292929;
        }

        .discussionAuthor {
          color: #ddd;
          text-decoration: none;
          font: 11px 'DM Mono', monospace;
        }

        .discussionStats {
          gap: 18px;
          color: #888;
          font: 11px 'DM Mono', monospace;
        }

        .discussionEmpty,
        .empty {
          padding: 55px 20px;
          text-align: center;
          color: #999;
        }

        .discussionEmpty h2 {
          color: white;
          font-size: 20px;
        }

        .discussionEmpty a {
          display: inline-block;
          margin-top: 20px;
          color: #e43b36;
          text-decoration: none;
          font: 11px 'DM Mono', monospace;
        }

        .forumFooter {
          padding: 30px 6vw;
          border-top: 1px solid #292929;
          color: #777;
          font: 11px 'DM Mono', monospace;
        }

        @media (max-width: 650px) {
          .top {
            padding: 18px 20px;
            align-items: flex-start;
            flex-direction: column;
          }

          nav {
            gap: 14px;
          }

          .forumHeading {
            padding: 55px 20px 40px;
          }

          .forumContent {
            padding: 25px 15px 50px;
          }

          .discussionCard {
            padding: 19px;
          }

          .discussionTitle {
            font-size: 19px;
          }
        }
      `}</style>
    </main>
  );
}
