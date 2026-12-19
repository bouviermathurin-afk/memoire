
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Galerie() {
  const s = await createClient();

  const {
    data: { user },
  } = await s.auth.getUser();

  const { data } = await s
    .from("posts")
    .select("id,media_url,media_type,caption,city,created_at")
    .eq("published", true)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <main>
      <header className="top">
        <a className="brand" href="/">
          MÉMOIRE<span>.</span>
        </a>

        <nav>
          <a href="/">ACCUEIL</a>
          <a href="/galerie">GALERIE</a>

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

        <div className="grid">
          {(data || []).map((p: any) => (
            <a key={p.id} href={p.media_url} target="_blank">
              <div className="thumb">
                {p.media_type === "video" ? (
                  <video src={p.media_url} />
                ) : (
                  <img
                    src={p.media_url}
                    alt={p.caption || "Archive"}
                  />
                )}
              </div>

              <small>
                {p.city || "Lieu non précisé"} ·{" "}
                {new Date(p.created_at).toLocaleDateString("fr-FR")}
              </small>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
