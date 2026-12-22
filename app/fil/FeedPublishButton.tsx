"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  isLoggedIn: boolean;
  lastPostAt: string | null;
};

export default function FeedPublishButton({
  isLoggedIn,
  lastPostAt,
}: Props) {
  const router = useRouter();
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    function updateCountdown() {
      if (!lastPostAt) {
        setRemaining(0);
        return;
      }

      const availableAt =
        new Date(lastPostAt).getTime() + 5 * 60 * 1000;

      setRemaining(
        Math.max(0, Math.ceil((availableAt - Date.now()) / 1000))
      );
    }

    updateCountdown();

    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [lastPostAt]);

  function formatTime(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${minutes}:${String(secs).padStart(2, "0")}`;
  }

  const disabled = isLoggedIn && remaining > 0;

  return (
    <>
      <button
        type="button"
        className="publishButton"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          router.push(isLoggedIn ? "/fil/nouveau" : "/connexion");
        }}
      >
        {disabled ? (
          <>ATTENDS {formatTime(remaining)}</>
        ) : (
          <>
            PUBLIER <span>+</span>
          </>
        )}
      </button>

      <style jsx>{`
        .publishButton {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          padding: 13px 19px;
          border: 0;
          background: #e43b36;
          color: white;
          text-decoration: none;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1px;
          cursor: pointer;
          transition: background .2s, transform .2s;
        }

        .publishButton:hover:not(:disabled) {
          background: #c92f2a;
          transform: translateY(-2px);
        }

        .publishButton span {
          font-size: 19px;
          line-height: 12px;
        }

        .publishButton:disabled {
          background: #555;
          color: #aaa;
          cursor: not-allowed;
          transform: none;
        }

        @media (max-width: 550px) {
          .publishButton {
            padding: 11px 13px;
            font-size: 10px;
          }
        }
      `}</style>
    </>
  );
}
