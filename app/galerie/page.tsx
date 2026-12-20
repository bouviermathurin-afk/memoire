
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Galerie() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("posts")
    .select(
      "id,user_id,media_url,media_type,caption,city,event_date,created_at"
    )
    .eq("published", true)
    .order("event_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <main
      style={{
        minHeight: "100vh",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          backgroundImage: `
            linear-gradient(
              rgba(0,0,0,0.62),
              rgba(0,0,0,0.72)
            ),
            url("/fond-galerie.jpg")
          `,
          backgroundSize: "100% 100%, cover",
          backgroundPosition: "center top, center top",
          backgroundRepeat: "no-repeat",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
        }}
      >
        <header className="top">
          <a className="brand" href="/">
            MÉMOIRE<span>.</span>
          </a>

          <nav>
            <a href="/">ACCUEIL</a>
            <a href="/galerie" className="active">
              GALERIE
            </a>
            <a href="/decouvrir">DÉCOUVRIR</a>

            {user ? (
              <>
                <a href="/publier">PUBLIER</a>
                <a href="/compte">MON COMPTE</a>
              </>
            ) : (
              <a href="/connexion">CONNEXION</a>
            )}
          </nav>
        </header>

        <section className="gallery">
          <h1>GALERIE</h1>

          {error ? (
            <p className="notice">
              Impossible de charger les publications.
            </p>
          ) : (
            <GalerieFeedWrapper
              posts={data || []}
              currentUserId={user?.id || null}
            />
          )}
        </section>

        <footer>
          MÉMOIRE. Documenter. Archiver. Transmettre.
        </footer>
      </div>
    </main>
  );
}

import GalerieFeed from "@/components/GalerieFeed";

function GalerieFeedWrapper({
  posts,
  currentUserId,
}: {
  posts: any[];
  currentUserId: string | null;
}) {
  return (
    <GalerieFeed
      posts={posts}
      currentUserId={currentUserId}
    />
  );
}
