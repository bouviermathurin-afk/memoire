
import { createClient } from "@/lib/supabase/server";
import PublicationFeed from "@/components/PublicationFeed";

export const dynamic = "force-dynamic";

export default async function Galerie() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("posts")
    .select(
      "id,user_id,media_url,media_type,caption,city,event_date,created_at,cc_license"
    )
    .eq("published", true)
    .order("event_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <main style={{ minHeight: "100vh" }}>
      <header className="top">
        <a className="brand" href="/">
          MÉMOIRE<span>.</span>
        </a>

        <nav>
          <a href="/">ACCUEIL</a>
          <a href="/galerie" className="active">GALERIE</a>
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
          <PublicationFeed
            posts={data || []}
            currentUserId={user?.id || null}
            showSearch
            emptyMessage="Aucune publication pour le moment."
          />
        )}
      </section>

      <footer>
        MÉMOIRE. Documenter. Archiver. Transmettre.
      </footer>
    </main>
  );
}
