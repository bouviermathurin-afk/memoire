
"use client";

import { useRef, useState } from "react";

type VideoPlayerProps = {
  src: string;
};

export default function VideoPlayer({ src }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  function toggleSound() {
    const video = videoRef.current;
    if (!video) return;

    video.muted = !video.muted;
    setMuted(video.muted);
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
      />

      <button
        type="button"
        className="soundButton"
        onClick={toggleSound}
        aria-label={muted ? "Activer le son" : "Couper le son"}
      >
        {muted ? "🔇" : "🔊"}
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

        .soundButton {
          position: absolute;
          right: 25px;
          top: 25px;
          z-index: 5;
          width: 45px;
          height: 45px;
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: 50%;
          background: rgba(0, 0, 0, 0.65);
          color: white;
          font-size: 20px;
          cursor: pointer;
        }
      `}</style>
    </div>
  );
}
