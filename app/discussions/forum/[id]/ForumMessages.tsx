
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type ForumMessage = {
  id: string;
  forum_id: string;
  user_id: string;
  parent_id: string | null;
  content: string;
  created_at: string;
};

type Props = {
  forumId: string;
  currentUserId: string;
  initialMessages: ForumMessage[];
  initialUsernames: Record<string, string>;
};

export default function ForumMessages({
  forumId,
  currentUserId,
  initialMessages,
  initialUsernames,
}: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [messages, setMessages] = useState(initialMessages);
  const [usernames, setUsernames] = useState(initialUsernames);
  const [content, setContent] = useState("");
  const [replyingTo, setReplyingTo] = useState<ForumMessage | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanContent = content.trim();

    if (!cleanContent || cleanContent.length > 10000 || loading) return;

    setLoading(true);
    setError("");

    const { data, error: insertError } = await supabase
      .from("forum_messages")
      .insert({
        forum_id: forumId,
        user_id: currentUserId,
        parent_id: replyingTo?.id || null,
        content: cleanContent,
      })
      .select("id, forum_id, user_id, parent_id, content, created_at")
      .single();

    if (insertError || !data) {
      setError("Impossible d'envoyer le message. Réessaie.");
      setLoading(false);
      return;
    }

    setMessages((current) => [...current, data]);
    setUsernames((current) => ({
      ...current,
      [currentUserId]: current[currentUserId] || "Vous",
    }));
    setContent("");
    setReplyingTo(null);
    setLoading(false);
    router.refresh();
  }

  async function deleteMessage(messageId: string) {
    if (deleting) return;

    const confirmed = window.confirm("Supprimer ce message et ses réponses ?");
    if (!confirmed) return;

    setDeleting(messageId);
    setError("");

    const { error: deleteError } = await supabase
      .from("forum_messages")
      .delete()
      .eq("id", messageId)
      .eq("user_id", currentUserId);

    if (deleteError) {
      setError("Impossible de supprimer ce message.");
      setDeleting(null);
      return;
    }

    const descendants = new Set<string>([messageId]);
    let changed = true;

    while (changed) {
      changed = false;

      for (const message of messages) {
        if (
          message.parent_id &&
          descendants.has(message.parent_id) &&
          !descendants.has(message.id)
        ) {
          descendants.add(message.id);
          changed = true;
        }
      }
    }

    setMessages((current) =>
      current.filter((message) => !descendants.has(message.id))
    );

    if (replyingTo && descendants.has(replyingTo.id)) {
      setReplyingTo(null);
    }

    setDeleting(null);
    router.refresh();
  }

  function startReply(message: ForumMessage) {
    setReplyingTo(message);
    setError("");
    document.getElementById("forum-message-input")?.focus();
  }

  function renderMessage(message: ForumMessage, depth = 0): React.ReactNode {
    const children = messages.filter(
      (item) => item.parent_id === message.id
    );

    return (
      <article
        className="forumMessage"
        key={message.id}
        style={{ marginLeft: `${Math.min(depth, 4) * 18}px` }}
      >
        <div className="messageMeta">
          <Link href={`/profil/${message.user_id}`} className="messageAuthor">
            @{usernames[message.user_id] || "Utilisateur"}
          </Link>
          <time>
            {new Date(message.created_at).toLocaleDateString("fr-FR", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </time>
        </div>

        <p className="messageContent">{message.content}</p>

        <div className="messageActions">
          <button type="button" onClick={() => startReply(message)}>
            ↩ RÉPONDRE
          </button>

          {message.user_id === currentUserId && (
            <button
              type="button"
              className="deleteButton"
              onClick={() => deleteMessage(message.id)}
              disabled={deleting === message.id}
            >
              {deleting === message.id ? "SUPPRESSION..." : "SUPPRIMER"}
            </button>
          )}
        </div>

        {children.length > 0 && (
          <div className="messageChildren">
            {children.map((child) => renderMessage(child, depth + 1))}
          </div>
        )}
      </article>
    );
  }

  const rootMessages = messages.filter(
    (message) =>
      !message.parent_id ||
      !messages.some((item) => item.id === message.parent_id)
  );

  return (
    <section className="forumMessages">
      <div className="messagesHeading">
        <h2>ÉCHANGES</h2>
        <span>{messages.length} message(s)</span>
      </div>

      <form className="messageForm" onSubmit={sendMessage}>
        {replyingTo && (
          <div className="replyingBanner">
            <span>
              Réponse à @{usernames[replyingTo.user_id] || "Utilisateur"}
            </span>
            <button type="button" onClick={() => setReplyingTo(null)}>
              ANNULER
            </button>
          </div>
        )}

        <textarea
          id="forum-message-input"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder={
            replyingTo
              ? "Écris ta réponse..."
              : "Participe à la discussion..."
          }
          maxLength={10000}
          rows={4}
          required
        />

        <div className="formBottom">
          <span>{content.length}/10000</span>
          <button type="submit" disabled={loading || !content.trim()}>
            {loading ? "ENVOI..." : "ENVOYER →"}
          </button>
        </div>
      </form>

      {error && <p className="messageError">{error}</p>}

      <div className="messagesList">
        {rootMessages.length === 0 ? (
          <div className="emptyMessages">
            <p>Aucun message pour le moment.</p>
            <span>Ouvre la conversation.</span>
          </div>
        ) : (
          rootMessages.map((message) => renderMessage(message))
        )}
      </div>

      <style jsx>{`
        .forumMessages {
          width: 100%;
        }

        .messagesHeading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .messagesHeading h2 {
          font: 12px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        .messagesHeading span {
          color: #888;
          font: 11px "DM Mono", monospace;
        }

        .messageForm {
          padding: 18px;
          border: 1px solid #333;
          background: rgba(15, 15, 15, .9);
        }

        textarea {
          display: block;
          width: 100%;
          box-sizing: border-box;
          border: 0;
          outline: none;
          resize: vertical;
          background: transparent;
          color: white;
          font: inherit;
          line-height: 1.7;
        }

        textarea::placeholder {
          color: #777;
        }

        .formBottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-top: 15px;
          padding-top: 13px;
          border-top: 1px solid #292929;
        }

        .formBottom span {
          color: #777;
          font: 10px "DM Mono", monospace;
        }

        .formBottom button {
          padding: 10px 15px;
          border: 1px solid #e43b36;
          background: #e43b36;
          color: white;
          font: 10px "DM Mono", monospace;
          cursor: pointer;
        }

        .formBottom button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .replyingBanner {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 15px;
          padding: 10px;
          background: #202020;
          color: #ccc;
          font-size: 12px;
        }

        .replyingBanner button {
          border: 0;
          background: transparent;
          color: #e43b36;
          font: 10px "DM Mono", monospace;
          cursor: pointer;
        }

        .messagesList {
          margin-top: 25px;
        }

        .forumMessage {
          margin-top: 15px;
          padding: 18px;
          border: 1px solid #292929;
          background: rgba(15, 15, 15, .85);
          min-width: 0;
        }

        .messageMeta {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 12px;
        }

        .messageAuthor {
          color: white;
          font: 12px "DM Mono", monospace;
          text-decoration: none;
        }

        .messageMeta time {
          color: #777;
          font: 10px "DM Mono", monospace;
        }

        .messageContent {
          margin: 15px 0;
          color: #ddd;
          line-height: 1.8;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .messageActions {
          display: flex;
          gap: 16px;
        }

        .messageActions button {
          padding: 0;
          border: 0;
          background: transparent;
          color: #999;
          font: 10px "DM Mono", monospace;
          cursor: pointer;
        }

        .messageActions button:hover {
          color: white;
        }

        .messageActions .deleteButton {
          color: #d66b65;
        }

        .messageChildren {
          margin-top: 12px;
          padding-left: 12px;
          border-left: 1px solid #444;
        }

        .emptyMessages {
          padding: 45px 20px;
          text-align: center;
          color: #aaa;
        }

        .emptyMessages span {
          color: #777;
          font-size: 12px;
        }

        .messageError {
          color: #ff7770;
          font-size: 13px;
        }

        @media (max-width: 500px) {
          .forumMessage {
            padding: 13px;
          }

          .messageChildren {
            padding-left: 6px;
          }
        }
      `}</style>
    </section>
  );
}
