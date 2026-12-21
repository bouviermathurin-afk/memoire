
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
  const selectedCategory = categories.some(
    (item) => item.slug === categorie
  )
    ? categorie
    : "tout";

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let query = supabase
    .from("discussions")
    .select("id, user_id, title, content, category, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (selectedCategory !== "tout") {
    query = query.eq("category", selectedCategory);
  }

  const { data: discussions, error } = await query;

  const userIds = [
    ...new Set((discussions || []).map((item) => item.user_id)),
  ];

  const { data: profiles } = userIds.length
    ? await supabase
        .from("profiles")
        .select("id, username")
        .in("id", userIds)
    : { data: [] };

  const usernames = new Map(
    (profiles || []).map((profile) => [profile.id, profile.username])
  );

  const discussionIds = (discussions || []).map((item) => item.id);

  const { data: likes } = discussionIds.length
    ? await supabase
        .from("discussion_likes")
        .select("discussion_id")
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
                selectedCategory === category.slug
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
                    <span>♥ {likeCounts[discussion.id] || 0} likes</span>
                    <span>↩ {replyCounts[discussion.id] || 0} réponses</span>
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
    </main>
  );
}
