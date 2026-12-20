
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

    const videoListeners = new Map<
      HTMLVideoElement,
      {
        playing: () => void;
        pause: () => void;
      }
    >();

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
        activeVideo !== video ||
        video.paused ||
        video.ended ||
        markedPosts.has(postId) ||
        viewTimers.has(video)
      ) {
        return;
      }

      const timer = window.setTimeout(() => {
        if (
          activeVideo === video &&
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

    function observeVideo(
      video: HTMLVideoElement,
      postId: string
    ) {
      if (videoListeners.has(video)) return;

      const playing = () => {
        startViewTimer(video, postId);
      };

      const pause = () => {
        clearViewTimer(video);
      };

      video.addEventListener("playing", playing);
      video.addEventListener("pause", pause);

      videoListeners.set(video, { playing, pause });
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const article = entry.target as HTMLElement;
          const postId = article.dataset.postId;

          visibleRatios.set(
            article,
            entry.isIntersecting ? entry.intersectionRatio : 0
          );

          if (
            postId &&
            !article.querySelector("video") &&
            entry.isIntersecting &&
            entry.intersectionRatio >= 0.1 &&
            !markedPosts.has(postId)
          ) {
            markedPosts.add(postId);
            void markAsViewed(postId);
          }
        });

        let mostVisibleArticle: Element | null = null;
        let highestRatio = 0.1;

        visibleRatios.forEach((ratio, article) => {
          if (ratio > highestRatio) {
            highestRatio = ratio;
            mostVisibleArticle = article;
          }
        });

        const activeArticle = mostVisibleArticle as HTMLElement | null;
        const selectedVideo =
          activeArticle?.querySelector("video") || null;

        if (activeVideo && activeVideo !== selectedVideo) {
          clearViewTimer(activeVideo);
        }

        feedContainer.querySelectorAll("video").forEach((video) => {
          if (video !== selectedVideo) {
            if (!video.paused) {
              video.pause();
            }

            if (video.currentTime !== 0) {
              video.currentTime = 0;
            }

            video.dataset.userPaused = "false";
          }
        });

        activeVideo = selectedVideo;

        if (
          selectedVideo &&
          selectedVideo.dataset.userPaused !== "true" &&
          selectedVideo.paused
        ) {
          selectedVideo.play().catch((error) => {
            console.error("Lecture vidéo impossible :", error);
          });
        }
      },
      {
        root: feedContainer,
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
      }
    );

    function observeArticles() {
      feedContainer!.querySelectorAll(".discoverPost").forEach((article) => {
        if (observedArticles.has(article)) return;

        observedArticles.add(article);
        visibleRatios.set(article, 0);

        const element = article as HTMLElement;
        const postId = element.dataset.postId;
        const video = element.querySelector("video");

        if (video && postId) {
          observeVideo(video, postId);
        }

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

      videoListeners.forEach((listeners, video) => {
        video.removeEventListener("playing", listeners.playing);
        video.removeEventListener("pause", listeners.pause);
        video.pause();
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
