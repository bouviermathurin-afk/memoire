
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HashtagsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: hashtags, error } = await supabase
    .from("hashtags")
    .select("id,name")
    .order("name", { ascending: true });

  const hashtagIds = (hashtags || []).map((tag) => tag.id);

  const { data: associations } = hashtagIds.length
    ? await supabase
        .from("discussion_hashtags")
        .select("hashtag_id,discussion_id")
        .in("hashtag_id", hashtagIds)
    : { data: [] };

  const counts: Record<string, number> = {};

  for (const association of associations || []) {
    counts[association.hashtag_id] =
      (counts[association.hashtag_id] || 0) + 1;
  }

  const sortedHashtags = [...(hashtags || [])].sort(
    (a, b) => (counts[b.id] || 0) - (counts[a.id] || 0)
  );

  return (
    <main className="hashtagsPage">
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

      <section className="hashtagsHeading">
        <p className="eyebrow">EXPLORER LES SUJETS</p>
        <h1>Les hashtags<span>.</span></h1>
        <p>
          Retrouvez les discussions autour des mobilisations,
          des luttes sociales et des témoignages.
        </p>
      </section>

      <section className="hashtagsContent">
        <div className="hashtagsSectionTitle">
          <h2>SUJETS POPULAIRES</h2>
          <span>{hashtags?.length || 0} HASHTAGS</span>
        </div>

        {error ? (
          <p className="hashtagEmpty">
            Impossible de charger les hashtags.
          </p>
        ) : !sortedHashtags.length ? (
          <div className="hashtagEmpty">
            <h2>Aucun hashtag pour le moment.</h2>
            <p>
              Les hashtags apparaîtront ici lorsque des membres
              publieront leurs discussions.
            </p>
          </div>
        ) : (
          <div className="hashtagsGrid">
            {sortedHashtags.map((tag, index) => (
              <Link
                href={`/hashtags/${tag.name}`}
                className="hashtagCard"
                key={tag.id}
              >
                <div className="hashtagCardTop">
                  <span className="hashtagRank">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="hashtagArrow">↗</span>
                </div>

                <h3>#{tag.name}</h3>

                <p>
                  {counts[tag.id] || 0}{" "}
                  {(counts[tag.id] || 0) > 1
                    ? "discussions"
                    : "discussion"}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <footer className="hashtagsFooter">TRIBUNE.</footer>
    </main>
  );
}
