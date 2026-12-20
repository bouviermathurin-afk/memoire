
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

    if (!feedContainer || loading || !userId) return;

    const observedArticles = new Set<Element>();
    const visibleRatios = new Map<Element, number>();
    const markedPosts = new Set<string>();
    const viewTimers = new Map<HTMLVideoElement, number>();

    let activeVideo: HTMLVideoElement | null = null;

    function clearViewTimer(video: HTMLVideoElement) {
      const timer = viewTimers.get(video);

      if (timer !== undefined) {
        window.clearTimeout(timer);
        viewTimers.delete(video);
      }
    }

    function startViewTimer(
      video: HTMLVideoElement,
      postId: string
    ) {
      if (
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

    function playActiveVideo(video: HTMLVideoElement) {
      if (video.dataset.userPaused === "true") return;

      video.play().catch(async (error) => {
        console.warn("Lecture avec son impossible, essai sans son :", error);

        if (video !== activeVideo) return;

        video.muted = true;

        try {
          await video.play();
        } catch (fallbackError) {
          console.error("Lecture vidéo impossible :", fallbackError);
        }
      });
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

      if (nextVideo === activeVideo) {
        if (nextVideo && nextVideo.paused) {
          playActiveVideo(nextVideo);
        }
        return;
      }

      if (activeVideo) {
        clearViewTimer(activeVideo);
        activeVideo.pause();
        activeVideo.currentTime = 0;
        activeVideo.dataset.userPaused = "false";
      }

      activeVideo = nextVideo;

      feedContainer!.querySelectorAll("video").forEach((video) => {
        if (video !== activeVideo) {
          clearViewTimer(video);
          video.pause();
          video.currentTime = 0;
          video.dataset.userPaused = "false";
        }
      });

      if (activeVideo) {
        const postId = article?.getAttribute("data-post-id");

        if (postId) {
          playActiveVideo(activeVideo);

          if (!activeVideo.paused) {
            startViewTimer(activeVideo, postId);
          }
        }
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
            !video &&
            postId &&
            entry.isIntersecting &&
            entry.intersectionRatio >= 0.1 &&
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
        observer.observe(article);
      });
    }

    observeArticles();

    const mutationObserver = new MutationObserver(() => {
      observeArticles();
    });

    mutationObserver.observe(feedContainer, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();

      viewTimers.forEach((timer) => {
        window.clearTimeout(timer);
      });

      feedContainer!.querySelectorAll("video").forEach((video) => {
        video.pause();
        video.currentTime = 0;
      });

      visibleRatios.clear();
      viewTimers.clear();
      observedArticles.clear();
      markedPosts.clear();
      activeVideo = null;
    };
  }, [containerRef, loading, userId, markAsViewed]);
}
