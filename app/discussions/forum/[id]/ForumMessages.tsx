"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Message = {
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
  isMember: boolean;
  isCreator: boolean;
  initialMessages: Message[];
  initialUsernames: Record<string, string>;
};

const authorColors = [
  "#55a8ff",
  "#e99bff",
  "#72d6a0",
  "#ffad66",
  "#f17e91",
  "#b4a0ff",
  "#d4c16b",
  "#68d2d2",
  "#ff8fc7",
  "#a8c77a",
];

function getAuthorColor(userId: string) {
  let hash = 0;

  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) | 0;
  }

  return authorColors[Math.abs(hash) % authorColors.length];
}

function formatDate(date: string) {
  return new Date(date).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ForumMessages({
  forumId,
  currentUserId,
  isMember: initialIsMember,
  isCreator,
  initialMessages,
  initialUsernames,
}: Props) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [isMember, setIsMember] = useState(initialIsMember);
  const [membershipLoading, setMembershipLoading] = useState(false);

  const [messages, setMessages] = useState<Message[]>(
    [...initialMessages].sort(
      (a, b) =>
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
    )
  );

  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function toggleMembership() {
    if (!currentUserId || membershipLoading) return;

    setMembershipLoading(true);
    setError("");

    if (isMember) {
      if (isCreator) {
        setError("Le créateur du forum ne peut pas le quitter.");
        setMembershipLoading(false);
        return;
      }

      const { error: leaveError } = await supabase
        .from("forum_members")
        .delete()
        .eq("forum_id", forumId)
        .eq("user_id", currentUserId);

      if (leaveError) {
        setError(leaveError.message);
        setMembershipLoading(false);
        return;
      }

      setIsMember(false);
      setContent("");
    } else {
      const { error: joinError } = await supabase
        .from("forum_members")
        .insert({
          forum_id: forumId,
          user_id: currentUserId,
        });

      if (joinError) {
        setError(joinError.message);
        setMembershipLoading(false);
        return;
      }

      setIsMember(true);
    }

    setMembershipLoading(false);
    router.refresh();
  }

  async function sendMessage() {
    const text = content.trim();

    if (!text || !isMember || !currentUserId || loading) return;

    setLoading(true);
    setError("");

    const { data, error: insertError } = await supabase
      .from("forum_messages")
      .insert({
        forum_id: forumId,
        user_id: currentUserId,
        parent_id: null,
        content: text,
      })
      .select("id, forum_id, user_id, parent_id, content, created_at")
      .single();

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    setMessages((previous) => [data, ...previous]);
    setContent("");
    setLoading(false);
  }

  async function deleteMessage(messageId: string) {
    if (!currentUserId || deleting) return;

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
      setError(deleteError.message);
      setDeleting(null);
      return;
    }

    setMessages((previous) =>
      previous.filter((message) => message.id !== messageId)
    );

    setDeleting(null);
  }

  return (
    <section className="messagesSection">
      <div className="membershipBar">
        <div className="membershipText">
          {isMember ? (
            <>
              <strong>Tu fais partie de ce forum.</strong>
              <span>Tu peux participer à la discussion.</span>
            </>
          ) : (
            <>
              <strong>Tu dois rejoindre ce forum pour pouvoir écrire.</strong>
              <span>Tu peux consulter librement les messages.</span>
            </>
          )}
        </div>

        {currentUserId ? (
          <button
            className={isMember ? "leaveButton" : "joinButton"}
            onClick={() => void toggleMembership()}
            disabled={membershipLoading || (isMember && isCreator)}
          >
            {membershipLoading
              ? "..."
              : isMember
                ? isCreator
                  ? "CRÉATEUR"
                  : "QUITTER"
                : "REJOINDRE"}
          </button>
        ) : (
          <Link href="/connexion" className="joinButton">
            SE CONNECTER
          </Link>
        )}
      </div>

      <div className="messagesHeader">
        <h2>MESSAGES</h2>
        <span>{messages.length} messages</span>
      </div>

      {error && <p className="messageError">{error}</p>}

      {messages.length === 0 ? (
        <p className="emptyMessages">
          Aucun message pour le moment.
        </p>
      ) : (
        <div className="messagesList">
          {messages.map((message) => {
            const isCurrentUser =
              message.user_id === currentUserId;

            const username =
              initialUsernames[message.user_id] ?? "Utilisateur";

            const authorColor = isCurrentUser
              ? "#55a8ff"
              : getAuthorColor(message.user_id);

            return (
              <article className="message" key={message.id}>
                <div className="messageTop">
                  <div className="messageIdentity">
                    <span
                      className="messageAuthor"
                      style={{ color: authorColor }}
                    >
                      {isCurrentUser ? "@vous" : `@${username}`}
                    </span>

                    <time>{formatDate(message.created_at)}</time>
                  </div>

                  {isCurrentUser && (
                    <button
                      className="deleteButton"
                      onClick={() => deleteMessage(message.id)}
                      disabled={deleting === message.id}
                      aria-label="Supprimer le message"
                      title="Supprimer"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="16"
                        height="16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 6h18" />
                        <path d="M8 6V4h8v2" />
                        <path d="m19 6-1 14H6L5 6" />
                        <path d="M10 11v5M14 11v5" />
                      </svg>
                    </button>
                  )}
                </div>

                <p className="messageContent">{message.content}</p>
              </article>
            );
          })}
        </div>
      )}

      {isMember && currentUserId ? (
        <div className="composer">
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void sendMessage();
              }
            }}
            placeholder="Écrire un message..."
            rows={1}
            maxLength={10000}
          />

          <button
            onClick={() => void sendMessage()}
            disabled={!content.trim() || loading}
          >
            {loading ? "..." : "ENVOYER"}
          </button>
        </div>
      ) : (
        <div className="readOnlyFooter">
          {currentUserId
            ? "Rejoins ce forum pour pouvoir écrire."
            : "Connecte-toi et rejoins ce forum pour participer."}
        </div>
      )}

      <style jsx>{`
        .messagesSection {
          padding-bottom: 110px;
        }

        .membershipBar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          margin: 25px 0;
          padding: 17px;
          border: 1px solid #333;
          background: #111;
        }

        .membershipText {
          display: flex;
          flex-direction: column;
          gap: 5px;
          min-width: 0;
          color: #aaa;
          font-size: 12px;
          line-height: 1.5;
        }

        .membershipText strong {
          color: #eee;
          font-size: 13px;
        }

        .membershipText span {
          color: #888;
        }

        .joinButton,
        .leaveButton {
          display: inline-flex;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          min-height: 39px;
          padding: 0 17px;
          border: 1px solid #e43b36;
          border-radius: 3px;
          background: #e43b36;
          color: white;
          text-decoration: none;
          font: 11px monospace;
          letter-spacing: 1px;
          cursor: pointer;
          transition: background .2s, color .2s;
        }

        .joinButton:hover {
          background: #c92f2a;
        }

        .leaveButton {
          border-color: #555;
          background: transparent;
          color: #aaa;
        }

        .leaveButton:hover {
          border-color: #e43b36;
          color: #ff7777;
        }

        .joinButton:disabled,
        .leaveButton:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .messagesHeader {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 25px 0 15px;
          border-bottom: 1px solid #292929;
        }

        .messagesHeader h2 {
          font: 11px monospace;
          letter-spacing: 1.5px;
        }

        .messagesHeader span {
          color: #777;
          font: 11px monospace;
        }

        .messagesList {
          display: flex;
          flex-direction: column;
        }

        .message {
          padding: 13px 0;
          border-bottom: 1px solid #222;
        }

        .messageTop {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .messageIdentity {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          min-width: 0;
        }

        .messageAuthor {
          font-size: 12px;
          font-weight: 700;
        }

        .messageIdentity time {
          color: #666;
          font: 10px monospace;
        }

        .deleteButton {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          padding: 5px;
          border: 0;
          background: transparent;
          color: #777;
          cursor: pointer;
        }

        .deleteButton:hover {
          color: #ff6666;
        }

        .deleteButton:disabled {
          opacity: .4;
          cursor: wait;
        }

        .messageContent {
          margin: 7px 25px 0 0;
          color: #ddd;
          font-size: 13px;
          line-height: 1.6;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .emptyMessages {
          padding: 35px 0;
          color: #777;
          font-size: 13px;
        }

        .messageError {
          padding: 10px;
          color: #ff7777;
          font-size: 12px;
        }

        .composer {
          position: fixed;
          z-index: 20;
          bottom: 0;
          left: 0;
          right: 0;
          display: flex;
          align-items: flex-end;
          gap: 12px;
          padding: 14px max(4%, calc((100% - 900px) / 2));
          border-top: 1px solid #292929;
          background: rgba(9, 9, 9, .94);
          backdrop-filter: blur(15px);
        }

        .composer textarea {
          flex: 1;
          min-width: 0;
          max-height: 130px;
          resize: vertical;
          padding: 12px;
          border: 1px solid #333;
          border-radius: 4px;
          outline: none;
          background: #151515;
          color: white;
          font: inherit;
          font-size: 13px;
        }

        .composer textarea:focus {
          border-color: #666;
        }

        .composer button {
          padding: 13px 17px;
          border: 0;
          border-radius: 3px;
          background: #e43b36;
          color: white;
          font: 11px monospace;
          cursor: pointer;
        }

        .composer button:disabled {
          opacity: .4;
          cursor: not-allowed;
        }

        .readOnlyFooter {
          position: fixed;
          z-index: 20;
          bottom: 0;
          left: 0;
          right: 0;
          padding: 18px;
          border-top: 1px solid #292929;
          background: rgba(9, 9, 9, .96);
          color: #999;
          text-align: center;
          font-size: 12px;
        }

        @media (max-width: 600px) {
          .membershipBar {
            align-items: flex-start;
            flex-direction: column;
          }

          .joinButton,
          .leaveButton {
            width: 100%;
          }

          .composer {
            padding: 10px;
            gap: 8px;
          }

          .composer button {
            padding: 13px 12px;
          }
        }
      `}</style>
    </section>
  );
}
