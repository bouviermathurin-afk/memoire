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

export default function CompteMesPublications() {
  const [supabase] = useState(() => createClient());

  const [userId, setUserId] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [likes, setLikes] = useState<Like[]>([]);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [usernames, setUsernames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

      const { data: postData, error: postError } = await supabase
        .from("feed_posts")
        .select("id, user_id, content, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (postError) {
        setError("Impossible de charger tes publications.");
        setLoading(false);
        return;
      }

      const loadedPosts = (postData || []) as Post[];

      setPosts(loadedPosts);

      if (loadedPosts.length === 0) {
        setLoading(false);
        return;
      }

      const postIds = loadedPosts.map((post) => post.id);

      const [
        { data: likeData },
        { data: replyData },
      ] = await Promise.all([
        supabase
          .from("feed_post_likes")
          .select("post_id, user_id")
          .in("post_id", postIds),

        supabase
          .from("feed_replies")
          .select("id, post_id, user_id, content, created_at")
          .in("post_id", postIds)
          .order("created_at", { ascending: true }),
      ]);

      if (cancelled) return;

      const loadedLikes = (likeData || []) as Like[];

      const loadedReplies = replyData || [];

      setLikes(loadedLikes);

      const replyUserIds = [
        ...new Set(loadedReplies.map((reply) => reply.user_id)),
      ];

      const { data: profiles } = replyUserIds.length
        ? await supabase
            .from("profiles")
            .select("id, username")
            .in("id", replyUserIds)
        : { data: [] };

      if (cancelled) return;

      const names: Record<string, string> = {};

      for (const profile of profiles || []) {
        names[profile.id] = profile.username || "Utilisateur";
      }

      names[user.id] = "Vous";

      setUsernames(names);

      setReplies(
        loadedReplies.map((reply) => ({
          ...reply,
          username: names[reply.user_id] || "Utilisateur",
        }))
      );

      setLoading(false);
    }

    loadPublications();

    return () => {
      cancelled = true;
    };
  }, [supabase]);

  if (loading) {
    return (
      <div className="publicationsState">
        CHARGEMENT DE TES PUBLICATIONS...
        <style jsx>{`
          .publicationsState {
            padding: 45px 20px;
            color: #888;
            text-align: center;
            font: 11px "DM Mono", monospace;
          }
        `}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div className="publicationsState error">
        {error}
        <style jsx>{`
          .publicationsState {
            padding: 45px 20px;
            text-align: center;
            font-size: 13px;
          }

          .error {
            color: #ff7770;
          }
        `}</style>
      </div>
    );
  }

  return (
    <section className="myPublications">
      <div className="sectionHeading">
        <div>
          <p className="eyebrow">ESPACE PERSONNEL</p>
          <h2>Mes publications<span>.</span></h2>
        </div>

        <p className="publicationCount">
          {posts.length} PUBLICATION{posts.length > 1 ? "S" : ""}
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="emptyPublications">
          <h3>Tu n'as pas encore publié.</h3>
          <p>
            Tes publications dans le FIL apparaîtront ici.
          </p>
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
      )}

      <style jsx>{`
        .myPublications {
          width: 100%;
        }

        .sectionHeading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
          margin-bottom: 25px;
          padding-bottom: 18px;
          border-bottom: 1px solid #292929;
        }

        .eyebrow {
          margin: 0 0 10px;
          color: #999;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        h2 {
          margin: 0;
          color: white;
          font-size: clamp(26px, 4vw, 36px);
          letter-spacing: -1.5px;
        }

        h2 span {
          color: #e43b36;
        }

        .publicationCount {
          margin: 0;
          color: #888;
          font: 10px "DM Mono", monospace;
          white-space: nowrap;
        }

        .publicationList {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .emptyPublications {
          padding: 55px 20px;
          border: 1px solid #292929;
          background: rgba(15, 15, 15, .9);
          text-align: center;
        }

        .emptyPublications h3 {
          margin: 0 0 12px;
          color: white;
          font-size: 20px;
        }

        .emptyPublications p {
          margin: 0 0 22px;
          color: #999;
          font-size: 13px;
          line-height: 1.7;
        }

        .emptyPublications a {
          color: #e43b36;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          text-decoration: none;
        }

        .emptyPublications a:hover {
          color: white;
        }

        @media (max-width: 550px) {
          .sectionHeading {
            align-items: flex-start;
            flex-direction: column;
            gap: 12px;
          }
        }
      `}</style>
    </section>
  );
}
