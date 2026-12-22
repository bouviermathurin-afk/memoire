"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import FeedPost from "@/app/fil/FeedPost";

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

export default function CompteMesPublications() {
  const [supabase] = useState(() => createClient());

  const [sousOnglet, setSousOnglet] = useState<
    "publications" | "reponses"
  >("publications");

  const [userId, setUserId] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [likes, setLikes] = useState<Like[]>([]);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [myReplies, setMyReplies] = useState<ReplyWithPost[]>([]);
  const [usernames, setUsernames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingReplyId, setDeletingReplyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadPublications() {
      setLoading(true);
      setError("");

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (cancelled) return;

      if (!user) {
        setError("Connecte-toi pour consulter tes publications.");
        setLoading(false);
        return;
      }

      setUserId(user.id);

      const [
        { data: postData, error: postError },
        { data: myReplyData, error: replyError },
      ] = await Promise.all([
        supabase
          .from("feed_posts")
          .select("id, user_id, content, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),

        supabase
          .from("feed_replies")
          .select("id, post_id, user_id, content, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      if (cancelled) return;

      if (postError || replyError) {
        setError("Impossible de charger tes publications.");
        setLoading(false);
        return;
      }

      const loadedPosts = (postData || []) as Post[];
      setPosts(loadedPosts);

      const loadedMyReplies = myReplyData || [];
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
              .select("post_id, user_id")
              .in("post_id", postIds)
          : Promise.resolve({ data: [] }),

        postIds.length
          ? supabase
              .from("feed_replies")
              .select("id, post_id, user_id, content, created_at")
              .in("post_id", postIds)
              .order("created_at", { ascending: true })
          : Promise.resolve({ data: [] }),

        supabase
          .from("feed_posts")
          .select("id, user_id, content, created_at")
          .in("id", allPostIds),
      ]);

      if (cancelled) return;

      const loadedLikes = (likeData || []) as Like[];
      const loadedReplies = replyData || [];
      const allPosts = (allPostsData || []) as Post[];

      setLikes(loadedLikes);

      setReplies(
        loadedReplies.map((reply) => ({
          ...reply,
          username:
            reply.user_id === user.id ? "Vous" : "Utilisateur",
        }))
      );

      const profileIds = [
        ...new Set([
          ...allPosts.map((post) => post.user_id),
          ...loadedReplies.map((reply) => reply.user_id),
        ]),
      ];

      const { data: profiles } = profileIds.length
        ? await supabase
            .from("profiles")
            .select("id, username")
            .in("id", profileIds)
        : { data: [] };

      if (cancelled) return;

      const names: Record<string, string> = {};

      for (const profile of profiles || []) {
        names[profile.id] = profile.username || "Utilisateur";
      }

      names[user.id] = "Vous";

      setUsernames(names);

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
              username: "Vous",
              post: parentPost,
              postUsername: names[parentPost.user_id] || "Utilisateur",
            };
          })
          .filter((reply): reply is ReplyWithPost => reply !== null)
      );

      setLoading(false);
    }

    loadPublications();

    return () => {
      cancelled = true;
    };
  }, [supabase]);

  async function deleteReply(replyId: string) {
    if (!userId || deletingReplyId) return;

    const confirmed = window.confirm(
      "Veux-tu vraiment supprimer cette réponse ? Cette action est définitive."
    );

    if (!confirmed) return;

    setDeletingReplyId(replyId);
    setError("");

    const { error: deleteError } = await supabase
      .from("feed_replies")
      .delete()
      .eq("id", replyId)
      .eq("user_id", userId);

    if (deleteError) {
      setError("Impossible de supprimer cette réponse.");
      setDeletingReplyId(null);
      return;
    }

    setMyReplies((current) =>
      current.filter((reply) => reply.id !== replyId)
    );

    setReplies((current) =>
      current.filter((reply) => reply.id !== replyId)
    );

    setDeletingReplyId(null);
  }

  return (
    <section className="myPublications">
      <div className="subTabs">
        <button
          type="button"
          className={sousOnglet === "publications" ? "selected" : ""}
          onClick={() => setSousOnglet("publications")}
        >
          MES PUBLICATIONS
        </button>

        <button
          type="button"
          className={sousOnglet === "reponses" ? "selected" : ""}
          onClick={() => setSousOnglet("reponses")}
        >
          MES RÉPONSES
        </button>
      </div>

      {loading ? (
        <p className="stateMessage">CHARGEMENT...</p>
      ) : error && myReplies.length === 0 && posts.length === 0 ? (
        <p className="errorMessage">{error}</p>
      ) : sousOnglet === "publications" ? (
        posts.length === 0 ? (
          <div className="emptyState">
            <h3>Tu n'as pas encore publié.</h3>
            <p>Tes publications dans le FIL apparaîtront ici.</p>
            <a href="/fil/nouveau">ÉCRIRE UNE PUBLICATION →</a>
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
                  username="Vous"
                  currentUserId={userId}
                  initialLikeCount={postLikes.length}
                  initiallyLiked={postLikes.some(
                    (like) => like.user_id === userId
                  )}
                  initialReplies={postReplies}
                  usernames={usernames}
                />
              );
            })}
          </div>
        )
      ) : myReplies.length === 0 ? (
        <div className="emptyState">
          <h3>Tu n'as pas encore répondu.</h3>
          <p>Tes réponses aux publications apparaîtront ici.</p>
          <a href="/fil">DÉCOUVRIR LE FIL →</a>
        </div>
      ) : (
        <>
          {error && <p className="errorMessage">{error}</p>}

          <div className="replyList">
            {myReplies.map((reply) => (
              <article className="myReply" key={reply.id}>
                <div className="replyMeta">
                  <span>TA RÉPONSE</span>

                  <div className="replyActions">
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

                    <button
                      type="button"
                      className="deleteReply"
                      disabled={deletingReplyId !== null}
                      onClick={() => deleteReply(reply.id)}
                    >
                      {deletingReplyId === reply.id
                        ? "SUPPRESSION..."
                        : "SUPPRIMER"}
                    </button>
                  </div>
                </div>

                <p className="replyContent">{reply.content}</p>

                <div className="originalPost">
                  <p className="originalLabel">PUBLICATION D'ORIGINE</p>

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
        </>
      )}

      <style jsx>{`
        .myPublications {
          width: 100%;
        }

        .subTabs {
          display: flex;
          gap: 28px;
          margin-bottom: 25px;
          border-bottom: 1px solid #333;
        }

        .subTabs button {
          position: relative;
          padding: 14px 0;
          border: 0;
          background: transparent;
          color: #888;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .subTabs button:hover,
        .subTabs button.selected {
          color: white;
        }

        .subTabs button.selected::after {
          content: "";
          position: absolute;
          left: 0;
          right: 0;
          bottom: -1px;
          height: 2px;
          background: #e43b36;
        }

        .publicationList,
        .replyList {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .stateMessage,
        .errorMessage {
          padding: 40px 15px;
          color: #888;
          text-align: center;
          font: 11px "DM Mono", monospace;
        }

        .errorMessage {
          color: #ff7770;
        }

        .emptyState {
          padding: 50px 20px;
          border: 1px solid #292929;
          background: rgba(15, 15, 15, .9);
          text-align: center;
        }

        .emptyState h3 {
          margin: 0 0 12px;
          color: white;
          font-size: 19px;
        }

        .emptyState p {
          margin: 0 0 22px;
          color: #999;
          font-size: 13px;
          line-height: 1.7;
        }

        .emptyState a {
          color: #e43b36;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          text-decoration: none;
        }

        .emptyState a:hover {
          color: white;
        }

        /* Réponse : proportions proches d'une publication du FIL */

        .myReply {
          padding: 18px 20px;
          border: 1px solid #292929;
          background: rgba(15, 15, 15, .9);
        }

        .replyMeta {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          color: #e43b36;
          font: 10px "DM Mono", monospace;
          letter-spacing: .5px;
        }

        .replyActions {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 5px;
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

        /* Publication d'origine : inchangée */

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

        .deleteReply {
          padding: 0;
          border: 0;
          background: transparent;
          color: #e43b36;
          font: 9px "DM Mono", monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .deleteReply:hover:not(:disabled) {
          color: white;
        }

        .deleteReply:disabled {
          opacity: .5;
          cursor: wait;
        }

        @media (max-width: 550px) {
          .subTabs {
            gap: 20px;
          }

          .subTabs button {
            font-size: 9px;
          }

          .myReply {
            padding: 15px 14px;
          }

          .replyContent {
            margin: 10px 0 15px;
            font-size: 14px;
          }
        }
      `}</style>
    </section>
  );
}
