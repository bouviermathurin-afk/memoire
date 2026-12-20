
"use client";

import { useEffect, type RefObject } from "react";

export function useViewedPostTracking(
  containerRef: RefObject<HTMLDivElement | null>,
  loading: boolean,
  userId: string | null,
  markAsViewed: (postId: string) => Promise<void>
) {
  useEffect(() => {
    const feedContainer = containerRef.current;

    if (!feedContainer || loading) return;

    const observedArticles = new Set<Element>();
    const visibleRatios = new Map<Element, number>();
    const markedPosts = new Set<string>();
    const viewTimers = new Map<HTMLVideoElement, number>();
    const videoListeners = new Map<
      HTMLVideoElement,
      { playing: () => void; pause: () => void }
    >();

    let activeVideo: HTMLVideoElement | null = null;

    function clearTimer(video: HTMLVideoElement) {
      const timer = viewTimers.get(video);
      if (timer !== undefined) {
        window.clearTimeout(timer);
        viewTimers.delete(video);
      }
    }

    function startViewTimer(video: HTMLVideoElement) {
      const article = video.closest<HTMLElement>(".discoverPost");
      const postId = article?.dataset.postId;

      if (
        !userId ||
        !postId ||
        video !== activeVideo ||
        video.paused ||
        video.ended ||
        markedPosts.has(postId) ||
        viewTimers.has(video)
      ) {
        return;
      }

      const timer = window.setTimeout(() => {
        if (
          video === activeVideo &&
          !video.paused &&
          !video.ended &&
          !markedPosts.has(postId)
        ) {
          markedPosts.add(postId);
          void markAsViewed(postId);
        }

        viewTimers.delete(video);
      }, 2000);

      viewTimers.set(video, timer);
    }

    function registerVideo(video: HTMLVideoElement) {
      if (videoListeners.has(video)) return;

      const playing = () => startViewTimer(video);
      const pause = () => clearTimer(video);

      video.addEventListener("playing", playing);
      video.addEventListener("pause", pause);

      videoListeners.set(video, { playing, pause });
    }

    async function playVideo(video: HTMLVideoElement) {
      if (video.dataset.userPaused === "true") return;

      // Le son est tenté par défaut, sauf si l'utilisateur l'a coupé.
      video.muted = video.dataset.userMuted === "true";

      try {
        await video.play();
      } catch (error) {
        if (video !== activeVideo) return;

        // Certains navigateurs refusent l'autoplay avec le son.
        video.muted = true;

        try {
          await video.play();
        } catch (fallbackError) {
          console.error("Lecture vidéo impossible :", fallbackError);
        }
      }
    }

    function updateActiveVideo() {
      let bestArticle: Element | null = null;
      let bestRatio = 0;

      visibleRatios.forEach((ratio, article) => {
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestArticle = article;
        }
      });

      const article = bestArticle as HTMLElement | null;
      const nextVideo = article?.querySelector("video") || null;

      if (nextVideo === activeVideo) return;

      if (activeVideo) {
        clearTimer(activeVideo);
        activeVideo.pause();
        activeVideo.currentTime = 0;
        activeVideo.dataset.userPaused = "false";
      }

      activeVideo = nextVideo;

      feedContainer!.querySelectorAll("video").forEach((video) => {
        if (video !== activeVideo) {
          clearTimer(video);
          video.pause();
          video.currentTime = 0;
          video.dataset.userPaused = "false";
        }
      });

      if (activeVideo) {
        void playVideo(activeVideo);
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const article = entry.target;
          const element = article as HTMLElement;
          const postId = element.dataset.postId;
          const video = element.querySelector("video");

          visibleRatios.set(
            article,
            entry.isIntersecting ? entry.intersectionRatio : 0
          );

          if (
            userId &&
            !video &&
            postId &&
            entry.isIntersecting &&
            entry.intersectionRatio >= 0.5 &&
            !markedPosts.has(postId)
          ) {
            markedPosts.add(postId);
            void markAsViewed(postId);
          }
        });

        updateActiveVideo();
      },
      {
        root: feedContainer,
        threshold: [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1],
      }
    );

    function observeArticles() {
      feedContainer!.querySelectorAll(".discoverPost").forEach((article) => {
        if (observedArticles.has(article)) return;

        observedArticles.add(article);
        visibleRatios.set(article, 0);

        const video = article.querySelector("video");
        if (video) registerVideo(video);

        observer.observe(article);
      });
    }

    observeArticles();

    const mutationObserver = new MutationObserver(observeArticles);
    mutationObserver.observe(feedContainer, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();

      viewTimers.forEach((timer) => window.clearTimeout(timer));

      videoListeners.forEach((listeners, video) => {
        video.removeEventListener("playing", listeners.playing);
        video.removeEventListener("pause", listeners.pause);
      });

      feedContainer.querySelectorAll("video").forEach((video) => {
        video.pause();
        video.currentTime = 0;
      });

      visibleRatios.clear();
      viewTimers.clear();
      videoListeners.clear();
      observedArticles.clear();
      markedPosts.clear();
      activeVideo = null;
    };
  }, [containerRef, loading, userId, markAsViewed]);
}
