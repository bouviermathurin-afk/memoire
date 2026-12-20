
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
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onVolumeChange={(event) =>
          setMuted(event.currentTarget.muted)
        }
      />

      <button
        type="button"
        className="playButton"
        onClick={togglePlayback}
        aria-label={isPlaying ? "Mettre en pause" : "Lire la vidéo"}
        title={isPlaying ? "Pause" : "Lecture"}
      >
        {isPlaying ? (
          <svg
            viewBox="0 0 24 24"
            width="25"
            height="25"
            fill="white"
            aria-hidden="true"
          >
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            width="25"
            height="25"
            fill="white"
            aria-hidden="true"
          >
            <path d="M7 4.8c0-.8.9-1.3 1.6-.9l11 6.7a1.6 1.6 0 0 1 0 2.8l-11 6.7c-.7.4-1.6-.1-1.6-.9V4.8Z" />
          </svg>
        )}
      </button>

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
        }

        .playButton,
        .soundButton {
          position: absolute;
          z-index: 5;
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

        .playButton {
          left: 6vw;
          bottom: 25px;
        }

        .soundButton {
          right: 6vw;
          bottom: 25px;
        }

        .playButton svg,
        .soundButton svg {
          display: block;
        }

        @media (max-width: 600px) {
          .playButton {
            left: 12px;
            bottom: 20px;
          }

          .soundButton {
            right: 12px;
            bottom: 20px;
          }
        }
      `}</style>
    </div>
  );
}
