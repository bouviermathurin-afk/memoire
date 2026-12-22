
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ForumMessages from "./ForumMessages";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ForumPage({ params }: Props) {
  const { id } = await params;

  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    notFound();
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: forum, error: forumError } = await supabase
    .from("forums")
    .select("id, name, description, created_by, created_at")
    .eq("id", id)
    .single();

  if (forumError || !forum) {
    notFound();
  }

  const [
    { data: creator },
    { count: memberCount },
    membershipResult,
    messagesResult,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("username")
      .eq("id", forum.created_by)
      .maybeSingle(),

    supabase
      .from("forum_members")
      .select("*", { count: "exact", head: true })
      .eq("forum_id", id),

    user
      ? supabase
          .from("forum_members")
          .select("id")
          .eq("forum_id", id)
          .eq("user_id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),

    supabase
      .from("forum_messages")
      .select("id, forum_id, user_id, parent_id, content, created_at")
      .eq("forum_id", id)
      .order("created_at", { ascending: false })
      .limit(300),
  ]);

  const isMember = Boolean(membershipResult.data);

  const messages = messagesResult.data ?? [];
  const userIds = [...new Set(messages.map((message) => message.user_id))];

  const { data: profiles } = userIds.length
    ? await supabase
        .from("profiles")
        .select("id, username")
        .in("id", userIds)
    : { data: [] };

  const usernames: Record<string, string> = {};

  for (const profile of profiles ?? []) {
    usernames[profile.id] = profile.username;
  }

  return (
    <main className="forumPage">
      <nav className="forumNav">
        <Link href="/">ACCUEIL</Link>
        <Link href="/discussions">DISCUSSIONS</Link>
        <Link href="/fil">FIL</Link>
        <Link href={user ? "/compte" : "/connexion"}>
          {user ? "MON COMPTE" : "CONNEXION"}
        </Link>
      </nav>

      <section className="forumContent">
        <Link href="/discussions" className="backLink">
          ← RETOUR AUX FORUMS
        </Link>

        <header className="forumHeader">
          <p className="eyebrow">DISCUSSION PUBLIQUE</p>

          <h1>{forum.name}</h1>

          {forum.description && <p>{forum.description}</p>}

          <div className="forumMeta">
            <span>{memberCount ?? 0} membres</span>
            <span>
              Créé par {creator?.username ?? "Utilisateur"}
            </span>
          </div>
        </header>

        {!isMember && (
          <div className="readOnlyNotice">
            <p>
              Tu peux consulter librement les messages de ce forum.
              Pour participer à la discussion, tu dois d'abord le rejoindre.
            </p>

            {user ? (
              <Link href="/discussions" className="joinLink">
                REJOINDRE CE FORUM
              </Link>
            ) : (
              <Link href="/connexion" className="joinLink">
                SE CONNECTER POUR PARTICIPER
              </Link>
            )}
          </div>
        )}

        {messagesResult.error ? (
          <p className="forumError">
            Impossible de charger les messages : {messagesResult.error.message}
          </p>
        ) : (
          <ForumMessages
            forumId={forum.id}
            currentUserId={user?.id ?? ""}
            isMember={isMember}
            initialMessages={messages}
            initialUsernames={usernames}
          />
        )}
      </section>

      <style>{`
        .forumPage {
          min-height: 100vh;
          background: #090909;
          color: #f5f5f5;
        }

        .forumNav {
          position: sticky;
          top: 0;
          z-index: 10;
          display: flex;
          justify-content: center;
          flex-wrap: wrap;
          gap: 28px;
          padding: 24px;
          background: rgba(9,9,9,.9);
          border-bottom: 1px solid #292929;
          backdrop-filter: blur(12px);
        }

        .forumNav a,
        .backLink {
          color: #aaa;
          text-decoration: none;
          font-size: 11px;
          letter-spacing: 1px;
        }

        .forumNav a:hover,
        .backLink:hover {
          color: white;
        }

        /* En-tête compact */
        .forumContent {
          width: min(900px, 92%);
          margin: 0 auto;
          padding: 22px 0 120px;
        }

        .backLink {
          display: inline-block;
          margin-bottom: 16px;
        }

        .forumHeader {
          padding-bottom: 15px;
          border-bottom: 1px solid #292929;
        }

        .eyebrow {
          color: #e43b36;
          font: 10px monospace;
          letter-spacing: 1.5px;
          margin: 0;
        }

        .forumHeader h1 {
          margin: 8px 0;
          font-size: clamp(28px, 4vw, 42px);
          line-height: 1;
          letter-spacing: -2px;
          overflow-wrap: anywhere;
        }

        .forumHeader > p:not(.eyebrow) {
          color: #aaa;
          line-height: 1.4;
          font-size: 12px;
          margin: 6px 0;
        }

        .forumMeta {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
          margin-top: 10px;
          color: #777;
          font: 10px monospace;
        }

        .readOnlyNotice {
          margin: 18px 0;
          padding: 14px;
          border: 1px solid #333;
          background: #111;
          color: #aaa;
          font-size: 12px;
          line-height: 1.5;
        }

        .joinLink {
          display: inline-block;
          margin-top: 6px;
          color: #55a8ff;
          text-decoration: none;
          font: 11px monospace;
          letter-spacing: 1px;
        }

        .forumError {
          color: #ff7777;
          padding: 20px 0;
        }

        @media (max-width: 600px) {
          .forumNav {
            gap: 14px;
            padding: 18px 10px;
          }

          .forumContent {
            padding-top: 15px;
          }

          .backLink {
            margin-bottom: 12px;
          }

          .forumHeader h1 {
            font-size: 30px;
          }
        }
      `}</style>
    </main>
  );
}
