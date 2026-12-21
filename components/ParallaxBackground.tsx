
"use client";

import { useEffect, useRef } from "react";

type ParallaxBackgroundProps = {
  image?: string;
};

export default function ParallaxBackground({
  image = "/fond.jpg",
}: ParallaxBackgroundProps) {
  const backgroundRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateBackground = () => {
      if (!backgroundRef.current) return;

      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;

      const progress =
        maxScroll > 0 ? window.scrollY / maxScroll : 0;

      backgroundRef.current.style.backgroundPosition =
        `center ${progress * 100}%, center ${progress * 100}%`;
    };

    window.addEventListener("scroll", updateBackground, {
      passive: true,
    });

    updateBackground();

    return () => {
      window.removeEventListener("scroll", updateBackground);
    };
  }, []);

  return (
    <div
      ref={backgroundRef}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        backgroundImage: `
          linear-gradient(rgba(0,0,0,0.62), rgba(0,0,0,0.72)),
          url("${image}")
        `,
        backgroundSize: "100% 100%, cover",
        backgroundPosition: "center top, center top",
        backgroundRepeat: "no-repeat",
      }}
    />
  );
}
