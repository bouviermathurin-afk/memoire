
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DiscussionInteractions from "./DiscussionInteractions";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function DiscussionPage({ params }: Props) {
  const { id } = await params;

  // Vérifie que l'identifiant est bien un UUID.
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(id)) {
    notFound();
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: discussion, error } = await supabase
    .from("discussions")
    .select("id,user_id,title,content,category,created_at")
    .eq("id", id)
    .maybeSingle();

  if (error || !discussion) {
    notFound();
  }

  const [
    { data: profile },
    { data: replies },
    { data: hashtags },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("username")
      .eq("id", discussion.user_id)
      .maybeSingle(),

    supabase
      .from("replies")
      .select("id,user_id,parent_id,content,created_at")
      .eq("discussion_id", id)
      .order("created_at", { ascending: true }),

    supabase
      .from("discussion_hashtags")
      .select("hashtags(id,name)")
      .eq("discussion_id", id),
  ]);

  const replyUserIds = [
    ...new Set((replies || []).map((reply) => reply.user_id)),
  ];

  const { data: replyProfiles } = replyUserIds.length
    ? await supabase
        .from("profiles")
        .select("id,username")
        .in("id", replyUserIds)
    : { data: [] };

  const usernames = new Map(
    (replyProfiles || []).map((item) => [item.id, item.username])
  );

  const hashtagList = (hashtags || [])
    .map((item) => {
      const tag = Array.isArray(item.hashtags)
        ? item.hashtags[0]
        : item.hashtags;

      return tag;
    })
    .filter(Boolean);

  const categoryNames: Record<string, string> = {
    manifestations: "MANIFESTATIONS",
    "mouvements-sociaux": "MOUVEMENTS SOCIAUX",
    temoignages: "TÉMOIGNAGES",
    debats: "DÉBATS",
    actualites: "ACTUALITÉS",
  };

  const formattedDate = new Date(
    discussion.created_at
  ).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <main className="discussionPage">
      <header className="top">
        <Link className="brand" href="/">
          TRIBUNE<span>.</span>
        </Link>

        <nav>
          <Link href="/">ACCUEIL</Link>
          <Link href="/discussions">DISCUSSIONS</Link>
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

      <section className="discussionDetail">
        <Link href="/discussions" className="backLink">
          ← TOUTES LES DISCUSSIONS
        </Link>

        <p className="eyebrow">
          {categoryNames[discussion.category] || discussion.category}
        </p>

        <h1>{discussion.title}</h1>

        <div className="authorLine">
          PAR{" "}
          <Link href={`/profil/${discussion.user_id}`}>
            @{profile?.username || "Utilisateur"}
          </Link>

          <span>{formattedDate}</span>
        </div>

        <div className="discussionFullText">
          {discussion.content}
        </div>

        {hashtagList.length > 0 && (
          <div className="detailHashtags">
            {hashtagList.map((tag: { id: string; name: string }) => (
              <Link href={`/hashtags/${tag.name}`} key={tag.id}>
                #{tag.name}
              </Link>
            ))}
          </div>
        )}

        <DiscussionInteractions
          discussionId={discussion.id}
          discussionAuthorId={discussion.user_id}
          currentUserId={user?.id || null}
          initialReplies={(replies || []).map((reply) => ({
            ...reply,
            username: usernames.get(reply.user_id) || "Utilisateur",
          }))}
        />
      </section>

      <footer className="discussionPageFooter">
        TRIBUNE.
      </footer>
    </main>
  );
}
