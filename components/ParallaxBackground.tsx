
"use client";

import { useEffect, useRef } from "react";

export default function ParallaxBackground() {
  const backgroundRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;

    const updateBackground = () => {
      if (frame) return;

      frame = requestAnimationFrame(() => {
        if (backgroundRef.current) {
          const scrollPosition = window.scrollY;

          backgroundRef.current.style.transform =
            `translate3d(0, ${-scrollPosition * 0.35}px, 0)`;
        }

        frame = 0;
      });
    };

    window.addEventListener("scroll", updateBackground, {
      passive: true,
    });

    updateBackground();

    return () => {
      window.removeEventListener("scroll", updateBackground);

      if (frame) {
        cancelAnimationFrame(frame);
      }
    };
  }, []);

  return (
    <div
      ref={backgroundRef}
      style={{
        position: "fixed",
        inset: "-100px 0",
        zIndex: 0,
        pointerEvents: "none",
        backgroundImage: `
          linear-gradient(
            rgba(0,0,0,0.62),
            rgba(0,0,0,0.72)
          ),
          url("/fond.jpg")
        `,
        backgroundSize: "cover",
        backgroundPosition: "center top",
        backgroundRepeat: "no-repeat",
        willChange: "transform",
      }}
    />
  );
}
