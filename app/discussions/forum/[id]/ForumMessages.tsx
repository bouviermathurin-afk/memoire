
"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import type { FormEvent, ReactNode } from "react";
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
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [messages, setMessages] = useState(initialMessages);
  const [usernames, setUsernames] = useState(initialUsernames);
  const [content, setContent] = useState("");
  const [replyingTo, setReplyingTo] = useState<ForumMessage | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const textarea = inputRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(Math.max(textarea.scrollHeight, 42), 150)}px`;
  }, [content]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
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
      setError(
        insertError
          ? `Impossible d'envoyer le message : ${insertError.message}`
          : "Impossible d'envoyer le message."
      );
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
      setError(`Impossible de supprimer ce message : ${deleteError.message}`);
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
    inputRef.current?.focus();
  }

  function formatDate(date: string) {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date));
  }

  function renderMessage(message: ForumMessage, depth = 0): ReactNode {
    const children = messages
      .filter((item) => item.parent_id === message.id)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      );

    return (
      <article
        className={`forumMessage ${depth > 0 ? "replyMessage" : ""}`}
        key={message.id}
        style={{ marginLeft: `${Math.min(depth, 4) * 18}px` }}
      >
        <div className="messageMeta">
          <Link href={`/profil/${message.user_id}`} className="messageAuthor">
            @{usernames[message.user_id] || "Utilisateur"}
          </Link>

          <time dateTime={message.created_at}>
            {formatDate(message.created_at)}
          </time>
        </div>

        <p className="messageContent">{message.content}</p>

        <div className="messageActions">
          <button
            type="button"
            className="iconButton replyButton"
            onClick={() => startReply(message)}
            aria-label="Répondre"
            title="Répondre"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 14 4 9l5-5" />
              <path d="M4 9h10a6 6 0 0 1 6 6v1" />
            </svg>
          </button>

          {message.user_id === currentUserId && (
            <button
              type="button"
              className="iconButton deleteButton"
              onClick={() => deleteMessage(message.id)}
              disabled={deleting === message.id}
              aria-label="Supprimer"
              title="Supprimer"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="m19 6-1 14H6L5 6" />
                <path d="M10 11v5M14 11v5" />
              </svg>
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

  const rootMessages = messages
    .filter(
      (message) =>
        !message.parent_id ||
        !messages.some((item) => item.id === message.parent_id)
    )
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
    );

  return (
    <section className="forumMessages">
      <div className="messagesHeading">
        <h2>ÉCHANGES</h2>
        <span>{messages.length} message(s)</span>
      </div>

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

      {error && <p className="messageError">{error}</p>}

      <div className="composerDock">
        <form className="messageForm" onSubmit={sendMessage}>
          {replyingTo && (
            <div className="replyingBanner">
              <span>
                Réponse à @{usernames[replyingTo.user_id] || "Utilisateur"}
              </span>
              <button type="button" onClick={() => setReplyingTo(null)}>
                Annuler
              </button>
            </div>
          )}

          <div className="inputRow">
            <textarea
              ref={inputRef}
              id="forum-message-input"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={
                replyingTo ? "Écris ta réponse..." : "Écris un message..."
              }
              maxLength={10000}
              rows={1}
              required
            />

            <button
              className="sendButton"
              type="submit"
              disabled={loading || !content.trim()}
            >
              {loading ? "..." : "Envoyer"}
            </button>
          </div>

          <div className="formBottom">
            <span>{content.length}/10000 · Entrée pour envoyer</span>
            <span>Maj + Entrée pour revenir à la ligne</span>
          </div>
        </form>
      </div>

      <style jsx>{`
        .forumMessages {
          width: 100%;
          padding-bottom: 125px;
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

        .messagesList {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .forumMessage {
          min-width: 0;
          padding: 14px 16px;
          border: 1px solid #292929;
          border-radius: 7px;
          background: rgba(18, 18, 18, .92);
        }

        .replyMessage {
          position: relative;
          border-color: #303030;
          background: rgba(24, 24, 24, .95);
        }

        .messageMeta {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 10px;
        }

        .messageAuthor {
          color: #fff;
          font: 12px "DM Mono", monospace;
          text-decoration: none;
        }

        .messageAuthor:hover {
          color: #e43b36;
        }

        .messageMeta time {
          color: #777;
          font: 11px "DM Mono", monospace;
        }

        .messageContent {
          margin: 10px 0;
          color: #dedede;
          font-size: 14px;
          line-height: 1.65;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .messageActions {
          display: flex;
          align-items: center;
          gap: 13px;
          margin-top: 8px;
        }

        .iconButton {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          padding: 5px;
          border: 0;
          border-radius: 5px;
          background: transparent;
          color: #888;
          cursor: pointer;
          transition: background .15s, color .15s;
        }

        .iconButton svg {
          width: 17px;
          height: 17px;
          fill: none;
          stroke: currentColor;
          stroke-width: 1.7;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .replyButton:hover {
          background: rgba(255,255,255,.08);
          color: white;
        }

        .deleteButton:hover {
          background: rgba(228,59,54,.12);
          color: #e43b36;
        }

        .iconButton:disabled {
          opacity: .4;
          cursor: not-allowed;
        }

        .messageChildren {
          position: relative;
          margin-top: 14px;
          margin-left: 5px;
          padding-left: 17px;
          border-left: 2px solid #555;
        }

        .messageChildren > :global(.forumMessage) {
          margin-top: 10px;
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
          margin: 12px 0;
          color: #ff7770;
          font-size: 13px;
        }

        .composerDock {
          position: fixed;
          z-index: 50;
          bottom: 0;
          left: 0;
          right: 0;
          padding: 14px 20px calc(14px + env(safe-area-inset-bottom));
          border-top: 1px solid #333;
          background: rgba(9, 9, 9, .97);
          backdrop-filter: blur(14px);
        }

        .messageForm {
          width: 100%;
          max-width: 980px;
          margin: 0 auto;
        }

        .inputRow {
          display: flex;
          align-items: flex-end;
          gap: 10px;
          padding: 8px 10px 8px 14px;
          border: 1px solid #414141;
          border-radius: 8px;
          background: #171717;
        }

        textarea {
          display: block;
          flex: 1;
          min-width: 0;
          min-height: 42px;
          max-height: 150px;
          box-sizing: border-box;
          padding: 10px 0;
          border: 0;
          outline: none;
          resize: none;
          overflow-y: auto;
          background: transparent;
          color: white;
          font: inherit;
          font-size: 14px;
          line-height: 1.5;
        }

        textarea::placeholder {
          color: #777;
        }

        .sendButton {
          flex-shrink: 0;
          padding: 11px 16px;
          border: 0;
          border-radius: 5px;
          background: #e43b36;
          color: white;
          font: 11px "DM Mono", monospace;
          cursor: pointer;
        }

        .sendButton:disabled {
          opacity: .45;
          cursor: not-allowed;
        }

        .formBottom {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin-top: 8px;
          color: #777;
          font: 10px "DM Mono", monospace;
        }

        .replyingBanner {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 8px;
          padding: 9px 12px;
          border-left: 2px solid #e43b36;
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

        @media (max-width: 600px) {
          .composerDock {
            padding: 10px 10px calc(10px + env(safe-area-inset-bottom));
          }

          .formBottom {
            font-size: 9px;
          }

          .forumMessage {
            padding: 12px;
          }

          .messageChildren {
            margin-left: 2px;
            padding-left: 10px;
          }

          .sendButton {
            padding: 11px 12px;
          }
        }

        @media (max-width: 380px) {
          .formBottom span:last-child {
            display: none;
          }
        }
      `}</style>
    </section>
  );
}
