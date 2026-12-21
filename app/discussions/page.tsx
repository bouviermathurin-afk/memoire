
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ForumActions from "./ForumActions";
import ParallaxBackground from "@/components/ParallaxBackground";

export const dynamic = "force-dynamic";

type Forum = {
  id: string;
  name: string;
  description: string | null;
  created_by: string;
  created_at: string;
};

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default async function DiscussionsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: forums, error } = await supabase
    .from("forums")
    .select("id, name, description, created_by, created_at")
    .order("created_at", { ascending: false });

  const forumIds = (forums || []).map((forum) => forum.id);
  const creatorIds = [
    ...new Set((forums || []).map((forum) => forum.created_by)),
  ];

  const [{ data: profiles }, { data: members }, { data: likes }] =
    forumIds.length
      ? await Promise.all([
          supabase
            .from("profiles")
            .select("id, username")
            .in("id", creatorIds),
          supabase
            .from("forum_members")
            .select("forum_id, user_id")
            .in("forum_id", forumIds),
          supabase
            .from("forum_likes")
            .select("forum_id, user_id")
            .in("forum_id", forumIds),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }];

  const usernames = new Map(
    (profiles || []).map((profile) => [profile.id, profile.username])
  );

  const memberCounts: Record<string, number> = {};
  const likeCounts: Record<string, number> = {};
  const joinedForums = new Set<string>();
  const likedForums = new Set<string>();

  for (const member of members || []) {
    memberCounts[member.forum_id] =
      (memberCounts[member.forum_id] || 0) + 1;

    if (member.user_id === user?.id) {
      joinedForums.add(member.forum_id);
    }
  }

  for (const like of likes || []) {
    likeCounts[like.forum_id] =
      (likeCounts[like.forum_id] || 0) + 1;

    if (like.user_id === user?.id) {
      likedForums.add(like.forum_id);
    }
  }

  return (
    <main className="forumsPage">
      <ParallaxBackground image="/fond-publier.jpg" />

      <div className="forumsForeground">
        <header className="top">
          <Link className="brand" href="/">
            TRIBUNE<span>.</span>
          </Link>

          <nav>
            <Link href="/">ACCUEIL</Link>
            <Link href="/discussions" className="active">
              DISCUSSIONS
            </Link>
            <Link href="/fil">FIL</Link>
            {user ? (
              <Link href="/compte">MON COMPTE</Link>
            ) : (
              <Link href="/connexion">CONNEXION</Link>
            )}
          </nav>
        </header>

        <section className="forumsIntro">
          <div>
            <p className="eyebrow">ESPACES COLLECTIFS</p>
            <h1>
              Les forums<span>.</span>
            </h1>
            <p className="forumsSubtitle">
              Créez des espaces, rejoignez des groupes et échangez librement.
            </p>
          </div>

          {user ? (
            <Link
              className="createForumButton"
              href="/discussions/nouveau-forum"
            >
              + CRÉER UN FORUM
            </Link>
          ) : (
            <Link className="createForumButton" href="/inscription">
              CRÉER UN COMPTE
            </Link>
          )}
        </section>

        <section className="forumsContent">
          <div className="forumsTopline">
            <span>TOUS LES FORUMS</span>
            <span>{forums?.length || 0} ESPACE(S)</span>
          </div>

          {error ? (
            <p className="forumsEmpty">
              Impossible de charger les forums pour le moment.
            </p>
          ) : !forums?.length ? (
            <div className="forumsEmpty">
              <h2>Aucun forum pour le moment.</h2>
              <p>Créez le premier espace de discussion de TRIBUNE.</p>
            </div>
          ) : (
            <div className="forumsGrid">
              {(forums as Forum[]).map((forum) => (
                <article className="forumCard" key={forum.id}>
                  <div className="forumCardTop">
                    <span className="forumLabel">FORUM</span>
                    <span className="forumDate">
                      {formatDate(forum.created_at)}
                    </span>
                  </div>

                  <Link
                    href={`/discussions/forum/${forum.id}`}
                    className="forumName"
                  >
                    {forum.name}
                  </Link>

                  <p className="forumDescription">
                    {forum.description?.trim() ||
                      "Aucune description pour le moment."}
                  </p>

                  <div className="forumCreator">
                    Créé par{" "}
                    <Link href={`/profil/${forum.created_by}`}>
                      @{usernames.get(forum.created_by) || "Utilisateur"}
                    </Link>
                  </div>

                  <div className="forumCardBottom">
                    <ForumActions
                      forumId={forum.id}
                      userId={user?.id || null}
                      createdBy={forum.created_by}
                      initialMemberCount={memberCounts[forum.id] || 0}
                      initialLikeCount={likeCounts[forum.id] || 0}
                      initiallyJoined={joinedForums.has(forum.id)}
                      initiallyLiked={likedForums.has(forum.id)}
                    />

                    <Link
                      href={`/discussions/forum/${forum.id}`}
                      className="openForumLink"
                    >
                      OUVRIR <span>→</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="forumsFooter">TRIBUNE.</footer>
      </div>

      <style>{`
        .forumsPage {
          position: relative;
          min-height: 100vh;
          color: #f5f5f5;
          background: transparent;
          isolation: isolate;
        }

        .forumsForeground {
          position: relative;
          z-index: 1;
          min-height: 100vh;
        }

        .forumsIntro {
          max-width: 1100px;
          margin: 0 auto;
          padding: 75px 25px 35px;
          display: flex;
          justify-content: space-between;
          align-items: end;
          gap: 25px;
        }

        .forumsIntro h1 {
          margin: 12px 0;
          font-size: clamp(42px, 7vw, 76px);
          line-height: 1;
          letter-spacing: -4px;
        }

        .forumsIntro h1 span,
        .brand span {
          color: #e43b36;
        }

        .forumsSubtitle {
          color: #aaa;
          line-height: 1.7;
          max-width: 540px;
        }

        .createForumButton {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 14px 18px;
          border: 1px solid #e43b36;
          color: white;
          text-decoration: none;
          font: 11px "DM Mono", monospace;
          letter-spacing: 1px;
          white-space: nowrap;
          transition: background .2s;
        }

        .createForumButton:hover {
          background: #e43b36;
        }

        .forumsContent {
          max-width: 1100px;
          margin: 0 auto;
          padding: 20px 25px 80px;
        }

        .forumsTopline {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 15px 0;
          margin-bottom: 20px;
          border-bottom: 1px solid #292929;
          color: #888;
          font: 11px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        .forumsGrid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .forumCard {
          min-width: 0;
          padding: 24px;
          border: 1px solid #292929;
          background: rgba(15, 15, 15, .88);
          transition: border-color .2s, transform .2s;
        }

        .forumCard:hover {
          border-color: #555;
          transform: translateY(-2px);
        }

        .forumCardTop {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          color: #888;
          font: 10px "DM Mono", monospace;
        }

        .forumLabel {
          color: #e43b36;
          letter-spacing: 1px;
        }

        .forumName {
          display: inline-block;
          margin-top: 25px;
          color: white;
          text-decoration: none;
          font-size: 25px;
          font-weight: 700;
          letter-spacing: -1px;
          overflow-wrap: anywhere;
        }

        .forumName:hover {
          color: #e43b36;
        }

        .forumDescription {
          min-height: 52px;
          margin: 12px 0 20px;
          color: #aaa;
          font-size: 14px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .forumCreator {
          color: #777;
          font: 11px "DM Mono", monospace;
        }

        .forumCreator a {
          color: #ddd;
          text-decoration: none;
        }

        .forumCardBottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-top: 22px;
          padding-top: 16px;
          border-top: 1px solid #292929;
        }

        .openForumLink {
          color: white;
          text-decoration: none;
          font: 11px "DM Mono", monospace;
          letter-spacing: 1px;
          white-space: nowrap;
        }

        .openForumLink span {
          color: #e43b36;
          margin-left: 5px;
        }

        .forumsEmpty {
          padding: 65px 20px;
          border: 1px solid #292929;
          text-align: center;
          color: #999;
          line-height: 1.8;
          background: rgba(15, 15, 15, .75);
        }

        .forumsEmpty h2 {
          color: white;
          font-size: 20px;
        }

        .forumsFooter {
          padding: 30px 20px;
          border-top: 1px solid #292929;
          background: rgba(0, 0, 0, .8);
          text-align: center;
          font-weight: 700;
        }

        @media (max-width: 650px) {
          .forumsIntro {
            align-items: flex-start;
            flex-direction: column;
            padding-top: 55px;
          }

          .forumsGrid {
            grid-template-columns: 1fr;
          }

          .forumCard {
            padding: 20px;
          }

          .forumName {
            font-size: 22px;
          }
        }
      `}</style>
    </main>
  );
}
