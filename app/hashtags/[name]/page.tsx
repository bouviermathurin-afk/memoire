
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
