
"use client";

import { useRef, useState } from "react";

type VideoPlayerProps = {
  src: string;
};

export default function VideoPlayer({ src }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  async function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.dataset.userPaused = "false";

      try {
        await video.play();
      } catch (error) {
        console.error("Lecture vidéo impossible :", error);
        setIsPlaying(false);
      }
    } else {
      video.dataset.userPaused = "true";
      video.pause();
    }
  }

  function toggleSound() {
    const video = videoRef.current;
    if (!video) return;

    const nextMuted = !video.muted;
    video.muted = nextMuted;
    video.dataset.userMuted = String(nextMuted);
    setMuted(nextMuted);
  }

  return (
    <div className="videoPlayer">
      <video
        ref={videoRef}
        src={src}
        autoPlay
        muted={muted}
        loop
        playsInline
        preload="metadata"
        onClick={togglePlayback}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onVolumeChange={(event) =>
          setMuted(event.currentTarget.muted)
        }
      />

      {!isPlaying && (
        <div className="pauseOverlay" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            width="58"
            height="58"
            fill="white"
          >
            <path d="M7 4.8c0-.8.9-1.3 1.6-.9l11 6.7a1.6 1.6 0 0 1 0 2.8l-11 6.7c-.7.4-1.6-.1-1.6-.9V4.8Z" />
          </svg>
        </div>
      )}

      <button
        type="button"
        className="soundButton"
        onClick={toggleSound}
        aria-label={muted ? "Activer le son" : "Couper le son"}
        title={muted ? "Activer le son" : "Couper le son"}
      >
        <svg
          viewBox="0 0 24 24"
          width="30"
          height="30"
          fill="none"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M11 5 6 9H2v6h4l5 4V5Z" />
          {muted ? (
            <>
              <path d="m17 9 5 6" />
              <path d="m22 9-5 6" />
            </>
          ) : (
            <>
              <path d="M15.5 8.5a5 5 0 0 1 0 7" />
              <path d="M19 5a10 10 0 0 1 0 14" />
            </>
          )}
        </svg>
      </button>

      <style jsx>{`
        .videoPlayer {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 15px;
        }

        video {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          border-radius: 6px;
          cursor: pointer;
        }

        .pauseOverlay {
          position: absolute;
          z-index: 4;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          width: 86px;
          height: 86px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: rgba(0, 0, 0, 0.48);
          pointer-events: none;
          animation: appear 0.18s ease;
        }

        .soundButton {
          position: absolute;
          z-index: 5;
          right: 6vw;
          bottom: 25px;
          width: 44px;
          height: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
          border: none;
          background: rgba(0, 0, 0, 0.35);
          color: white;
          cursor: pointer;
          border-radius: 50%;
        }

        .soundButton svg {
          display: block;
        }

        @keyframes appear {
          from {
            opacity: 0;
            transform: translate(-50%, -50%) scale(0.8);
          }
          to {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
        }

        @media (max-width: 600px) {
          .soundButton {
            right: 12px;
            bottom: 20px;
          }
        }
      `}</style>
    </div>
  );
}
