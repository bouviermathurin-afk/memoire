
"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import type { FormEvent } from "react";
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

const USER_COLORS = [
  "#55a8ff",
  "#e99bff",
  "#65d6a0",
  "#ffad66",
  "#f17c9b",
  "#b4a0ff",
  "#e4d66b",
  "#62cbd1",
  "#ff8b72",
  "#9bd17c",
];

function getUserColor(userId: string) {
  let hash = 0;

  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) | 0;
  }

  return USER_COLORS[Math.abs(hash) % USER_COLORS.length];
}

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
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const textarea = inputRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(
      Math.max(textarea.scrollHeight, 42),
      150
    )}px`;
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
        parent_id: null,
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
    setLoading(false);
    router.refresh();
  }

  async function deleteMessage(messageId: string) {
    if (deleting) return;

    const confirmed = window.confirm(
      "Supprimer définitivement ce message ?"
    );

    if (!confirmed) return;

    setDeleting(messageId);
    setError("");

    const { error: deleteError } = await supabase
      .from("forum_messages")
      .delete()
      .eq("id", messageId)
      .eq("user_id", currentUserId);

    if (deleteError) {
      setError(
        `Impossible de supprimer ce message : ${deleteError.message}`
      );
      setDeleting(null);
      return;
    }

    setMessages((current) =>
      current.filter((message) => message.id !== messageId)
    );

    setDeleting(null);
    router.refresh();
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

  const sortedMessages = [...messages].sort(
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
        {sortedMessages.length === 0 ? (
          <div className="emptyMessages">
            <p>Aucun message pour le moment.</p>
            <span>Ouvre la conversation.</span>
          </div>
        ) : (
          sortedMessages.map((message) => {
            const isCurrentUser = message.user_id === currentUserId;

            const authorName = isCurrentUser
              ? "vous"
              : usernames[message.user_id] || "Utilisateur";

            const authorColor = isCurrentUser
              ? "#55a8ff"
              : getUserColor(message.user_id);

            return (
              <article className="forumMessage" key={message.id}>
                <div className="messageHeader">
                  <div className="messageMeta">
                    <Link
                      href={`/profil/${message.user_id}`}
                      className="messageAuthor"
                      style={{ color: authorColor }}
                    >
                      @{authorName}
                    </Link>

                    <time dateTime={message.created_at}>
                      {formatDate(message.created_at)}
                    </time>
                  </div>

                  {isCurrentUser && (
                    <button
                      type="button"
                      className="iconButton deleteButton"
                      onClick={() => deleteMessage(message.id)}
                      disabled={deleting === message.id}
                      aria-label="Supprimer le message"
                      title="Supprimer"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <path d="M4 7h16" />
                        <path d="M10 11v6" />
                        <path d="M14 11v6" />
                        <path d="M5 7l1 14h12l1-14" />
                        <path d="M9 7V4h6v3" />
                      </svg>
                    </button>
                  )}
                </div>

                <p className="messageContent">{message.content}</p>
              </article>
            );
          })
        )}
      </div>

      {error && <p className="messageError">{error}</p>}

      <div className="composerDock">
        <form className="messageForm" onSubmit={sendMessage}>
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
              placeholder="Écris un message..."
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
          gap: 8px;
        }

        .forumMessage {
          min-width: 0;
          padding: 9px 13px;
          border: 1px solid #292929;
          border-radius: 7px;
          background: rgba(18, 18, 18, 0.92);
        }

        .messageHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          min-width: 0;
        }

        .messageMeta {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }

        .messageAuthor {
          font: 12px "DM Mono", monospace;
          font-weight: 700;
          text-decoration: none;
          overflow-wrap: anywhere;
        }

        .messageAuthor:hover {
          text-decoration: underline;
        }

        .messageMeta time {
          color: #777;
          font: 10px "DM Mono", monospace;
        }

        .messageContent {
          margin: 5px 0 2px;
          color: #dedede;
          font-size: 14px;
          line-height: 1.5;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .iconButton {
          display: inline-flex;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          width: 27px;
          height: 27px;
          padding: 5px;
          border: none;
          border-radius: 50%;
          background: transparent;
          color: #777;
          cursor: pointer;
          appearance: none;
          box-shadow: none;
          transition: background 0.2s ease, color 0.2s ease;
        }

        .iconButton svg {
          display: block;
          width: 16px;
          height: 16px;
          fill: none;
          stroke: currentColor;
          stroke-width: 1.8;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .deleteButton:hover {
          background: rgba(228, 59, 54, 0.12);
          color: #e43b36;
        }

        .iconButton:disabled {
          opacity: 0.4;
          cursor: not-allowed;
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
          background: rgba(9, 9, 9, 0.97);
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
          opacity: 0.45;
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

        @media (max-width: 600px) {
          .composerDock {
            padding: 10px 10px calc(10px + env(safe-area-inset-bottom));
          }

          .formBottom {
            font-size: 9px;
          }

          .forumMessage {
            padding: 9px 10px;
          }

          .sendButton {
            padding: 11px 12px;
          }

          .messageMeta {
            gap: 7px;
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
