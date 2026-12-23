import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ForumActions from "./ForumActions";
import ParallaxBackground from "@/components/ParallaxBackground";
import TopBar from "@/components/TopBar";
import { getUsernameColor } from "@/lib/usernameColor";

export const dynamic = "force-dynamic";

type Forum = {
  id: string;
  name: string;
  description: string | null;
  created_by: string;
  created_at: string;
};

type Props = {
  searchParams: Promise<{ recherche?: string }>;
};

export default async function DiscussionsPage({ searchParams }: Props) {
  const { recherche = "" } = await searchParams;
  const search = recherche.trim();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let forumsQuery = supabase
    .from("forums")
    .select("id, name, description, created_by, created_at");

  if (search) {
    forumsQuery = forumsQuery.ilike("name", `${search}%`);
  }

  const { data: forums, error } = await forumsQuery;

  const forumIds = (forums || []).map((forum) => forum.id);
  const creatorIds = [
    ...new Set((forums || []).map((forum) => forum.created_by)),
  ];

  const [{ data: profiles }, { data: members }, { data: creationLimit }] =
    await Promise.all([
      forumIds.length
        ? supabase
            .from("profiles")
            .select("id, username")
            .in("id", creatorIds)
        : Promise.resolve({ data: [] }),

      forumIds.length
        ? supabase
            .from("forum_members")
            .select("forum_id, user_id")
            .in("forum_id", forumIds)
        : Promise.resolve({ data: [] }),

      user
        ? supabase
            .from("forum_creation_limits")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  const hasReachedLimit = !!creationLimit;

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
    (a, b) => (memberCounts[b.id] || 0) - (memberCounts[a.id] || 0)
  );

  const displayedForums = search
    ? sortedForums
    : sortedForums.slice(0, 10);

  return (
    <main className="forumsPage">
      <ParallaxBackground image="/fond-publier.jpg" />

      <div className="forumsForeground">
        <TopBar isLoggedIn={!!user} />

        <section className="forumsIntro">
          <div className="introMessage">
            <p>
              Les forums de TRIBUNE sont des espaces de discussions collectif
              autour de sujet divers.
            </p>

            <p>
              Chaque membre peut créer un seul forum afin de préserver
              la qualité des échanges et d'éviter la multiplication
              des espaces.
            </p>
          </div>

          <div className="forumHeaderActions">
            <form className="forumSearch" action="/discussions" method="GET">
              <input
                type="search"
                name="recherche"
                placeholder="Rechercher un forum..."
                defaultValue={search}
                aria-label="Rechercher un forum par son nom"
              />

              <button type="submit" aria-label="Rechercher">
                <svg
                  viewBox="0 0 24 24"
                  width="17"
                  height="17"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m16 16 4 4" />
                </svg>
              </button>
            </form>

            {hasReachedLimit ? (
              <button
                className="createForumButton limitReached"
                type="button"
                disabled
              >
                LIMITE ATTEINTE
              </button>
            ) : (
              <Link
                className="createForumButton"
                href={user ? "/discussions/nouveau-forum" : "/inscription"}
              >
                {user ? "+ CRÉER UN FORUM" : "CRÉER UN COMPTE"}
              </Link>
            )}
          </div>
        </section>

        <section className="forumsContent">
          <div className="forumsTopline">
            <span>
              {search
                ? "RÉSULTATS DE RECHERCHE"
                : "LES 10 FORUMS LES PLUS ACTIFS"}
            </span>

            {search && <span>{sortedForums.length} RÉSULTAT(S)</span>}
          </div>

          {error ? (
            <p className="forumsEmpty">
              Impossible de charger les forums pour le moment.
            </p>
          ) : !displayedForums.length ? (
            <div className="forumsEmpty">
              <h2>
                {search ? "Aucun forum trouvé." : "Aucun forum pour le moment."}
              </h2>

              <p>
                {search
                  ? `Aucun forum ne correspond au nom « ${search} ».`
                  : "Crée le premier forum de TRIBUNE."}
              </p>

              {search && (
                <Link className="clearSearch" href="/discussions">
                  EFFACER LA RECHERCHE
                </Link>
              )}
            </div>
          ) : (
            <div className="forumsList">
              {displayedForums.map((forum, index) => {
                const isOwnForum = user?.id === forum.created_by;
                const count = memberCounts[forum.id] || 0;

                return (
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
                        {isOwnForum ? (
                          <span className="createdByYou">vous</span>
                        ) : (
                          <Link
                            href={`/profil/${forum.created_by}`}
                            className="forumCreatorLink"
                            style={{
                              color: getUsernameColor(
                                user?.id ?? "",
                                forum.created_by
                              ),
                              textDecoration: "none",
                            }}
                          >
                            @{usernames.get(forum.created_by) || "Utilisateur"}
                          </Link>
                        )}
                      </p>
                    </div>

                    <div className="forumMembers">
                      <strong>{count}</strong>
                      <span>{count > 1 ? "membres" : "membre"}</span>
                    </div>

                    <div className="forumActions">
                      <ForumActions
                        forumId={forum.id}
                        userId={user?.id || null}
                        createdBy={forum.created_by}
                        initiallyJoined={joinedForums.has(forum.id)}
                      />
                    </div>
                  </article>
                );
              })}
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

        .introMessage {
          max-width: 520px;
          color: #aaa;
          font-size: 16px;
          line-height: 1.9;
        }

        .introMessage p {
          margin: 0 0 12px;
        }

        .forumHeaderActions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .forumSearch {
          display: flex;
          align-items: center;
          height: 43px;
          width: 230px;
          border: 1px solid #444;
          background: rgba(8, 8, 8, .94);
        }

        .forumSearch:focus-within {
          border-color: #e43b36;
        }

        .forumSearch input {
          width: 100%;
          min-width: 0;
          height: 100%;
          padding: 0 12px;
          border: 0;
          outline: 0;
          background: transparent;
          color: white;
          font: 11px "DM Mono", monospace;
        }

        .forumSearch input::placeholder {
          color: #777;
        }

        .forumSearch input::-webkit-search-cancel-button {
          cursor: pointer;
        }

        .forumSearch button {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 100%;
          flex-shrink: 0;
          border: 0;
          background: transparent;
          color: #aaa;
          cursor: pointer;
        }

        .forumSearch button:hover {
          color: #e43b36;
        }

        .createForumButton {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 13px 17px;
          border: 1px solid #e43b36;
          background: transparent;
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

        .createForumButton.limitReached {
          border-color: #555;
          background: #222;
          color: #888;
          cursor: not-allowed;
          opacity: 1;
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
          gap: 8px;
        }

        .forumCard {
          display: grid;
          grid-template-columns: 38px minmax(0, 1fr) 100px auto;
          align-items: center;
          gap: 22px;
          padding: 23px 16px;
          border: 1px solid rgba(65, 65, 65, .65);
          border-radius: 3px;
          background: rgba(8, 8, 8, .94);
          transition: border-color .2s, background .2s;
        }

        .forumCard:hover {
          border-color: #555;
          background: rgba(8, 8, 8, .98);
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
          color: #aaa;
          font-size: 13px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .forumCreator {
          margin: 8px 0 0;
          color: #888;
          font: 10px "DM Mono", monospace;
        }

        .forumCreator a {
          text-decoration: none;
        }

        .forumCreatorLink,
        .forumCreatorLink:link,
        .forumCreatorLink:visited,
        .forumCreatorLink:hover,
        .forumCreatorLink:focus,
        .forumCreatorLink:active {
          text-decoration: none !important;
          border: 0 !important;
          border-bottom: 0 !important;
          box-shadow: none !important;
        }

        .createdByYou {
          color: #78aaff;
        }

        .forumMembers {
          display: flex;
          justify-content: center;
          align-items: baseline;
          gap: 6px;
          white-space: nowrap;
        }

        .forumMembers strong {
          color: white;
          font-size: 23px;
          font-weight: 600;
        }

        .forumMembers span {
          color: #aaa;
          font-size: 11px;
        }

        .forumActions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
        }

        .forumsEmpty {
          padding: 60px 20px;
          border: 1px solid #292929;
          background: rgba(8, 8, 8, .94);
          text-align: center;
          color: #999;
          line-height: 1.8;
        }

        .forumsEmpty h2 {
          color: white;
          font-size: 20px;
        }

        .clearSearch {
          display: inline-block;
          margin-top: 15px;
          color: #e43b36;
          font: 10px "DM Mono", monospace;
          text-decoration: none;
          letter-spacing: 1px;
        }

        .clearSearch:hover {
          color: white;
        }

        .forumsFooter {
          padding: 30px 20px;
          border-top: 1px solid #292929;
          background: rgba(0, 0, 0, .95);
          text-align: center;
          font-weight: 700;
        }

        @media (max-width: 800px) {
          .forumsIntro {
            align-items: flex-start;
            flex-direction: column;
            padding-top: 50px;
          }

          .forumHeaderActions {
            width: 100%;
          }

          .forumSearch {
            flex: 1;
            width: auto;
          }
        }

        @media (max-width: 700px) {
          .forumCard {
            grid-template-columns: 25px minmax(0, 1fr) auto;
            gap: 12px;
            padding: 20px 12px;
          }

          .forumActions {
            grid-column: 2 / -1;
            justify-content: flex-start;
            padding-top: 8px;
          }

          .forumName {
            font-size: 17px;
          }

          .forumMembers {
            gap: 4px;
          }

          .forumMembers strong {
            font-size: 20px;
          }

          .forumMembers span {
            font-size: 10px;
          }
        }

        @media (max-width: 450px) {
          .forumHeaderActions {
            align-items: stretch;
            flex-direction: column;
          }

          .forumSearch {
            flex: none;
            width: 100%;
          }

          .createForumButton {
            width: 100%;
          }
        }
      `}</style>
    </main>
  );
}
