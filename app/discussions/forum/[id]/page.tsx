
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ForumMessages from "./ForumMessages";

export const dynamic = "force-dynamic";

export default async function ForumPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ) {
    notFound();
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: forum, error } = await supabase
    .from("forums")
    .select("id, name, description, created_by, created_at")
    .eq("id", id)
    .single();

  if (error || !forum) notFound();

  const { data: membership } = user
    ? await supabase
        .from("forum_members")
        .select("id")
        .eq("forum_id", id)
        .eq("user_id", user.id)
        .maybeSingle()
    : { data: null };

  const [{ data: creator }, { count: memberCount }] = await Promise.all([
    supabase
      .from("profiles")
      .select("username")
      .eq("id", forum.created_by)
      .maybeSingle(),
    supabase
      .from("forum_members")
      .select("id", { count: "exact", head: true })
      .eq("forum_id", id),
  ]);

  const isMember = !!membership;

  let initialMessages: {
    id: string;
    forum_id: string;
    user_id: string;
    parent_id: string | null;
    content: string;
    created_at: string;
  }[] = [];

  let usernames: Record<string, string> = {};

  if (isMember) {
    const { data: messages } = await supabase
      .from("forum_messages")
      .select("id, forum_id, user_id, parent_id, content, created_at")
      .eq("forum_id", id)
      .order("created_at", { ascending: true })
      .limit(300);

    initialMessages = messages || [];

    const userIds = [...new Set(initialMessages.map((message) => message.user_id))];

    const { data: profiles } = userIds.length
      ? await supabase
          .from("profiles")
          .select("id, username")
          .in("id", userIds)
      : { data: [] };

    usernames = Object.fromEntries(
      (profiles || []).map((profile) => [profile.id, profile.username])
    );
  }

  return (
    <main className="forumDetailPage">
      <header className="top">
        <Link className="brand" href="/">
          TRIBUNE<span>.</span>
        </Link>

        <nav>
          <Link href="/">ACCUEIL</Link>
          <Link href="/discussions" className="active">DISCUSSIONS</Link>
          <Link href="/fil">FIL</Link>
          {user ? (
            <Link href="/compte">MON COMPTE</Link>
          ) : (
            <Link href="/connexion">CONNEXION</Link>
          )}
        </nav>
      </header>

      <section className="forumDetailHeader">
        <Link href="/discussions" className="backLink">
          ← TOUS LES FORUMS
        </Link>

        <p className="eyebrow">FORUM DE GROUPE</p>
        <h1>{forum.name}<span>.</span></h1>

        {forum.description && (
          <p className="forumDescription">{forum.description}</p>
        )}

        <div className="forumDetailMeta">
          <span>{memberCount || 0} membre(s)</span>
          <span>
            Créé par{" "}
            <Link href={`/profil/${forum.created_by}`}>
              @{creator?.username || "Utilisateur"}
            </Link>
          </span>
        </div>
      </section>

      <section className="forumDetailContent">
        {isMember ? (
          <ForumMessages
            forumId={forum.id}
            currentUserId={user!.id}
            initialMessages={initialMessages}
            initialUsernames={usernames}
          />
        ) : (
          <div className="joinPrompt">
            <h2>Rejoins ce forum pour participer.</h2>
            <p>
              Les messages sont réservés aux membres de cet espace.
            </p>
            {user ? (
              <Link href="/discussions">
                RETOURNER AUX FORUMS POUR REJOINDRE →
              </Link>
            ) : (
              <Link href="/connexion">SE CONNECTER →</Link>
            )}
          </div>
        )}
      </section>

      <footer className="forumDetailFooter">TRIBUNE.</footer>

      <style>{`
        .forumDetailPage {
          min-height: 100vh;
          color: white;
          background: transparent;
        }

        .forumDetailHeader {
          max-width: 950px;
          margin: 0 auto;
          padding: 55px 25px 35px;
          border-bottom: 1px solid #292929;
        }

        .backLink {
          display: inline-block;
          margin-bottom: 40px;
          color: #999;
          text-decoration: none;
          font: 11px "DM Mono", monospace;
        }

        .backLink:hover {
          color: white;
        }

        .forumDetailHeader h1 {
          margin: 15px 0;
          font-size: clamp(40px, 7vw, 72px);
          line-height: 1.05;
          letter-spacing: -4px;
          overflow-wrap: anywhere;
        }

        .forumDetailHeader h1 span,
        .brand span {
          color: #e43b36;
        }

        .forumDescription {
          max-width: 700px;
          color: #aaa;
          line-height: 1.8;
          white-space: pre-wrap;
        }

        .forumDetailMeta {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          margin-top: 25px;
          color: #888;
          font: 11px "DM Mono", monospace;
        }

        .forumDetailMeta a {
          color: white;
          text-decoration: none;
        }

        .forumDetailContent {
          max-width: 950px;
          margin: 0 auto;
          padding: 30px 25px 90px;
        }

        .joinPrompt {
          padding: 45px 20px;
          border: 1px solid #292929;
          text-align: center;
        }

        .joinPrompt h2 {
          font-size: 22px;
        }

        .joinPrompt p {
          color: #999;
          line-height: 1.7;
        }

        .joinPrompt a {
          display: inline-block;
          margin-top: 15px;
          color: #e43b36;
          text-decoration: none;
          font: 11px "DM Mono", monospace;
        }

        .forumDetailFooter {
          padding: 30px 20px;
          border-top: 1px solid #292929;
          background: #000;
          text-align: center;
          font-weight: 700;
        }
      `}</style>
    </main>
  );
}
