
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getUsernameColor } from "@/lib/usernameColor";

type Reply = {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  username: string;
};

type Post = {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
};

type Props = {
  post: Post;
  username: string;
  currentUserId: string | null;
  initialLikeCount: number;
  initiallyLiked: boolean;
  initialReplies: Reply[];
  usernames: Record<string, string>;
};

type DeleteTarget =
  | { type: "post" }
  | { type: "reply"; replyId: string }
  | null;

function formatPublicationDate(date: string, includeYear = true) {
  const value = new Date(date);

  const formattedDate = value.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    ...(includeYear ? { year: "numeric" } : {}),
  });

  const formattedTime = value.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return `${formattedDate} · ${formattedTime}`;
}

function TextWithHashtags({ content }: { content: string }) {
  const parts = content.split(/(#[\p{L}\p{N}_]+)/gu);

  return (
    <>
      {parts.map((part, index) => {
        if (/^#[\p{L}\p{N}_]+$/u.test(part)) {
          const hashtag = part.slice(1);

          return (
            <Link
              key={`${index}-${hashtag}`}
              href={`/fil?hashtag=${encodeURIComponent(hashtag)}`}
              className="hashtagLink"
            >
              {part}
            </Link>
          );
        }

        return <span key={index}>{part}</span>;
      })}

      <style jsx>{`
        .hashtagLink {
          color: #e43b36;
          font-weight: 700;
          text-decoration: none;
        }

        .hashtagLink:hover {
          text-decoration: underline;
        }
      `}</style>
    </>
  );
}

export default function FeedPost({
  post,
  username,
  currentUserId,
  initialLikeCount,
  initiallyLiked,
  initialReplies,
  usernames,
}: Props) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [liked, setLiked] = useState(initiallyLiked);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [replies, setReplies] = useState(initialReplies);
  const [replyContent, setReplyContent] = useState("");
  const [showReplies, setShowReplies] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletingReplyId, setDeletingReplyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [error, setError] = useState("");

  const isOwnPost = currentUserId === post.user_id;

  async function toggleLike() {
    if (!currentUserId) {
      router.push("/connexion");
      return;
    }

    if (loading) return;

    setLoading(true);
    setError("");

    if (liked) {
      const { error } = await supabase
        .from("feed_post_likes")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", currentUserId);

      if (error) {
        setError("Impossible de retirer le like.");
      } else {
        setLiked(false);
        setLikeCount((count) => Math.max(0, count - 1));
      }
    } else {
      const { error } = await supabase
        .from("feed_post_likes")
        .insert({
          post_id: post.id,
          user_id: currentUserId,
        });

      if (error) {
        setError("Impossible d'ajouter le like.");
      } else {
        setLiked(true);
        setLikeCount((count) => count + 1);
      }
    }

    setLoading(false);
  }

  async function sendReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!currentUserId) {
      router.push("/connexion");
      return;
    }

    const cleanContent = replyContent.trim();

    if (!cleanContent || cleanContent.length > 5000 || loading) return;

    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("feed_replies")
      .insert({
        post_id: post.id,
        user_id: currentUserId,
        content: cleanContent,
      })
      .select("id, post_id, user_id, content, created_at")
      .single();

    if (error || !data) {
      setError("Impossible d'envoyer la réponse.");
      setLoading(false);
      return;
    }

    setReplies((current) => [
      ...current,
      {
        ...data,
        username: usernames[currentUserId] || "Utilisateur",
      },
    ]);

    setReplyContent("");
    setShowReplies(true);
    setLoading(false);
  }

  async function deleteReply(replyId: string) {
    if (!currentUserId || deletingReplyId) return;

    setDeletingReplyId(replyId);
    setError("");

    const { error } = await supabase
      .from("feed_replies")
      .delete()
      .eq("id", replyId)
      .eq("user_id", currentUserId);

    if (error) {
      setError("Impossible de supprimer cette réponse.");
      setDeletingReplyId(null);
      setDeleteTarget(null);
      return;
    }

    setReplies((current) =>
      current.filter((reply) => reply.id !== replyId)
    );

    setDeletingReplyId(null);
    setDeleteTarget(null);
  }

  async function deletePost() {
    if (!currentUserId || deleting) return;

    setDeleting(true);
    setError("");

    const { error } = await supabase
      .from("feed_posts")
      .delete()
      .eq("id", post.id)
      .eq("user_id", currentUserId);

    if (error) {
      setError("Impossible de supprimer cette publication.");
      setDeleting(false);
      setDeleteTarget(null);
      return;
    }

    router.refresh();
  }

  async function confirmDeletion() {
    if (!deleteTarget) return;

    if (deleteTarget.type === "post") {
      await deletePost();
    } else {
      await deleteReply(deleteTarget.replyId);
    }
  }

  const isDeleting = deleting || deletingReplyId !== null;

  return (
    <article className="feedPost">
      <div className="postHeader">
        {isOwnPost ? (
          <span className="postAuthor ownAuthor">VOUS</span>
        ) : (
          <span
            className="postAuthor usernameLink"
            style={{
              color: getUsernameColor(currentUserId ?? "", post.user_id),
            }}
          >
            @{username}
          </span>
        )}

        <time dateTime={post.created_at}>
          {formatPublicationDate(post.created_at)}
        </time>
      </div>

      <p className="postContent">
        <TextWithHashtags content={post.content} />
      </p>

      <div className="postActions">
        <button
          type="button"
          className={liked ? "likeButton liked" : "likeButton"}
          onClick={toggleLike}
          disabled={loading}
          aria-pressed={liked}
        >
          {liked ? "♥" : "♡"} {likeCount}
        </button>

        <button
          type="button"
          className="replyToggle"
          onClick={() => setShowReplies((value) => !value)}
        >
          ↩ {replies.length} réponse{replies.length > 1 ? "s" : ""}
        </button>

        {isOwnPost && (
          <button
            type="button"
            className="deletePost"
            onClick={() => setDeleteTarget({ type: "post" })}
            disabled={deleting}
          >
            {deleting ? "SUPPRESSION..." : "SUPPRIMER"}
          </button>
        )}
      </div>

      {showReplies && (
        <div className="repliesArea">
          {replies.map((reply) => {
            const isOwnReply = currentUserId === reply.user_id;
            const isDeletingThisReply = deletingReplyId === reply.id;

            return (
              <div className="replyItem" key={reply.id}>
                <div className="replyHeader">
                  {isOwnReply ? (
                    <span className="replyAuthor ownAuthor">VOUS</span>
                  ) : (
                    <span
                      className="replyAuthor usernameLink"
                      style={{
                        color: getUsernameColor(
                          currentUserId ?? "",
                          reply.user_id
                        ),
                      }}
                    >
                      @{reply.username}
                    </span>
                  )}

                  <time dateTime={reply.created_at}>
                    {formatPublicationDate(reply.created_at, false)}
                  </time>
                </div>

                <p>
                  <TextWithHashtags content={reply.content} />
                </p>

                {isOwnReply && (
                  <button
                    type="button"
                    className="deleteReply"
                    onClick={() =>
                      setDeleteTarget({
                        type: "reply",
                        replyId: reply.id,
                      })
                    }
                    disabled={!!deletingReplyId}
                  >
                    {isDeletingThisReply ? "SUPPRESSION..." : "SUPPRIMER"}
                  </button>
                )}
              </div>
            );
          })}

          {currentUserId ? (
            <form className="replyForm" onSubmit={sendReply}>
              <textarea
                value={replyContent}
                onChange={(event) => setReplyContent(event.target.value)}
                placeholder="Écrire une réponse..."
                rows={2}
                maxLength={5000}
                required
              />

              <button
                type="submit"
                disabled={loading || !replyContent.trim()}
              >
                {loading ? "ENVOI..." : "RÉPONDRE →"}
              </button>
            </form>
          ) : (
            <Link href="/connexion" className="loginReply">
              Connecte-toi pour répondre.
            </Link>
          )}
        </div>
      )}

      {error && <p className="postError">{error}</p>}

      {deleteTarget && (
        <div
          className="confirmationOverlay"
          onClick={() => {
            if (!isDeleting) setDeleteTarget(null);
          }}
        >
          <div
            className="confirmationModal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="confirmationClose"
              onClick={() => setDeleteTarget(null)}
              disabled={isDeleting}
            >
              ×
            </button>

            <h2>
              {deleteTarget.type === "post"
                ? "Supprimer cette publication ?"
                : "Supprimer cette réponse ?"}
            </h2>

            <p className="deleteWarning">
              Attention : cette action est définitive.
            </p>

            <p className="deleteDescription">
              {deleteTarget.type === "post"
                ? "Cette publication et toutes ses réponses seront supprimées."
                : "Cette réponse sera définitivement supprimée."}
            </p>

            <div className="confirmationActions">
              <button
                type="button"
                className="cancelButton"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
              >
                ANNULER
              </button>

              <button
                type="button"
                className="confirmDeleteButton"
                onClick={confirmDeletion}
                disabled={isDeleting}
              >
                {isDeleting ? "SUPPRESSION..." : "SUPPRIMER"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .feedPost {
          padding: 22px;
          border: 1px solid #292929;
          background: rgba(15, 15, 15, .9);
          min-width: 0;
        }

        .postHeader {
          display: flex;
          justify-content: space-between;
          gap: 12px;
        }

        .postAuthor,
        .replyAuthor {
          font-family: "DM Mono", monospace;
          font-weight: 700;
          text-decoration: none !important;
          border: 0 !important;
          border-bottom: 0 !important;
          box-shadow: none !important;
          outline: none;
        }

        .postAuthor {
          font-size: 12px;
        }

        .replyAuthor {
          font-size: 11px;
        }

        .usernameLink {
          cursor: default;
        }

        .ownAuthor {
          color: #4b9fe8;
          letter-spacing: 1px;
          cursor: default;
        }

        .postHeader time,
        .replyHeader time {
          color: #777;
          font: 10px "DM Mono", monospace;
        }

        .postContent {
          margin: 20px 0;
          color: #eee;
          line-height: 1.8;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .postActions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 20px;
          padding-top: 14px;
          border-top: 1px solid #292929;
        }

        .postActions button {
          padding: 0;
          border: 0;
          background: transparent;
          color: #999;
          font: 11px "DM Mono", monospace;
          cursor: pointer;
        }

        .postActions button:hover,
        .postActions .liked {
          color: #e43b36;
        }

        .postActions button:disabled {
          opacity: .5;
          cursor: wait;
        }

        .postActions .deletePost {
          margin-left: auto;
          color: #c66b65;
        }

        .repliesArea {
          margin-top: 18px;
          padding-top: 15px;
          border-top: 1px solid #292929;
        }

        .replyItem {
          margin-bottom: 15px;
          padding: 13px;
          border-left: 2px solid #444;
          background: #191919;
        }

        .replyHeader {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .replyItem p {
          margin: 8px 0;
          color: #ccc;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .deleteReply {
          display: block;
          margin: 8px 0 0 auto;
          padding: 0;
          border: 0;
          background: transparent;
          color: #c66b65;
          font: 10px "DM Mono", monospace;
          cursor: pointer;
        }

        .deleteReply:hover {
          color: #e43b36;
        }

        .deleteReply:disabled {
          opacity: .5;
          cursor: wait;
        }

        .replyForm {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 10px;
          margin-top: 15px;
        }

        .replyForm textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 12px;
          border: 1px solid #333;
          outline: none;
          resize: vertical;
          background: #111;
          color: white;
          font: inherit;
          line-height: 1.6;
        }

        .replyForm textarea:focus {
          border-color: #e43b36;
        }

        .replyForm button {
          padding: 10px 13px;
          border: 1px solid #e43b36;
          background: #e43b36;
          color: white;
          font: 10px "DM Mono", monospace;
          cursor: pointer;
        }

        .replyForm button:disabled {
          opacity: .5;
          cursor: wait;
        }

        .loginReply {
          display: inline-block;
          margin-top: 12px;
          color: #e43b36;
          font: 11px "DM Mono", monospace;
          text-decoration: none;
        }

        .postError {
          color: #ff7770;
          font-size: 12px;
        }

        .confirmationOverlay {
          position: fixed;
          inset: 0;
          z-index: 1200;
          background: rgba(0, 0, 0, .94);
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px;
          animation: fadeIn .2s ease;
        }

        .confirmationModal {
          position: relative;
          width: 100%;
          max-width: 480px;
          box-sizing: border-box;
          background: #111;
          border: 1px solid #572b2b;
          padding: 35px;
          animation: modalIn .25s ease;
        }

        .confirmationModal h2 {
          color: white;
          font-size: 22px;
          font-weight: 400;
          margin: 15px 0 22px;
        }

        .confirmationClose {
          position: absolute;
          right: 18px;
          top: 12px;
          color: white;
          background: transparent;
          border: none;
          font-size: 26px;
          cursor: pointer;
        }

        .confirmationClose:disabled {
          opacity: .5;
          cursor: wait;
        }

        .deleteWarning {
          color: #e43b36;
          font-size: 11px;
          line-height: 1.7;
          letter-spacing: .5px;
          margin: 20px 0;
        }

        .deleteDescription {
          color: #aaa;
          font-size: 13px;
          line-height: 1.8;
          margin: 0;
        }

        .confirmationActions {
          display: flex;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 30px;
        }

        .confirmationActions button {
          padding: 13px 16px;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          cursor: pointer;
          transition: background .2s, color .2s;
        }

        .cancelButton {
          color: #aaa;
          background: transparent;
          border: 1px solid #555;
        }

        .cancelButton:hover:not(:disabled) {
          color: white;
          border-color: white;
        }

        .confirmDeleteButton {
          color: #e43b36;
          background: transparent;
          border: 1px solid #e43b36;
        }

        .confirmDeleteButton:hover:not(:disabled) {
          color: white;
          background: #e43b36;
        }

        .confirmationActions button:disabled {
          opacity: .5;
          cursor: wait;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes modalIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 600px) {
          .confirmationModal {
            padding: 25px;
          }

          .confirmationActions {
            flex-direction: column-reverse;
          }

          .confirmationActions button {
            width: 100%;
          }
        }
      `}</style>
    </article>
  );
}
