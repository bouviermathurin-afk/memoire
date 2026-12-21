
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

      <style>{`
        .hashtagsPage {
          min-height: 100vh;
          background: #090909;
          color: white;
        }

        .hashtagsPage .top {
          position: sticky;
          top: 0;
          z-index: 20;
        }

        .hashtagsHeading {
          max-width: 1000px;
          margin: auto;
          padding: 100px 25px 65px;
        }

        .hashtagsHeading h1 {
          font-size: clamp(48px, 8vw, 88px);
          letter-spacing: -5px;
          line-height: 1;
          margin: 20px 0;
        }

        .hashtagsHeading h1 span {
          color: #e43b36;
        }

        .hashtagsHeading > p:last-child {
          color: #999;
          max-width: 550px;
          font-size: 15px;
          line-height: 1.8;
        }

        .hashtagsContent {
          max-width: 1000px;
          margin: auto;
          padding: 0 25px 100px;
        }

        .hashtagsSectionTitle {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          padding-bottom: 20px;
          margin-bottom: 25px;
          border-bottom: 1px solid #292929;
        }

        .hashtagsSectionTitle h2 {
          font-size: 12px;
          letter-spacing: 2px;
        }

        .hashtagsSectionTitle span {
          color: #888;
          font: 10px monospace;
          letter-spacing: 1px;
        }

        .hashtagsGrid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 15px;
        }

        .hashtagCard {
          display: block;
          min-height: 145px;
          padding: 22px;
          color: white;
          text-decoration: none;
          background: #141414;
          border: 1px solid #292929;
          transition: border-color .2s, transform .2s;
        }

        .hashtagCard:hover {
          border-color: #e43b36;
          transform: translateY(-3px);
        }

        .hashtagCardTop {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .hashtagRank {
          color: #777;
          font: 11px monospace;
        }

        .hashtagArrow {
          color: #e43b36;
          font-size: 18px;
        }

        .hashtagCard h3 {
          margin: 25px 0 10px;
          font-size: 19px;
          overflow-wrap: anywhere;
        }

        .hashtagCard p {
          color: #888;
          font: 11px monospace;
        }

        .hashtagEmpty {
          padding: 45px 20px;
          color: #999;
          text-align: center;
          background: #141414;
          border: 1px solid #292929;
          line-height: 1.8;
        }

        .hashtagEmpty h2 {
          color: white;
          font-size: 17px;
          margin-bottom: 10px;
        }

        .hashtagsFooter {
          padding: 35px 20px;
          background: #000;
          border-top: 1px solid #222;
          color: white;
          text-align: center;
        }

        @media (max-width: 700px) {
          .hashtagsHeading {
            padding-top: 70px;
          }

          .hashtagsHeading h1 {
            letter-spacing: -3px;
          }

          .hashtagsGrid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .hashtagCard {
            padding: 16px;
          }
        }

        @media (max-width: 420px) {
          .hashtagsGrid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </main>
  );
}
