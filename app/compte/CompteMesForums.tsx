"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getUsernameColor } from "@/lib/usernameColor";
import ForumActions from "../discussions/ForumActions";

type Forum = {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  created_by: string;
};

type Profile = {
  id: string;
  username: string | null;
};

type ForumCard = {
  forum: Forum;
  memberCount: number;
  isJoined: boolean;
  creatorUsername: string;
};

type SousOnglet = "createur" | "membre";

export default function CompteMesForums() {
  const [forumsCrees, setForumsCrees] = useState<ForumCard[]>([]);
  const [forumsRejoints, setForumsRejoints] = useState<ForumCard[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [sousOnglet, setSousOnglet] =
    useState<SousOnglet>("createur");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const forums =
    sousOnglet === "createur" ? forumsCrees : forumsRejoints;

  useEffect(() => {
    let cancelled = false;

    async function loadForums() {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (cancelled) return;

      if (authError || !user) {
        window.location.href = "/connexion";
        return;
      }

      setUserId(user.id);

      const [
        { data: createdData, error: createdError },
        { data: memberships, error: membershipError },
      ] = await Promise.all([
        supabase
          .from("forums")
          .select("id,name,description,created_at,created_by")
          .eq("created_by", user.id)
          .order("created_at", { ascending: false }),

        supabase
          .from("forum_members")
          .select("forum_id")
          .eq("user_id", user.id),
      ]);

      if (cancelled) return;

      if (createdError || membershipError) {
        setMessage(
          "Impossible de charger tes forums. " +
            (createdError?.message ||
              membershipError?.message ||
              "")
        );
        setLoading(false);
        return;
      }

      const created = (createdData || []) as Forum[];

      const createdIds = new Set(
        created.map((forum) => forum.id)
      );

      const joinedIds = [
        ...new Set(
          (memberships || [])
            .map((membership) => membership.forum_id)
            .filter((id) => !createdIds.has(id))
        ),
      ];

      let joined: Forum[] = [];

      if (joinedIds.length > 0) {
        const { data, error: joinedError } = await supabase
          .from("forums")
          .select("id,name,description,created_at,created_by")
          .in("id", joinedIds)
          .order("created_at", { ascending: false });

        if (cancelled) return;

        if (joinedError) {
          setMessage(
            "Impossible de charger les forums rejoints. " +
              joinedError.message
          );
          setLoading(false);
          return;
        }

        joined = (data || []) as Forum[];
      }

      const allForums = [...created, ...joined];

      if (allForums.length === 0) {
        setForumsCrees([]);
        setForumsRejoints([]);
        setLoading(false);
        return;
      }

      const forumIds = allForums.map((forum) => forum.id);
      const creatorIds = [
        ...new Set(allForums.map((forum) => forum.created_by)),
      ];

      const [
        { data: members, error: membersError },
        { data: profiles, error: profilesError },
      ] = await Promise.all([
        supabase
          .from("forum_members")
          .select("forum_id,user_id")
          .in("forum_id", forumIds),

        supabase
          .from("profiles")
          .select("id,username")
          .in("id", creatorIds),
      ]);

      if (cancelled) return;

      if (membersError || profilesError) {
        setMessage(
          "Impossible de charger les informations des forums. " +
            (membersError?.message ||
              profilesError?.message ||
              "")
        );
        setLoading(false);
        return;
      }

      const memberCounts: Record<string, number> = {};

      for (const member of members || []) {
        memberCounts[member.forum_id] =
          (memberCounts[member.forum_id] || 0) + 1;
      }

      const usernames = new Map(
        ((profiles || []) as Profile[]).map((profile) => [
          profile.id,
          profile.username,
        ])
      );

      const makeCards = (list: Forum[]): ForumCard[] =>
        list
          .map((forum) => ({
            forum,
            memberCount: memberCounts[forum.id] || 0,
            isJoined: (members || []).some(
              (member) =>
                member.forum_id === forum.id &&
                member.user_id === user.id
            ),
            creatorUsername:
              usernames.get(forum.created_by) || "Utilisateur",
          }))
          .sort((a, b) => b.memberCount - a.memberCount);

      setForumsCrees(makeCards(created));
      setForumsRejoints(makeCards(joined));
      setLoading(false);
    }

    loadForums();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="myForums">
      <div className="subTabs">
        <button
          type="button"
          className={sousOnglet === "createur" ? "active" : ""}
          onClick={() => setSousOnglet("createur")}
        >
          CRÉATEUR
          <span>{forumsCrees.length}</span>
        </button>

        <button
          type="button"
          className={sousOnglet === "membre" ? "active" : ""}
          onClick={() => setSousOnglet("membre")}
        >
          MEMBRE
          <span>{forumsRejoints.length}</span>
        </button>
      </div>

      <div className="forumsTopline">
        <span>
          {sousOnglet === "createur"
            ? "LES FORUMS QUE J'AI CRÉÉS"
            : "LES FORUMS QUE J'AI REJOINTS"}
        </span>

        <span>
          {forums.length} FORUM{forums.length > 1 ? "S" : ""}
        </span>
      </div>

      {message && (
        <p className="forumsMessage">{message}</p>
      )}

      {loading ? (
        <p className="muted">Chargement...</p>
      ) : forums.length === 0 ? (
        <div className="forumsEmpty">
          {sousOnglet === "createur" ? (
            <>
              <h2>Tu n'as pas encore créé de forum.</h2>
              <p>
                Crée ton propre espace de discussion sur TRIBUNE.
              </p>
              <div className="emptyActions">
                <Link href="/discussions/nouveau-forum">
                  + CRÉER UN FORUM
                </Link>
              </div>
            </>
          ) : (
            <>
              <h2>Tu n'as rejoint aucun forum.</h2>
              <p>
                Découvre les espaces de discussion et rejoins
                ceux qui t'intéressent.
              </p>
              <div className="emptyActions">
                <Link href="/discussions">
                  DÉCOUVRIR LES FORUMS
                </Link>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="forumsList">
          {forums.map((item, index) => {
            const forum = item.forum;
            const isOwnForum = forum.created_by === userId;

            return (
              <article className="forumCard" key={forum.id}>
                <div className="forumRank">
                  {String(index + 1).padStart(2, "0")}
                </div>

                <div className="forumInfo">
                  <Link
                    href={`/discussions/forum/${forum.id}?from=compte`}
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
                        className="creatorUsername"
                        style={{
                          color: getUsernameColor(
                            userId ?? "",
                            forum.created_by
                          ),
                        }}
                      >
                        @{item.creatorUsername}
                      </Link>
                    )}
                  </p>
                </div>

                <div className="forumMembers">
                  <strong>{item.memberCount}</strong>
                  <span>
                    {item.memberCount > 1 ? "membres" : "membre"}
                  </span>
                </div>

                <div className="forumActions">
                  <ForumActions
                    forumId={forum.id}
                    userId={userId}
                    createdBy={forum.created_by}
                    initiallyJoined={item.isJoined}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}

      <style jsx>{`
        .myForums {
          width: 100%;
        }

        .subTabs {
          display: flex;
          gap: 28px;
          border-bottom: 1px solid #333;
          margin-bottom: 20px;
        }

        .subTabs button {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 14px 0;
          border: none;
          border-bottom: 2px solid transparent;
          margin-bottom: -1px;
          background: transparent;
          color: #888;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .subTabs button:hover {
          color: white;
        }

        .subTabs button.active {
          color: white;
          border-bottom-color: #e43b36;
        }

        .subTabs button span {
          color: #777;
        }

        .subTabs button.active span {
          color: #e43b36;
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
          border: 1px solid rgba(65, 65, 65, 0.65);
          border-radius: 3px;
          background: rgba(8, 8, 8, 0.94);
          transition: border-color 0.2s, background 0.2s;
        }

        .forumCard:hover {
          border-color: #555;
          background: rgba(8, 8, 8, 0.98);
        }

        .forumRank {
          color: #666;
          font: 13px "DM Mono", monospace;
        }

        .forumInfo {
          min-width: 0;
        }

        .forumName,
        .forumName:link,
        .forumName:visited,
        .forumName:hover,
        .forumName:active,
        .forumName:focus {
          display: inline-block;
          color: white !important;
          text-decoration: none !important;
          border: 0 !important;
          border-bottom: 0 !important;
          box-shadow: none !important;
          font-size: 19px;
          font-weight: 700;
          letter-spacing: -0.5px;
          overflow-wrap: anywhere;
          outline: none;
        }

        .forumName:hover {
          color: #e43b36 !important;
        }

        .creatorUsername,
        .creatorUsername:link,
        .creatorUsername:visited,
        .creatorUsername:hover,
        .creatorUsername:active,
        .creatorUsername:focus {
          color: inherit;
          text-decoration: none !important;
          border: 0 !important;
          border-bottom: 0 !important;
          box-shadow: none !important;
          outline: none;
          cursor: pointer;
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
          background: rgba(8, 8, 8, 0.94);
          text-align: center;
          color: #999;
          line-height: 1.8;
        }

        .forumsEmpty h2 {
          color: white;
          font-size: 20px;
        }

        .forumsEmpty p {
          font-size: 13px;
        }

        .emptyActions {
          display: flex;
          justify-content: center;
          gap: 25px;
          flex-wrap: wrap;
          margin-top: 25px;
        }

        .emptyActions a {
          color: #e43b36;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          text-decoration: none;
        }

        .emptyActions a:hover {
          color: white;
        }

        .forumsMessage {
          color: #ff7777;
          font-size: 13px;
          line-height: 1.6;
        }

        @media (max-width: 700px) {
          .subTabs {
            gap: 22px;
          }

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

          .forumName,
          .forumName:link,
          .forumName:visited,
          .forumName:hover,
          .forumName:active,
          .forumName:focus {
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
      `}</style>
    </section>
  );
}
