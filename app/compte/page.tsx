import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Feed from "@/components/Feed";

export const dynamic = "force-dynamic";

export default async function Compte() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/connexion");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();

  const { data: posts, error: postsError } = await supabase
    .from("posts")
    .select("id,caption,city,created_at,media_url,media_type,profiles(username)")
    .eq("user_id", user.id)
.eq("published", true)
.order("created_at", { ascending: false });
  return (
    <main>
      <header className="top">
        <a className="brand" href="/">MÉMOIRE<span>.</span></a>
        <nav>
          <a href="/">FIL</a>
          <a href="/galerie">GALERIE</a>
          <a href="/publier">PUBLIER</a>
        </nav>
      </header>

      <section className="intro">
        <p className="eyebrow">ESPACE PERSONNEL</p>
        <h1>Mon compte.</h1>
        <p className="muted">
          {profile?.username || "Membre de MÉMOIRE"}
        </p>
        <p className="muted">{user.email}</p>
      </section>

      <section id="feed">
        <h2>Mes publications</h2>
        {postsError ? (
  <p className="notice">Erreur : {postsError.message}</p>
) : posts && posts.length > 0 ? (
  <Feed initialPosts={posts.map((post: any) => ({
    ...post,
    profiles: Array.isArray(post.profiles)
      ? post.profiles[0] ?? { username: "" }
      : post.profiles ?? { username: "" }
  }))} />
) : (
  <p className="muted">Aucune publication trouvée pour ce compte.</p>
)}
          <Feed initialPosts={posts.map((post: any) => ({
  ...post,
  profiles: Array.isArray(post.profiles)
    ? post.profiles[0] ?? { username: "" }
    : post.profiles ?? { username: "" }
}))} />
        ) : (
          <p className="muted">Tu n'as pas encore publié de contenu.</p>
        )}
      </section>
    </main>
  );
}
