
import { createClient } from "@/lib/supabase/server";
import Feed from "@/components/Feed";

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
    <main
      style={{
        minHeight: "100vh",
        backgroundImage: `
          linear-gradient(
            rgba(0,0,0,0.65),
            rgba(0,0,0,0.65)
          ),
          url("/fond.jpg")
        `,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
        backgroundRepeat: "no-repeat",
      }}
    >
      <header className="top">
        <a className="brand" href="/">
          MÉMOIRE<span>.</span>
        </a>

        <nav>
          <a href="/">ACCUEIL</a>
          <a href="/galerie">GALERIE</a>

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

      <section className="intro">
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
      </section>

      <Feed initialPosts={posts} />

      <footer>
        MÉMOIRE. <span>Documenter. Archiver. Transmettre.</span>
      </footer>
    </main>
  );
}
