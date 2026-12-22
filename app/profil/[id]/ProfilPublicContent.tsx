"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import FeedPost from "@/app/fil/FeedPost";

type Props = {
  profileId: string;
  profileUsername: string;
  currentUserId: string | null;
};

type Forum = {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  created_by: string;
};

type Post = {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
};

type Reply = {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  username: string;
};

type Like = {
  post_id: string;
  user_id: string;
};

type ReplyWithPost = Reply & {
  post: Post;
  postUsername: string;
};

type ForumCard = {
  forum: Forum;
  memberCount: number;
  creatorUsername: string;
};

type MainTab = "forums" | "publications";
type ForumTab = "createur" | "membre";
type PublicationTab = "publications" | "reponses";

export default function ProfilPublicContent({
  profileId,
  profileUsername,
  currentUserId,
}: Props) {
  const [supabase] = useState(() => createClient());

  const [mainTab, setMainTab] = useState<MainTab>("forums");
  const [forumTab, setForumTab] = useState<ForumTab>("createur");
  const [publicationTab, setPublicationTab] =
    useState<PublicationTab>("publications");

  const [createdForums, setCreatedForums] = useState<ForumCard[]>([]);
  const [joinedForums, setJoinedForums] = useState<ForumCard[]>([]);

  const [posts, setPosts] = useState<Post[]>([]);
  const [likes, setLikes] = useState<Like[]>([]);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [myReplies, setMyReplies] = useState<ReplyWithPost[]>([]);
  const [usernames, setUsernames] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const forums =
    forumTab === "createur" ? createdForums : joinedForums;

  useEffect(() => {
    let cancelled = false;

    async function loadProfileContent() {
      setLoading(true);
      setError("");

      const [
        { data: createdData, error: createdError },
        { data: memberships, error: membershipError },
        { data: postData, error: postError },
        { data: myReplyData, error: replyError },
      ] = await Promise.all([
        supabase
          .from("forums")
          .select("id,name,description,created_at,created_by")
          .eq("created_by", profileId)
          .order("created_at", { ascending: false }),

        supabase
          .from("forum_members")
          .select("forum_id")
          .eq("user_id", profileId),

        supabase
          .from("feed_posts")
          .select("id,user_id,content,created_at")
          .eq("user_id", profileId)
          .order("created_at", { ascending: false }),

        supabase
          .from("feed_replies")
          .select("id,post_id,user_id,content,created_at")
          .eq("user_id", profileId)
          .order("created_at", { ascending: false }),
      ]);

      if (cancelled) return;

      if (createdError || membershipError || postError || replyError) {
        setError("Impossible de charger toutes les informations du profil.");
        setLoading(false);
        return;
      }

      const created = (createdData || []) as Forum[];
      const loadedPosts = (postData || []) as Post[];
      const loadedMyReplies = myReplyData || [];

      setPosts(loadedPosts);

      const createdIds = new Set(created.map((forum) => forum.id));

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
          setError("Impossible de charger les forums rejoints.");
          setLoading(false);
          return;
        }

        joined = (data || []) as Forum[];
      }

      const allForums = [...created, ...joined];

      let forumCardsCreated: ForumCard[] = [];
      let forumCardsJoined: ForumCard[] = [];

      if (allForums.length > 0) {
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
          setError("Impossible de charger les informations des forums.");
          setLoading(false);
          return;
        }

        const memberCounts: Record<string, number> = {};

        for (const member of members || []) {
          memberCounts[member.forum_id] =
            (memberCounts[member.forum_id] || 0) + 1;
        }

        const names = new Map(
          (profiles || []).map((profile) => [
            profile.id,
            profile.username || "Utilisateur",
          ])
        );

        const makeCards = (list: Forum[]): ForumCard[] =>
          list
            .map((forum) => ({
              forum,
              memberCount: memberCounts[forum.id] || 0,
              creatorUsername:
                names.get(forum.created_by) || "Utilisateur",
            }))
            .sort((a, b) => b.memberCount - a.memberCount);

        forumCardsCreated = makeCards(created);
        forumCardsJoined = makeCards(joined);
      }

      setCreatedForums(forumCardsCreated);
      setJoinedForums(forumCardsJoined);

      const postIds = loadedPosts.map((post) => post.id);

      const allPostIds = [
        ...new Set([
          ...postIds,
          ...loadedMyReplies.map((reply) => reply.post_id),
        ]),
      ];

      if (allPostIds.length === 0) {
        setLoading(false);
        return;
      }

      const [
        { data: likeData },
        { data: replyData },
        { data: allPostsData },
      ] = await Promise.all([
        postIds.length
          ? supabase
              .from("feed_post_likes")
              .select("post_id,user_id")
              .in("post_id", postIds)
          : Promise.resolve({ data: [] }),

        postIds.length
          ? supabase
              .from("feed_replies")
              .select("id,post_id,user_id,content,created_at")
              .in("post_id", postIds)
              .order("created_at", { ascending: true })
          : Promise.resolve({ data: [] }),

        supabase
          .from("feed_posts")
          .select("id,user_id,content,created_at")
          .in("id", allPostIds),
      ]);

      if (cancelled) return;

      const loadedLikes = (likeData || []) as Like[];
      const loadedReplies = replyData || [];
      const allPosts = (allPostsData || []) as Post[];

      setLikes(loadedLikes);

      const profileIds = [
        ...new Set([
          ...allPosts.map((post) => post.user_id),
          ...loadedReplies.map((reply) => reply.user_id),
        ]),
      ];

      const { data: profiles } = profileIds.length
        ? await supabase
            .from("profiles")
            .select("id,username")
            .in("id", profileIds)
        : { data: [] };

      if (cancelled) return;

      const names: Record<string, string> = {};

      for (const profile of profiles || []) {
        names[profile.id] = profile.username || "Utilisateur";
      }

      names[profileId] = profileUsername;

      setUsernames(names);

      setReplies(
        loadedReplies.map((reply) => ({
          ...reply,
          username: names[reply.user_id] || "Utilisateur",
        }))
      );

      const postsById = new Map(
        allPosts.map((post) => [post.id, post])
      );

      setMyReplies(
        loadedMyReplies
          .map((reply) => {
            const parentPost = postsById.get(reply.post_id);

            if (!parentPost) return null;

            return {
              ...reply,
              username: profileUsername,
              post: parentPost,
              postUsername: names[parentPost.user_id] || "Utilisateur",
            };
          })
          .filter((reply): reply is ReplyWithPost => reply !== null)
      );

      setLoading(false);
    }

    loadProfileContent();

    return () => {
      cancelled = true;
    };
  }, [profileId, profileUsername, supabase]);

  return (
    <section className="profileContent">
      {/* ONGlets PRINCIPAUX */}
      <div className="mainTabs">
        <button
          type="button"
          className={mainTab === "forums" ? "active" : ""}
          onClick={() => setMainTab("forums")}
        >
          FORUMS
        </button>

        <button
          type="button"
          className={mainTab === "publications" ? "active" : ""}
          onClick={() => setMainTab("publications")}
        >
          PUBLICATIONS
        </button>
      </div>

      {mainTab === "forums" ? (
        <section>
          {/* SOUS-ONGLETS FORUMS */}
          <div className="subTabs">
            <span className="subTabsLabel">PAR PARTICIPATION</span>

            <div className="subTabsButtons">
              <button
                type="button"
                className={forumTab === "createur" ? "active" : ""}
                onClick={() => setForumTab("createur")}
              >
                CRÉATEUR <span>{createdForums.length}</span>
              </button>

              <button
                type="button"
                className={forumTab === "membre" ? "active" : ""}
                onClick={() => setForumTab("membre")}
              >
                MEMBRE <span>{joinedForums.length}</span>
              </button>
            </div>
          </div>

          <div className="topline">
            <span>
              {forumTab === "createur"
                ? "LES FORUMS CRÉÉS"
                : "LES FORUMS REJOINTS"}
            </span>

            <span>
              {forums.length} FORUM{forums.length > 1 ? "S" : ""}
            </span>
          </div>

          {loading ? (
            <p className="muted">Chargement...</p>
          ) : forums.length === 0 ? (
            <div className="empty">
              {forumTab === "createur"
                ? "Ce membre n'a pas encore créé de forum."
                : "Ce membre n'a rejoint aucun forum."}
            </div>
          ) : (
            <div className="forumsList">
              {forums.map((item, index) => (
                <article className="forumCard" key={item.forum.id}>
                  <div className="forumRank">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  <div className="forumInfo">
                    <Link
                      href={`/discussions/forum/${item.forum.id}`}
                      className="forumName"
                    >
                      {item.forum.name}
                    </Link>

                    {item.forum.description?.trim() && (
                      <p className="forumDescription">
                        {item.forum.description}
                      </p>
                    )}

                    <p className="forumCreator">
                      Créé par{" "}
                      <Link href={`/profil/${item.forum.created_by}`}>
                        @{item.creatorUsername}
                      </Link>
                    </p>
                  </div>

                  <div className="forumMembers">
                    <strong>{item.memberCount}</strong>
                    <span>
                      {item.memberCount > 1 ? "membres" : "membre"}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section>
          {/* SOUS-ONGLETS PUBLICATIONS */}
          <div className="subTabs">
            <span className="subTabsLabel">ACTIVITÉ</span>

            <div className="subTabsButtons">
              <button
                type="button"
                className={publicationTab === "publications" ? "active" : ""}
                onClick={() => setPublicationTab("publications")}
              >
                PUBLICATIONS
              </button>

              <button
                type="button"
                className={publicationTab === "reponses" ? "active" : ""}
                onClick={() => setPublicationTab("reponses")}
              >
                RÉPONSES
              </button>
            </div>
          </div>

          {loading ? (
            <p className="muted">Chargement...</p>
          ) : publicationTab === "publications" ? (
            posts.length === 0 ? (
              <div className="empty">
                Ce membre n'a pas encore publié.
              </div>
            ) : (
              <div className="publicationList">
                {posts.map((post) => {
                  const postLikes = likes.filter(
                    (like) => like.post_id === post.id
                  );

                  const postReplies = replies.filter(
                    (reply) => reply.post_id === post.id
                  );

                  return (
                    <FeedPost
                      key={post.id}
                      post={post}
                      username={profileUsername}
                      currentUserId={currentUserId}
                      initialLikeCount={postLikes.length}
                      initiallyLiked={postLikes.some(
                        (like) => like.user_id === currentUserId
                      )}
                      initialReplies={postReplies}
                      usernames={usernames}
                    />
                  );
                })}
              </div>
            )
          ) : myReplies.length === 0 ? (
            <div className="empty">
              Ce membre n'a pas encore répondu.
            </div>
          ) : (
            <div className="replyList">
              {myReplies.map((reply) => (
                <article className="myReply" key={reply.id}>
                  <div className="replyMeta">
                    <span>RÉPONSE DE @{profileUsername}</span>

                    <time>
                      {new Date(reply.created_at).toLocaleDateString(
                        "fr-FR",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </time>
                  </div>

                  <p className="replyContent">{reply.content}</p>

                  <div className="originalPost">
                    <p className="originalLabel">
                      PUBLICATION D'ORIGINE
                    </p>

                    <p className="originalAuthor">
                      @{reply.postUsername}
                    </p>

                    <p className="originalContent">
                      {reply.post.content}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {error && <p className="error">{error}</p>}

      <style jsx>{`
        .profileContent {
          padding: 40px 6vw;
          min-height: 350px;
        }

        /* ONGlets PRINCIPAUX */

        .mainTabs {
          display: flex;
          gap: 12px;
          margin-bottom: 25px;
          padding-bottom: 15px;
          border-bottom: 1px solid #333;
        }

        .mainTabs button {
          position: relative;
          padding: 15px 22px;
          border: 1px solid #333;
          border-radius: 3px;
          background: #111;
          color: #888;
          font: 11px "DM Mono", monospace;
          letter-spacing: 1.2px;
          cursor: pointer;
          transition: background 0.2s, color 0.2s, border-color 0.2s;
        }

        .mainTabs button.active {
          border-color: #e43b36;
          background: #211211;
          color: white;
        }

        .mainTabs button.active::after {
          position: absolute;
          right: 0;
          bottom: -16px;
          left: 0;
          height: 2px;
          background: #e43b36;
          content: "";
        }

        .mainTabs button:hover {
          color: white;
          border-color: #777;
        }

        /* SOUS-ONGLETS */

        .subTabs {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding: 0 0 12px;
          margin-bottom: 8px;
          border-bottom: 1px solid #292929;
        }

        .subTabsLabel {
          color: #666;
          font: 9px "DM Mono", monospace;
          letter-spacing: 1.2px;
          white-space: nowrap;
        }

        .subTabsButtons {
          display: flex;
          align-items: center;
          gap: 25px;
        }

        .subTabs button {
          position: relative;
          padding: 8px 0;
          border: 0;
          border-bottom: 2px solid transparent;
          margin-bottom: -13px;
          background: transparent;
          color: #777;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .subTabs button.active {
          color: white;
          border-bottom-color: #e43b36;
        }

        .subTabs button:hover {
          color: white;
        }

        .subTabs button span {
          margin-left: 6px;
          color: #777;
        }

        .subTabs button.active span {
          color: #e43b36;
        }

        .topline {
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

        .forumsList,
        .publicationList,
        .replyList {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .forumCard {
          display: grid;
          grid-template-columns: 38px minmax(0, 1fr) 100px;
          align-items: center;
          gap: 22px;
          padding: 23px 16px;
          border: 1px solid rgba(65, 65, 65, 0.65);
          border-radius: 3px;
          background: rgba(8, 8, 8, 0.94);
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
          letter-spacing: -0.5px;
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

        .empty {
          padding: 45px 20px;
          border: 1px solid #292929;
          background: rgba(8, 8, 8, 0.94);
          color: #999;
          text-align: center;
          font-size: 13px;
          line-height: 1.7;
        }

        .muted {
          color: #999;
          font-size: 13px;
        }

        .error {
          margin-top: 20px;
          color: #ff7777;
          font-size: 13px;
        }

        .myReply {
          padding: 18px 20px;
          border: 1px solid #292929;
          background: rgba(15, 15, 15, 0.9);
        }

        .replyMeta {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          color: #e43b36;
          font: 10px "DM Mono", monospace;
        }

        .replyMeta time {
          color: #777;
        }

        .replyContent {
          margin: 12px 0 18px;
          color: #eee;
          font-size: 14px;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .originalPost {
          padding: 9px 12px;
          border-left: 2px solid #444;
          background: #191919;
        }

        .originalLabel {
          margin: 0 0 6px;
          color: #777;
          font: 9px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        .originalAuthor {
          margin: 0 0 5px;
          color: #aaa;
          font: 10px "DM Mono", monospace;
        }

        .originalContent {
          margin: 0;
          color: #bbb;
          font-size: 12px;
          line-height: 1.5;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        @media (max-width: 700px) {
          .profileContent {
            padding: 30px 20px;
          }

          .mainTabs {
            gap: 8px;
          }

          .mainTabs button {
            flex: 1;
            padding: 13px 10px;
            font-size: 10px;
          }

          .subTabs {
            align-items: flex-start;
            flex-direction: column;
            gap: 8px;
          }

          .subTabsButtons {
            gap: 22px;
          }

          .subTabs button {
            margin-bottom: -13px;
          }

          .forumCard {
            grid-template-columns: 25px minmax(0, 1fr) auto;
            gap: 12px;
            padding: 20px 12px;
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

          .myReply {
            padding: 15px 14px;
          }
        }
      `}</style>
    </section>
  );
}
