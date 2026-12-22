import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ForumMessages from "./ForumMessages";
import ForumMembership from "./ForumMembership";
import TopBar from "@/components/TopBar";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
};

export default async function ForumPage({
  params,
  searchParams,
}: Props) {
  const { id } = await params;
  const { from } = await searchParams;

  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    notFound();
  }

  const backUrl = from === "compte" ? "/compte" : "/discussions";
  const backLabel =
    from === "compte" ? "← RETOUR À MES FORUMS" : "← RETOUR AUX FORUMS";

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
  const isCreator = user?.id === forum.created_by;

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
      <TopBar isLoggedIn={!!user} />

      <section className="forumContent">
        <Link href={backUrl} className="backLink">
          {backLabel}
        </Link>

        <header className="forumHeader">
          <div className="forumHeaderInfo">
            <p className="eyebrow">DISCUSSION PUBLIQUE</p>

            <h1>{forum.name}</h1>

            {forum.description && (
              <p className="forumDescription">{forum.description}</p>
            )}

            <div className="forumMeta">
              <span>{memberCount ?? 0} membres</span>
              <span>
                Créé par {creator?.username ?? "Utilisateur"}
              </span>
            </div>
          </div>

          <ForumMembership
            forumId={forum.id}
            currentUserId={user?.id ?? ""}
            isMember={isMember}
            isCreator={isCreator}
          />
        </header>

        {messagesResult.error ? (
          <p className="forumError">
            Impossible de charger les messages : {messagesResult.error.message}
          </p>
        ) : (
          <ForumMessages
            key={isMember ? "member" : "visitor"}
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

        .forumContent {
          width: min(900px, 92%);
          margin: 0 auto;
          padding: 22px 0 120px;
        }

        .backLink {
          display: inline-block;
          margin-bottom: 17px;
          color: #aaa;
          text-decoration: none;
          font-size: 10px;
          letter-spacing: 1px;
        }

        .backLink:hover {
          color: white;
        }

        .forumHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
          padding: 0 0 17px;
          border-bottom: 1px solid #292929;
        }

        .forumHeaderInfo {
          flex: 1;
          min-width: 0;
        }

        .eyebrow {
          margin: 0 0 7px;
          color: #e43b36;
          font: 10px monospace;
          letter-spacing: 1.7px;
        }

        .forumHeader h1 {
          margin: 0;
          font-size: clamp(30px, 5vw, 48px);
          line-height: 1.1;
          letter-spacing: -2px;
          overflow-wrap: anywhere;
        }

        .forumDescription {
          margin: 8px 0 0;
          color: #aaa;
          font-size: 12px;
          line-height: 1.5;
        }

        .forumMeta {
          display: flex;
          flex-wrap: wrap;
          gap: 15px;
          margin-top: 12px;
          color: #777;
          font: 10px monospace;
        }

        .forumError {
          color: #ff7777;
          padding: 20px 0;
        }

        @media (max-width: 600px) {
          .forumContent {
            padding-top: 17px;
          }

          .backLink {
            margin-bottom: 13px;
          }

          .forumHeader {
            align-items: flex-start;
            gap: 12px;
            padding-bottom: 14px;
          }

          .forumHeader h1 {
            font-size: clamp(28px, 8vw, 38px);
          }
        }
      `}</style>
    </main>
  );
}
