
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
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: discussion, error } = await supabase
    .from("discussions")
    .select("id,user_id,title,content,category,created_at")
    .eq("id", id)
    .maybeSingle();

  if (error || !discussion) notFound();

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

  const replyUserIds = [...new Set((replies || []).map((reply) => reply.user_id))];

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
          <span>
            {new Date(discussion.created_at).toLocaleDateString("fr-FR", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>

        <div className="discussionFullText">{discussion.content}</div>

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

      <footer>TRIBUNE.</footer>

      <style jsx>{`
        .discussionPage {
          min-height: 100vh;
          background: #090909;
          color: white;
        }

        .top {
          min-height: 72px;
          padding: 0 6vw;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          flex-wrap: wrap;
          border-bottom: 1px solid #292929;
        }

        .brand {
          color: white;
          text-decoration: none;
          font-size: 25px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .brand span {
          color: #e43b36;
        }

        nav {
          display: flex;
          flex-wrap: wrap;
          gap: 22px;
        }

        nav a {
          color: #999;
          text-decoration: none;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        nav a:hover {
          color: white;
        }

        .discussionDetail {
          max-width: 800px;
          margin: auto;
          padding: 55px 25px 90px;
        }

        .backLink {
          color: #999;
          text-decoration: none;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .eyebrow {
          margin-top: 45px;
          color: #e43b36;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 2px;
        }

        h1 {
          margin: 20px 0;
          font-size: clamp(35px, 6vw, 58px);
          letter-spacing: -2px;
          line-height: 1.15;
          overflow-wrap: anywhere;
        }

        .authorLine {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 12px;
          color: #777;
          font: 10px 'DM Mono', monospace;
        }

        .authorLine a {
          color: #ddd;
          text-decoration: none;
        }

        .discussionFullText {
          margin-top: 40px;
          color: #ccc;
          font-size: 16px;
          line-height: 2;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .detailHashtags {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 30px;
        }

        .detailHashtags a {
          color: #e43b36;
          text-decoration: none;
          font: 12px 'DM Mono', monospace;
        }

        footer {
          padding: 30px 6vw;
          border-top: 1px solid #292929;
          color: #777;
          font: 11px 'DM Mono', monospace;
        }

        @media (max-width: 650px) {
          .top {
            padding: 18px 20px;
            align-items: flex-start;
            flex-direction: column;
          }

          nav {
            gap: 14px;
          }

          .discussionDetail {
            padding: 40px 20px 65px;
          }
        }
      `}</style>
    </main>
  );
}
