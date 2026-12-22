"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import FeedPost from "@/app/fil/FeedPost";
import { getUsernameColor } from "@/lib/usernameColor";

type Forum = {
  id: string;
  name: string;
  description: string | null;
  created_by: string;
  created_at: string;
};

type Profile = {
  id: string;
  username: string;
};

type ForumCard = Forum & {
  creatorUsername: string;
  memberCount: number;
};

type FeedReply = {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
};

type OriginalPost = {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
};

type Tab = "forums" | "publications";
type ForumTab = "createur" | "membre";
type PublicationTab = "publications" | "reponses";

type Props = {
  profileId: string;
  profileUsername: string;
  currentUserId: string | null;
};

export default function ProfilPublicContent({
  profileId,
  profileUsername,
  currentUserId,
}: Props) {
  const [supabase] = useState(() => createClient());

  const [activeTab, setActiveTab] = useState<Tab>("forums");
  const [forumTab, setForumTab] = useState<ForumTab>("createur");
  const [publicationTab, setPublicationTab] =
    useState<PublicationTab>("publications");

  const [createdForums, setCreatedForums] = useState<ForumCard[]>([]);
  const [joinedForums, setJoinedForums] = useState<ForumCard[]>([]);

  const [posts, setPosts] = useState<any[]>([]);
  const [myReplies, setMyReplies] = useState<FeedReply[]>([]);
  const [originalPosts, setOriginalPosts] = useState<
    Record<string, OriginalPost>
  >({});
  const [usernames, setUsernames] = useState<Record<string, string>>({});
  const [likes, setLikes] = useState<any[]>([]);
  const [allReplies, setAllReplies] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadProfileContent() {
      setLoading(true);

      const [
        createdForumsResult,
        membershipsResult,
        postsResult,
        repliesResult,
      ] = await Promise.all([
        supabase
          .from("forums")
          .select("id, name, description, created_by, created_at")
          .eq("created_by", profileId)
          .order("created_at", { ascending: false }),

        supabase
          .from("forum_members")
          .select("forum_id")
          .eq("user_id", profileId),

        supabase
          .from("feed_posts")
          .select("id, user_id, content, created_at")
          .eq("user_id", profileId)
          .order("created_at", { ascending: false }),

        supabase
          .from("feed_replies")
          .select("id, post_id, user_id, content, created_at")
          .eq("user_id", profileId)
          .order("created_at", { ascending: false }),
      ]);

      if (cancelled) return;

      const created = createdForumsResult.data ?? [];

      const membershipIds = (membershipsResult.data ?? [])
        .map((item) => item.forum_id)
        .filter((id) => !created.some((forum) => forum.id === id));

      let joined: Forum[] = [];

      if (membershipIds.length > 0) {
        const { data } = await supabase
          .from("forums")
          .select("id, name, description, created_by, created_at")
          .in("id", membershipIds)
          .order("created_at", { ascending: false });

        joined = data ?? [];
      }

      if (cancelled) return;

      const allForums = [...created, ...joined];

      const forumIds = allForums.map((forum) => forum.id);

      const creatorIds = [
        ...new Set(allForums.map((forum) => forum.created_by)),
      ];

      const [membersResult, creatorProfilesResult] = await Promise.all([
        forumIds.length
          ? supabase
              .from("forum_members")
              .select("forum_id")
              .in("forum_id", forumIds)
          : Promise.resolve({ data: [] as any[] }),

        creatorIds.length
          ? supabase
              .from("profiles")
              .select("id, username")
              .in("id", creatorIds)
          : Promise.resolve({ data: [] as any[] }),
      ]);

      if (cancelled) return;

      const memberCounts: Record<string, number> = {};

      (membersResult.data ?? []).forEach((member: any) => {
        memberCounts[member.forum_id] =
          (memberCounts[member.forum_id] ?? 0) + 1;
      });

      const creatorNames: Record<string, string> = {};

      (creatorProfilesResult.data ?? []).forEach((profile: Profile) => {
        creatorNames[profile.id] = profile.username;
      });

      const formatForums = (forums: Forum[]): ForumCard[] =>
        forums.map((forum) => ({
          ...forum,
          creatorUsername: creatorNames[forum.created_by] ?? "membre",
          memberCount: memberCounts[forum.id] ?? 0,
        }));

      setCreatedForums(formatForums(created));
      setJoinedForums(formatForums(joined));

      const ownPosts = postsResult.data ?? [];
      const ownReplies = repliesResult.data ?? [];

      setPosts(ownPosts);
      setMyReplies(ownReplies);

      const postIds = ownPosts.map((post) => post.id);

      const repliedPostIds = [
        ...new Set(ownReplies.map((reply) => reply.post_id)),
      ];

      if (postIds.length === 0 && repliedPostIds.length === 0) {
        setLoading(false);
        return;
      }

      const [likesResult, repliesOnPostsResult, originalPostsResult] =
        await Promise.all([
          postIds.length
            ? supabase
                .from("feed_post_likes")
                .select("post_id, user_id")
                .in("post_id", postIds)
            : Promise.resolve({ data: [] as any[] }),

          postIds.length
            ? supabase
                .from("feed_replies")
                .select("id, post_id, user_id, content, created_at")
                .in("post_id", postIds)
                .order("created_at", { ascending: true })
            : Promise.resolve({ data: [] as any[] }),

          repliedPostIds.length
            ? supabase
                .from("feed_posts")
                .select("id, user_id, content, created_at")
                .in("id", repliedPostIds)
            : Promise.resolve({ data: [] as any[] }),
        ]);

      if (cancelled) return;

      const loadedLikes = likesResult.data ?? [];
      const loadedReplies = repliesOnPostsResult.data ?? [];
      const loadedOriginalPosts = originalPostsResult.data ?? [];

      setLikes(loadedLikes);
      setAllReplies(loadedReplies);

      const originalMap: Record<string, OriginalPost> = {};

      loadedOriginalPosts.forEach((post: OriginalPost) => {
        originalMap[post.id] = post;
      });

      setOriginalPosts(originalMap);

      const profileIds = [
        ...new Set([
          ...loadedReplies.map((reply: any) => reply.user_id),
          ...loadedOriginalPosts.map((post: OriginalPost) => post.user_id),
        ]),
      ];

      if (profileIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, username")
          .in("id", profileIds);

        if (cancelled) return;

        const names: Record<string, string> = {};

        (profiles ?? []).forEach((profile: Profile) => {
          names[profile.id] = profile.username;
        });

        setUsernames(names);
      }

      setLoading(false);
    }

    loadProfileContent();

    return () => {
      cancelled = true;
    };
  }, [profileId, supabase]);

  const countLikes = (postId: string) =>
    likes.filter((like) => like.post_id === postId).length;

  const isLiked = (postId: string) =>
    currentUserId
      ? likes.some(
          (like) =>
            like.post_id === postId && like.user_id === currentUserId
        )
      : false;

  const repliesForPost = (postId: string) =>
    allReplies
      .filter((reply) => reply.post_id === postId)
      .map((reply) => ({
        ...reply,
        username: usernames[reply.user_id] ?? "membre",
      }));

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function renderUsername(userId: string, username: string) {
    const isOwn = userId === currentUserId;

    return (
      <Link
        href={`/profil/${userId}`}
        className="coloredUsername"
        style={{
          color: isOwn
            ? "#4b9fe8"
            : getUsernameColor(currentUserId ?? "", userId),
          textDecoration: "none",
          textDecorationLine: "none",
          borderBottom: "none",
          boxShadow: "none",
        }}
      >
        {isOwn ? "VOUS" : `@${username}`}
      </Link>
    );
  }

  if (loading) {
    return (
      <section className="profileContent">
        <p className="loading">Chargement du profil...</p>

        <style jsx>{`
          .profileContent {
            padding: 45px 6vw;
            min-height: 250px;
            background: #080808;
          }

          .loading {
            color: #777;
            font: 11px "DM Mono", monospace;
            text-align: center;
          }
        `}</style>
      </section>
    );
  }

  return (
    <section className="profileContent">
      <nav className="mainTabs">
        <button
          type="button"
          className={activeTab === "forums" ? "active" : ""}
          onClick={() => setActiveTab("forums")}
        >
          FORUMS
        </button>

        <button
          type="button"
          className={activeTab === "publications" ? "active" : ""}
          onClick={() => setActiveTab("publications")}
        >
          PUBLICATIONS
        </button>
      </nav>

      {activeTab === "forums" && (
        <>
          <div className="subTabs">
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

          <div className="forumList">
            {(forumTab === "createur" ? createdForums : joinedForums)
              .length === 0 ? (
              <p className="empty">
                {forumTab === "createur"
                  ? "Aucun forum créé."
                  : "Aucun forum rejoint."}
              </p>
            ) : (
              (forumTab === "createur" ? createdForums : joinedForums).map(
                (forum) => (
                  <article className="forumCard" key={forum.id}>
                    <div className="forumInfo">
                      <Link
                        href={`/discussions/forum/${forum.id}`}
                        className="forumName"
                        style={{
                          color: "#e43b36",
                          textDecoration: "none",
                          textDecorationLine: "none",
                          borderBottom: "none",
                          boxShadow: "none",
                        }}
                      >
                        {forum.name}
                      </Link>

                      {forum.description && (
                        <p className="forumDescription">
                          {forum.description}
                        </p>
                      )}

                      <p className="forumCreator">
                        CRÉÉ PAR{" "}
                        {renderUsername(
                          forum.created_by,
                          forum.creatorUsername
                        )}
                      </p>
                    </div>

                    <div className="forumMembers">
                      <strong>{forum.memberCount}</strong>
                      <span>MEMBRES</span>
                    </div>
                  </article>
                )
              )
            )}
          </div>
        </>
      )}

      {activeTab === "publications" && (
        <>
          <div className="subTabs">
            <div className="subTabsButtons">
              <button
                type="button"
                className={
                  publicationTab === "publications" ? "active" : ""
                }
                onClick={() => setPublicationTab("publications")}
              >
                PUBLICATIONS <span>{posts.length}</span>
              </button>

              <button
                type="button"
                className={publicationTab === "reponses" ? "active" : ""}
                onClick={() => setPublicationTab("reponses")}
              >
                RÉPONSES <span>{myReplies.length}</span>
              </button>
            </div>
          </div>

          {publicationTab === "publications" && (
            <div className="postsList">
              {posts.length === 0 ? (
                <p className="empty">Aucune publication.</p>
              ) : (
                posts.map((post) => (
                  <FeedPost
                    key={post.id}
                    post={post}
                    username={profileUsername}
                    currentUserId={currentUserId}
                    initialLikeCount={countLikes(post.id)}
                    initiallyLiked={isLiked(post.id)}
                    initialReplies={repliesForPost(post.id)}
                    usernames={usernames}
                  />
                ))
              )}
            </div>
          )}

          {publicationTab === "reponses" && (
            <div className="repliesList">
              {myReplies.length === 0 ? (
                <p className="empty">Aucune réponse.</p>
              ) : (
                myReplies.map((reply) => {
                  const original = originalPosts[reply.post_id];

                  return (
                    <article className="myReply" key={reply.id}>
                      <div className="replyMeta">
                        <span>RÉPONSE</span>
                        <time>{formatDate(reply.created_at)}</time>
                      </div>

                      <p className="replyContent">{reply.content}</p>

                      {original && (
                        <div className="originalPost">
                          <p className="originalLabel">
                            PUBLICATION D'ORIGINE
                          </p>

                          <p className="originalAuthor">
                            {renderUsername(
                              original.user_id,
                              usernames[original.user_id] ?? "membre"
                            )}
                          </p>

                          <p className="originalContent">
                            {original.content}
                          </p>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          )}
        </>
      )}

      <style jsx>{`
        .profileContent {
          padding: 40px 6vw 65px;
          min-height: 300px;
          background: #080808;
          color: white;
        }

        .mainTabs {
          display: flex;
          align-items: center;
          gap: 38px;
          padding: 0;
          margin: 0;
          border-bottom: 1px solid #333;
        }

        .mainTabs button {
          position: relative;
          padding: 15px 0;
          border: 0;
          border-bottom: 2px solid transparent;
          margin-bottom: -1px;
          background: transparent;
          color: #777;
          font: 12px "DM Mono", monospace;
          letter-spacing: 1.4px;
          cursor: pointer;
          transition: color 0.2s;
        }

        .mainTabs button.active {
          border-bottom-color: #e43b36;
          color: #fff;
        }

        .mainTabs button:hover {
          color: white;
        }

        .subTabs {
          display: flex;
          justify-content: flex-start;
          padding: 9px 14px;
          margin: 15px 0 24px;
          border-left: 2px solid #e43b36;
          background: rgba(255, 255, 255, 0.035);
        }

        .subTabsButtons {
          display: flex;
          align-items: center;
          gap: 28px;
        }

        .subTabs button {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 4px 0;
          border: 0;
          background: transparent;
          color: #777;
          font: 9px "DM Mono", monospace;
          letter-spacing: 1px;
          cursor: pointer;
          transition: color 0.2s;
        }

        .subTabs button.active {
          color: #fff;
        }

        .subTabs button:hover {
          color: #fff;
        }

        .subTabs button span {
          display: inline;
          padding: 0;
          border: 0;
          border-radius: 0;
          background: transparent;
          color: #888;
          font: 10px "DM Mono", monospace;
        }

        .subTabs button.active span {
          color: #e43b36;
        }

        .forumList,
        .postsList,
        .repliesList {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .forumCard {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          align-items: center;
          gap: 20px;
          padding: 22px 18px;
          border: 1px solid #292929;
          background: rgba(15, 15, 15, 0.9);
          transition: border-color 0.2s;
        }

        .forumCard:hover {
          border-color: #555;
        }

        .forumInfo {
          min-width: 0;
        }

        .forumName,
        .forumName:link,
        .forumName:visited,
        .forumName:hover,
        .forumName:focus,
        .forumName:active {
          display: inline-block;
          color: #e43b36 !important;
          font-size: 19px;
          font-weight: 600;
          text-decoration: none !important;
          text-decoration-line: none !important;
          border: 0 !important;
          border-bottom: 0 !important;
          outline: none !important;
          box-shadow: none !important;
        }

        .forumName:hover {
          color: #ff625d !important;
        }

        .coloredUsername,
        .coloredUsername:link,
        .coloredUsername:visited,
        .coloredUsername:hover,
        .coloredUsername:focus,
        .coloredUsername:focus-visible,
        .coloredUsername:active {
          font-family: "DM Mono", monospace !important;
          font-size: inherit !important;
          font-weight: 700 !important;
          letter-spacing: inherit !important;
          text-decoration: none !important;
          text-decoration-line: none !important;
          border: 0 !important;
          border-bottom: 0 !important;
          outline: none !important;
          box-shadow: none !important;
        }

        .coloredUsername {
          transition: opacity 0.2s;
        }

        .coloredUsername:hover {
          opacity: 0.75;
        }

        .ownUsername {
          color: #4b9fe8;
        }

        .forumDescription {
          margin: 8px 0;
          color: #999;
          font-size: 13px;
          line-height: 1.5;
        }

        .forumCreator {
          margin: 9px 0 0;
          color: #666;
          font: 9px "DM Mono", monospace;
          letter-spacing: 0.7px;
        }

        .forumMembers {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
          min-width: 65px;
        }

        .forumMembers strong {
          color: white;
          font-size: 23px;
          font-weight: 500;
        }

        .forumMembers span {
          color: #777;
          font: 9px "DM Mono", monospace;
          letter-spacing: 0.5px;
        }

        .myReply {
          padding: 16px 18px;
          border: 1px solid #292929;
          background: rgba(15, 15, 15, 0.9);
        }

        .replyMeta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          color: #e43b36;
          font: 10px "DM Mono", monospace;
          letter-spacing: 0.7px;
        }

        .replyMeta time {
          color: #777;
          font-size: 10px;
          letter-spacing: 0;
        }

        .replyContent {
          margin: 10px 0 14px;
          color: #eee;
          font-size: 14px;
          line-height: 1.5;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .originalPost {
          padding: 9px 12px;
          border-left: 2px solid #444;
          background: rgba(255, 255, 255, 0.025);
        }

        .originalLabel {
          margin: 0 0 6px;
          color: #777;
          font: 9px "DM Mono", monospace;
          letter-spacing: 0.7px;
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

        .empty {
          padding: 35px 20px;
          border: 1px dashed #333;
          color: #777;
          font: 11px "DM Mono", monospace;
          text-align: center;
        }

        @media (max-width: 700px) {
          .profileContent {
            padding: 30px 20px;
          }

          .mainTabs {
            gap: 25px;
          }

          .mainTabs button {
            font-size: 10px;
          }

          .subTabs {
            padding: 9px 12px;
          }

          .subTabsButtons {
            gap: 22px;
          }

          .forumCard {
            grid-template-columns: minmax(0, 1fr) auto;
            gap: 12px;
            padding: 20px 12px;
          }

          .forumName,
          .forumName:link,
          .forumName:visited,
          .forumName:hover,
          .forumName:focus,
          .forumName:active {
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

        /* Neutralisation des styles globaux appliqués aux liens */
        :global(a.coloredUsername),
        :global(a.coloredUsername:link),
        :global(a.coloredUsername:visited),
        :global(a.coloredUsername:hover),
        :global(a.coloredUsername:focus),
        :global(a.coloredUsername:focus-visible),
        :global(a.coloredUsername:active),
        :global(a.forumName),
        :global(a.forumName:link),
        :global(a.forumName:visited),
        :global(a.forumName:hover),
        :global(a.forumName:focus),
        :global(a.forumName:focus-visible),
        :global(a.forumName:active) {
          text-decoration: none !important;
          text-decoration-line: none !important;
          border: 0 !important;
          border-bottom: 0 !important;
          box-shadow: none !important;
          outline: none !important;
        }
      `}</style>
    </section>
  );
}
