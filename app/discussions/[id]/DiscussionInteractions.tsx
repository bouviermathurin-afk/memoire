
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getUsernameColor } from "@/lib/usernameColor";

type Reply = {
  id: string;
  user_id: string;
  parent_id: string | null;
  content: string;
  created_at: string;
  username: string;
};

export default function DiscussionInteractions({
  discussionId,
  discussionAuthorId,
  currentUserId,
  initialReplies,
}: {
  discussionId: string;
  discussionAuthorId: string;
  currentUserId: string | null;
  initialReplies: Reply[];
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [replies, setReplies] = useState(initialReplies);
  const [content, setContent] = useState("");
  const [replyingTo, setReplyingTo] = useState<Reply | null>(null);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [replyLikes, setReplyLikes] = useState<Record<string, number>>({});
  const [likedReplies, setLikedReplies] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [liking, setLiking] = useState(false);
  const [likingReply, setLikingReply] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deletingDiscussion, setDeletingDiscussion] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadLikes() {
      const { data: discussionLikes } = await supabase
        .from("discussion_likes")
        .select("user_id")
        .eq("discussion_id", discussionId);

      if (cancelled) return;

      setLikeCount(discussionLikes?.length || 0);
      setLiked(
        !!currentUserId &&
          !!discussionLikes?.some(
            (item) => item.user_id === currentUserId
          )
      );

      if (replies.length === 0) {
        setReplyLikes({});
        setLikedReplies([]);
        return;
      }

      const { data: likes } = await supabase
        .from("reply_likes")
        .select("reply_id,user_id")
        .in("reply_id", replies.map((reply) => reply.id));

      if (cancelled) return;

      const counts: Record<string, number> = {};
      const mine: string[] = [];

      for (const item of likes || []) {
        counts[item.reply_id] = (counts[item.reply_id] || 0) + 1;

        if (item.user_id === currentUserId) {
          mine.push(item.reply_id);
        }
      }

      setReplyLikes(counts);
      setLikedReplies(mine);
    }

    loadLikes();

    return () => {
      cancelled = true;
    };
  }, [discussionId, currentUserId, replies, supabase]);

  async function toggleDiscussionLike() {
    if (!currentUserId) {
      router.push("/connexion");
      return;
    }

    if (liking) return;

    setLiking(true);

    if (liked) {
      const { error } = await supabase
        .from("discussion_likes")
        .delete()
        .eq("discussion_id", discussionId)
        .eq("user_id", currentUserId);

      if (!error) {
        setLiked(false);
        setLikeCount((value) => Math.max(0, value - 1));
      } else {
        setError("Impossible de modifier le j'aime.");
      }
    } else {
      const { error } = await supabase
        .from("discussion_likes")
        .insert({
          discussion_id: discussionId,
          user_id: currentUserId,
        });

      if (!error) {
        setLiked(true);
        setLikeCount((value) => value + 1);
      } else {
        setError("Impossible de modifier le j'aime.");
      }
    }

    setLiking(false);
  }

  async function toggleReplyLike(replyId: string) {
    if (!currentUserId) {
      router.push("/connexion");
      return;
    }

    if (likingReply) return;

    setLikingReply(replyId);

    const alreadyLiked = likedReplies.includes(replyId);

    if (alreadyLiked) {
      const { error } = await supabase
        .from("reply_likes")
        .delete()
        .eq("reply_id", replyId)
        .eq("user_id", currentUserId);

      if (!error) {
        setLikedReplies((value) =>
          value.filter((id) => id !== replyId)
        );

        setReplyLikes((value) => ({
          ...value,
          [replyId]: Math.max(0, (value[replyId] || 0) - 1),
        }));
      } else {
        setError("Impossible de modifier le j'aime.");
      }
    } else {
      const { error } = await supabase
        .from("reply_likes")
        .insert({
          reply_id: replyId,
          user_id: currentUserId,
        });

      if (!error) {
        setLikedReplies((value) => [...value, replyId]);

        setReplyLikes((value) => ({
          ...value,
          [replyId]: (value[replyId] || 0) + 1,
        }));
      } else {
        setError("Impossible de modifier le j'aime.");
      }
    }

    setLikingReply(null);
  }

  function startReply(reply: Reply) {
    if (!currentUserId) {
      router.push("/connexion");
      return;
    }

    setReplyingTo(reply);
    setError("");

    document.getElementById("replyContent")?.focus();
  }

  async function publishReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    if (!currentUserId) {
      router.push("/connexion");
      return;
    }

    const cleanContent = content.trim();

    if (!cleanContent || cleanContent.length > 5000) {
      setError("La réponse doit contenir entre 1 et 5 000 caractères.");
      return;
    }

    setLoading(true);
    setError("");

    const { data, error: insertError } = await supabase
      .from("replies")
      .insert({
        discussion_id: discussionId,
        user_id: currentUserId,
        parent_id: replyingTo?.id || null,
        content: cleanContent,
      })
      .select("id,user_id,parent_id,content,created_at")
      .single();

    if (insertError || !data) {
      setError("Impossible de publier la réponse.");
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("username")
      .eq("id", currentUserId)
      .maybeSingle();

    setReplies((value) => [
      ...value,
      {
        ...data,
        username: profile?.username || "Utilisateur",
      },
    ]);

    setContent("");
    setReplyingTo(null);
    setLoading(false);
    router.refresh();
  }

  function getDescendantIds(replyId: string): string[] {
    const children = replies.filter(
      (reply) => reply.parent_id === replyId
    );

    return children.flatMap((child) => [
      child.id,
      ...getDescendantIds(child.id),
    ]);
  }

  async function deleteReply(replyId: string) {
    if (!currentUserId || deleting) return;

    if (
      !window.confirm(
        "Supprimer cette réponse et ses éventuelles sous-réponses ?"
      )
    ) {
      return;
    }

    setDeleting(replyId);
    setError("");

    const { error } = await supabase
      .from("replies")
      .delete()
      .eq("id", replyId)
      .eq("user_id", currentUserId);

    if (error) {
      setError("Impossible de supprimer la réponse.");
    } else {
      const descendants = getDescendantIds(replyId);
      const idsToRemove = new Set([replyId, ...descendants]);

      setReplies((value) =>
        value.filter((reply) => !idsToRemove.has(reply.id))
      );

      setLikedReplies((value) =>
        value.filter((id) => !idsToRemove.has(id))
      );

      setReplyLikes((value) => {
        const updated = { ...value };

        idsToRemove.forEach((id) => {
          delete updated[id];
        });

        return updated;
      });

      if (replyingTo && idsToRemove.has(replyingTo.id)) {
        setReplyingTo(null);
      }
    }

    setDeleting(null);
  }

  async function deleteDiscussion() {
    if (
      currentUserId !== discussionAuthorId ||
      deletingDiscussion
    ) {
      return;
    }

    if (
      !window.confirm(
        "Supprimer définitivement cette discussion et toutes ses réponses ?"
      )
    ) {
      return;
    }

    setDeletingDiscussion(true);
    setError("");

    const { error } = await supabase
      .from("discussions")
      .delete()
      .eq("id", discussionId)
      .eq("user_id", currentUserId);

    if (error) {
      setError("Impossible de supprimer la discussion.");
      setDeletingDiscussion(false);
      return;
    }

    router.push("/discussions");
    router.refresh();
  }

  function renderReply(reply: Reply, depth = 0): React.ReactNode {
    const children = replies.filter(
      (item) => item.parent_id === reply.id
    );

    const isOwnReply = currentUserId === reply.user_id;

    return (
      <div
        key={reply.id}
        className="replyThread"
        style={{ marginLeft: `${Math.min(depth, 4) * 18}px` }}
      >
        <article className="replyCard">
          <div className="replyHeader">
            <Link
              href={`/profil/${reply.user_id}`}
              style={{
                color: isOwnReply
                  ? "#4b9fe8"
                  : getUsernameColor(
                      currentUserId ?? "",
                      reply.user_id
                    ),
              }}
            >
              {isOwnReply ? "VOUS" : `@${reply.username}`}
            </Link>

            <span>
              {new Date(reply.created_at).toLocaleDateString("fr-FR", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </span>
          </div>

          <p>{reply.content}</p>

          <div className="replyActions">
            <button
              type="button"
              className={
                likedReplies.includes(reply.id)
                  ? "replyLike liked"
                  : "replyLike"
              }
              onClick={() => toggleReplyLike(reply.id)}
              disabled={likingReply === reply.id}
            >
              {likedReplies.includes(reply.id) ? "♥" : "♡"}{" "}
              {replyLikes[reply.id] || 0}
            </button>

            <button
              type="button"
              className="replyToButton"
              onClick={() => startReply(reply)}
            >
              RÉPONDRE
            </button>

            {isOwnReply && (
              <button
                type="button"
                className="replyDelete"
                onClick={() => deleteReply(reply.id)}
                disabled={deleting === reply.id}
              >
                {deleting === reply.id ? "SUPPRESSION..." : "SUPPRIMER"}
              </button>
            )}
          </div>
        </article>

        {children.map((child) => renderReply(child, depth + 1))}
      </div>
    );
  }

  const rootReplies = replies.filter(
    (reply) =>
      !reply.parent_id ||
      !replies.some((item) => item.id === reply.parent_id)
  );

  return (
    <section className="interactionSection">
      <div className="mainActions">
        <button
          type="button"
          className={liked ? "likeButton liked" : "likeButton"}
          onClick={toggleDiscussionLike}
          disabled={liking}
        >
          {liked ? "♥" : "♡"} {likeCount} J'AIME
        </button>

        {currentUserId === discussionAuthorId && (
          <button
            type="button"
            className="deleteButton"
            onClick={deleteDiscussion}
            disabled={deletingDiscussion}
          >
            {deletingDiscussion
              ? "SUPPRESSION..."
              : "SUPPRIMER LA DISCUSSION"}
          </button>
        )}
      </div>

      <div className="repliesSection">
        <h2>RÉPONSES ({replies.length})</h2>

        {replies.length === 0 && (
          <p className="emptyReplies">
            Aucune réponse pour le moment.
          </p>
        )}

        {rootReplies.map((reply) => renderReply(reply))}

        <form className="replyForm" onSubmit={publishReply}>
          <label htmlFor="replyContent">
            {replyingTo
              ? `RÉPONDRE À @${replyingTo.username}`
              : "PARTICIPER À LA DISCUSSION"}
          </label>

          {replyingTo && (
            <button
              type="button"
              className="cancelReply"
              onClick={() => setReplyingTo(null)}
            >
              ANNULER LA RÉPONSE
            </button>
          )}

          <textarea
            id="replyContent"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Écrivez votre réponse..."
            maxLength={5000}
            rows={5}
            disabled={loading}
          />

          <div className="replyFormFooter">
            <span>{content.length}/5000</span>

            <button type="submit" disabled={loading || !content.trim()}>
              {loading ? "ENVOI..." : "RÉPONDRE"}
            </button>
          </div>
        </form>

        {error && <p className="interactionError">{error}</p>}
      </div>

      <style jsx>{`
        .interactionSection {
          margin-top: 45px;
          padding-top: 25px;
          border-top: 1px solid #292929;
        }

        .mainActions {
          display: flex;
          flex-wrap: wrap;
          gap: 15px;
        }

        .likeButton,
        .deleteButton {
          padding: 12px 16px;
          background: #171717;
          border: 1px solid #333;
          color: white;
          font: 11px 'DM Mono', monospace;
          cursor: pointer;
        }

        .likeButton.liked,
        .replyLike.liked {
          color: #e43b36;
        }

        .deleteButton,
        .replyDelete {
          color: #d66;
        }

        button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .repliesSection {
          margin-top: 55px;
        }

        h2 {
          margin-bottom: 25px;
          font: 12px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .emptyReplies {
          color: #888;
          font-size: 13px;
        }

        .replyThread {
          border-left: 1px solid #292929;
          padding-left: 15px;
        }

        .replyCard {
          padding: 20px 0;
          border-bottom: 1px solid #292929;
        }

        .replyHeader {
          display: flex;
          flex-wrap: wrap;
          gap: 15px;
          align-items: center;
          font: 10px 'DM Mono', monospace;
        }

        .replyHeader a {
          text-decoration: none;
          font-weight: 700;
        }

        .replyHeader a:hover {
          opacity: .7;
        }

        .replyHeader span {
          color: #777;
        }

        .replyCard p {
          color: #bbb;
          font-size: 14px;
          line-height: 1.8;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .replyActions {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          align-items: center;
        }

        .replyLike,
        .replyDelete,
        .replyToButton {
          border: 0;
          background: transparent;
          color: #999;
          cursor: pointer;
          font: 11px 'DM Mono', monospace;
        }

        .replyToButton:hover {
          color: white;
        }

        .replyForm {
          display: flex;
          flex-direction: column;
          margin-top: 40px;
        }

        .replyForm label {
          margin-bottom: 12px;
          color: #ccc;
          font: 11px 'DM Mono', monospace;
        }

        .cancelReply {
          align-self: flex-start;
          margin-bottom: 12px;
          padding: 7px 0;
          border: 0;
          background: transparent;
          color: #e43b36;
          font: 10px 'DM Mono', monospace;
          cursor: pointer;
        }

        textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 15px;
          background: #141414;
          border: 1px solid #333;
          color: white;
          font: 14px Manrope, sans-serif;
          line-height: 1.8;
          resize: vertical;
        }

        .replyFormFooter {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 12px;
          color: #777;
          font: 10px 'DM Mono', monospace;
        }

        .replyFormFooter button {
          padding: 12px 20px;
          background: #e43b36;
          border: 0;
          color: white;
          font: 11px 'DM Mono', monospace;
          cursor: pointer;
        }

        .replyFormFooter button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .interactionError {
          margin-top: 20px;
          color: #ff7777;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        @media (max-width: 600px) {
          .replyThread {
            padding-left: 9px;
          }

          .replyActions {
            gap: 14px;
          }
        }
      `}</style>
    </section>
  );
}
