import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ForumActions from "./ForumActions";
import ParallaxBackground from "@/components/ParallaxBackground";
import TopBar from "@/components/TopBar";

export const dynamic = "force-dynamic";

type Forum = {
  id: string;
  name: string;
  description: string | null;
  created_by: string;
  created_at: string;
};

export default async function DiscussionsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: forums, error } = await supabase
    .from("forums")
    .select("id, name, description, created_by, created_at");

  const forumIds = (forums || []).map((forum) => forum.id);
  const creatorIds = [
    ...new Set((forums || []).map((forum) => forum.created_by)),
  ];

  const [{ data: profiles }, { data: members }] = forumIds.length
    ? await Promise.all([
        supabase
          .from("profiles")
          .select("id, username")
          .in("id", creatorIds),

        supabase
          .from("forum_members")
          .select("forum_id, user_id")
          .in("forum_id", forumIds),
      ])
    : [{ data: [] }, { data: [] }];

  const usernames = new Map(
    (profiles || []).map((profile) => [profile.id, profile.username])
  );

  const memberCounts: Record<string, number> = {};
  const joinedForums = new Set<string>();

  for (const member of members || []) {
    memberCounts[member.forum_id] =
      (memberCounts[member.forum_id] || 0) + 1;

    if (member.user_id === user?.id) {
      joinedForums.add(member.forum_id);
    }
  }

  const sortedForums = [...((forums || []) as Forum[])].sort(
    (a, b) =>
      (memberCounts[b.id] || 0) - (memberCounts[a.id] || 0)
  );

  return (
    <main className="forumsPage">
      <ParallaxBackground image="/fond-publier.jpg" />

      <div className="forumsForeground">
        <TopBar isLoggedIn={!!user} />

        <section className="forumsIntro">
          <div>
            <p className="eyebrow">ESPACES COLLECTIFS</p>

            <h1>
              Discussions<span>.</span>
            </h1>

            <p className="forumsSubtitle">
              Rejoins des espaces d'échange et participe aux discussions.
            </p>
          </div>

          <Link
            className="createForumButton"
            href={user ? "/discussions/nouveau-forum" : "/inscription"}
          >
            {user ? "+ CRÉER UN FORUM" : "CRÉER UN COMPTE"}
          </Link>
        </section>

        <section className="forumsContent">
          <div className="forumsTopline">
            <span>LES ESPACES LES PLUS ACTIFS</span>
            <span>{sortedForums.length} FORUM(S)</span>
          </div>

          {error ? (
            <p className="forumsEmpty">
              Impossible de charger les forums pour le moment.
            </p>
          ) : !sortedForums.length ? (
            <div className="forumsEmpty">
              <h2>Aucun forum pour le moment.</h2>
              <p>Crée le premier espace de discussion de TRIBUNE.</p>
            </div>
          ) : (
            <div className="forumsList">
              {sortedForums.map((forum, index) => (
                <article className="forumCard" key={forum.id}>
                  <div className="forumRank">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  <div className="forumInfo">
                    <Link
                      href={`/discussions/forum/${forum.id}`}
                      className="forumName"
                    >
                      {forum.name}
                    </Link>

                    {forum.description?.trim() && (
                      <p className="forumDescription">
                        {forum.description}
                      </p>
                    )}

                    <p className="forumCreator">
                      Créé par{" "}
                      <Link href={`/profil/${forum.created_by}`}>
                        @{usernames.get(forum.created_by) || "Utilisateur"}
                      </Link>
                    </p>
                  </div>

                  <div className="forumMembers">
                    <strong>{memberCounts[forum.id] || 0}</strong>
                    <span>MEMBRES</span>
                  </div>

                  <div className="forumActions">
                    <ForumActions
                      forumId={forum.id}
                      userId={user?.id || null}
                      createdBy={forum.created_by}
                      initialMemberCount={memberCounts[forum.id] || 0}
                      initiallyJoined={joinedForums.has(forum.id)}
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
          max-width: 1000px;
          margin: 0 auto;
          padding: 75px 25px 45px;
          display: flex;
          justify-content: space-between;
          align-items: end;
          gap: 25px;
        }

        .eyebrow {
          color: #e43b36;
          font: 11px "DM Mono", monospace;
          letter-spacing: 2px;
        }

        .forumsIntro h1 {
          margin: 12px 0;
          font-size: clamp(42px, 7vw, 72px);
          line-height: 1;
          letter-spacing: -4px;
        }

        .forumsIntro h1 span {
          color: #e43b36;
        }

        .forumsSubtitle {
          color: #aaa;
          line-height: 1.7;
          max-width: 500px;
        }

        .createForumButton {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 13px 17px;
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
          max-width: 1000px;
          margin: 0 auto;
          padding: 10px 25px 90px;
        }

        .forumsTopline {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 15px 0;
          margin-bottom: 10px;
          border-bottom: 1px solid #292929;
          color: #888;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        .forumsList {
          display: flex;
          flex-direction: column;
        }

        .forumCard {
          display: grid;
          grid-template-columns: 38px minmax(0, 1fr) 90px auto;
          align-items: center;
          gap: 22px;
          padding: 23px 10px;
          border-bottom: 1px solid #292929;
          transition: background .2s;
        }

        .forumCard:hover {
          background: rgba(15, 15, 15, .55);
        }

        .forumRank {
          color: #666;
          font: 13px "DM Mono", monospace;
        }

        .forumInfo {
          min-width: 0;
        }

        .forumName {
          color: white;
          text-decoration: none;
          font-size: 19px;
          font-weight: 700;
          letter-spacing: -.5px;
          overflow-wrap: anywhere;
        }

        .forumName:hover {
          color: #e43b36;
        }

        .forumDescription {
          margin: 7px 0;
          color: #999;
          font-size: 13px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .forumCreator {
          margin: 8px 0 0;
          color: #777;
          font: 10px "DM Mono", monospace;
        }

        .forumCreator a {
          color: #bbb;
          text-decoration: none;
        }

        .forumCreator a:hover {
          color: white;
        }

        .forumMembers {
          display: flex;
          flex-direction: column;
          gap: 4px;
          text-align: center;
        }

        .forumMembers strong {
          color: white;
          font-size: 19px;
          font-weight: 600;
        }

        .forumMembers span {
          color: #777;
          font: 9px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        .forumActions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 18px;
        }

        .openForumLink {
          color: white;
          text-decoration: none;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          white-space: nowrap;
        }

        .openForumLink span {
          color: #e43b36;
          margin-left: 5px;
        }

        .forumsEmpty {
          padding: 60px 20px;
          border-bottom: 1px solid #292929;
          text-align: center;
          color: #999;
          line-height: 1.8;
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

        @media (max-width: 700px) {
          .forumsIntro {
            align-items: flex-start;
            flex-direction: column;
            padding-top: 50px;
          }

          .forumCard {
            grid-template-columns: 25px minmax(0, 1fr) 65px;
            gap: 12px;
            padding: 20px 4px;
          }

          .forumActions {
            grid-column: 2 / -1;
            justify-content: space-between;
            padding-top: 8px;
          }

          .forumName {
            font-size: 17px;
          }

          .forumMembers strong {
            font-size: 17px;
          }
        }
      `}</style>
    </main>
  );
}
