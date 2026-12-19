
import { createClient } from "@/lib/supabase/server";
import Feed from "@/components/Feed";
import ParallaxBackground from "@/components/ParallaxBackground";

export const dynamic = "force-dynamic";

export default async function Home() {
  let posts: any[] = [];
  let isLoggedIn = false;

  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    isLoggedIn = !!user;

    const { data } = await supabase
      .from("posts")
      .select("id,caption,city,created_at,media_url,media_type,profiles(username)")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(30);

    posts = data ?? [];
  } catch {}

  return (
    <main style={{ minHeight: "100vh", position: "relative" }}>
      <ParallaxBackground />

      <div style={{ position: "relative", zIndex: 1 }}>
        <header className="top">
          <a className="brand" href="/">
            MÉMOIRE<span>.</span>
          </a>

          <nav>
            <a href="/">ACCUEIL</a>
            <a href="/galerie">GALERIE</a>
            <a href="/decouvrir">DÉCOUVRIR</a>

            {isLoggedIn ? (
              <>
                <a href="/publier">PUBLIER</a>
                <a href="/compte">MON COMPTE</a>
              </>
            ) : (
              <a href="/connexion">CONNEXION</a>
            )}
          </nav>
        </header>

        <section
          className="intro"
          style={{
            textAlign: "left",
            maxWidth: "900px",
            marginLeft: "auto",
            marginRight: "auto",
            paddingLeft: "25px",
            paddingRight: "25px",
          }}
        >
          <p className="eyebrow">
            ARCHIVES DOCUMENTAIRES INDÉPENDANTES
          </p>

          <h1>
            Les images
            <br />
            restent.
          </h1>

          <p className="muted">
            Témoignages visuels. Sans censure.
          </p>

          <div
            style={{
              maxWidth: "650px",
              marginTop: "28px",
              lineHeight: 1.8,
              color: "white",
              fontSize: "17px",
            }}
          >
            <p>
              Venez partager et consulter les photos et vidéos
              des manifestations en France, sans aucune
              censure et en toute bienveillance.
            </p>

            <p style={{ marginTop: "18px" }}>
              Cependant, un travail de modération sera
              évidemment assuré contre toutes les images
              n'ayant rien à voir avec ce sujet.
            </p>
          </div>
        </section>

        <Feed initialPosts={posts} />

        <footer
          style={{
            background: "#000",
            position: "relative",
            zIndex: 2,
            padding: "35px 20px",
            color: "white",
          }}
        >
          MÉMOIRE. <span>Documenter. Archiver. Transmettre.</span>
        </footer>
      </div>
    </main>
  );
}
