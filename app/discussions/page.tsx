"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import ForumActions from "../discussions/ForumActions";

type Forum = {
  id: string;
  name: string;
  description: string | null;
  created_by: string;
  created_at: string;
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

export default function ComptePublications() {
  const [forums, setForums] = useState<ForumCard[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [sousOnglet, setSousOnglet] =
    useState<SousOnglet>("createur");

  const filteredForums = forums.filter((item) =>
    sousOnglet === "createur"
      ? item.forum.created_by === userId
      : item.forum.created_by !== userId
  );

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
        { data: createdForums, error: createdError },
        { data: memberships, error: membershipError },
      ] = await Promise.all([
        supabase
          .from("forums")
          .select("id,name,description,created_by,created_at")
          .eq("created_by", user.id),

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

      const created = (createdForums || []) as Forum[];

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
          .select("id,name,description,created_by,created_at")
          .in("id", joinedIds);

        if (cancelled) return;

        if (joinedError) {
          setMessage(
            "Impossible de charger les forums que tu as rejoints. " +
              joinedError.message
          );
          setLoading(false);
          return;
        }

        joined = (data || []) as Forum[];
      }

      const allForums = [...created, ...joined];
      const forumIds = allForums.map((forum) => forum.id);

      if (forumIds.length === 0) {
        setForums([]);
        setLoading(false);
        return;
      }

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
      const joinedForums = new Set<string>();

      for (const member of members || []) {
        memberCounts[member.forum_id] =
          (memberCounts[member.forum_id] || 0) + 1;

        if (member.user_id === user.id) {
          joinedForums.add(member.forum_id);
        }
      }

      const usernames = new Map(
        ((profiles || []) as Profile[]).map((profile) => [
          profile.id,
          profile.username,
        ])
      );

      const cards: ForumCard[] = allForums
        .map((forum) => ({
          forum,
          memberCount: memberCounts[forum.id] || 0,
          isJoined: joinedForums.has(forum.id),
          creatorUsername:
            usernames.get(forum.created_by) || "Utilisateur",
        }))
        .sort((a, b) => b.memberCount - a.memberCount);

      setForums(cards);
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
          <span>
            {forums.filter(
              (item) => item.forum.created_by === userId
            ).length}
          </span>
        </button>

        <button
          type="button"
          className={sousOnglet === "membre" ? "active" : ""}
          onClick={() => setSousOnglet("membre")}
        >
          MEMBRE
          <span>
            {forums.filter(
              (item) => item.forum.created_by !== userId
            ).length}
          </span>
        </button>
      </div>

      <div className="forumsTopline">
        <span>
          {sousOnglet === "createur"
            ? "LES FORUMS QUE J'AI CRÉÉS"
            : "LES FORUMS QUE J'AI REJOINTS"}
        </span>
        <span>
          {filteredForums.length} FORUM
          {filteredForums.length > 1 ? "S" : ""}
        </span>
      </div>

      {message && (
        <p className="forumsMessage">{message}</p>
      )}

      {loading ? (
        <p className="muted">Chargement...</p>
      ) : filteredForums.length === 0 ? (
        <div className="forumsEmpty">
          {sousOnglet === "createur" ? (
            <>
              <h2>Tu n'as pas encore créé de forum.</h2>
              <p>
                Lance ton propre espace de discussion et rassemble
                une communauté autour de tes idées.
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
                Découvre les espaces de discussion de TRIBUNE
                et rejoins ceux qui t'intéressent.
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
          {filteredForums.map((item, index) => {
            const forum = item.forum;
            const isOwnForum = userId === forum.created_by;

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
                      <Link href={`/profil/${forum.created_by}`}>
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
          gap: 8px;
          border-bottom: 1px solid #292929;
          margin-bottom: 10px;
        }

        .subTabs button {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 14px 18px;
          border: none;
          border-bottom: 2px solid transparent;
          margin-bottom: -1px;
          background: transparent;
          color: #777;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          cursor: pointer;
          transition: color .2s, border-color .2s;
        }

        .subTabs button:hover {
          color: white;
        }

        .subTabs button.active {
          color: white;
          border-bottom-color: #e43b36;
        }

        .subTabs button span {
          color: #888;
          font-size: 10px;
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
          color: #bbb;
          text-decoration: none;
        }

        .forumCreator a:hover {
          color: white;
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
          .subTabs button {
            flex: 1;
            justify-content: center;
            padding: 14px 8px;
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
      `}</style>
    </section>
  );
}
