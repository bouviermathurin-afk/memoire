
"use client";

import { useEffect, type RefObject } from "react";

export function usePostWatchTracking(
  containerRef: RefObject<HTMLDivElement | null>,
  loading: boolean,
  userId: string | null,
  markAsViewed: (postId: string) => Promise<void>
) {
  useEffect(() => {
    const currentContainer = containerRef.current;

    if (!currentContainer || loading || !userId) return;

    // Référence non nullable pour éviter l'erreur TypeScript.
    const feedContainer: HTMLDivElement = currentContainer;

    const visibleVideos = new Set<HTMLVideoElement>();
    const observedArticles = new Set<Element>();
    const viewTimers = new Map<HTMLVideoElement, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const article = entry.target as HTMLElement;
          const video = article.querySelector("video");
          const postId = article.dataset.postId;

          if (!postId) return;

          if (entry.isIntersecting) {
            if (!video) {
              void markAsViewed(postId);
              return;
            }

            visibleVideos.add(video);

            video.play().catch((error) => {
              console.error("Lecture vidéo impossible :", error);
            });

            if (!viewTimers.has(video)) {
              const timer = window.setTimeout(() => {
                if (
                  visibleVideos.has(video) &&
                  !video.paused &&
                  !video.ended
                ) {
                  void markAsViewed(postId);
                }

                viewTimers.delete(video);
              }, 2000);

              viewTimers.set(video, timer);
            }
          } else if (video) {
            visibleVideos.delete(video);

            const timer = viewTimers.get(video);

            if (timer !== undefined) {
              window.clearTimeout(timer);
              viewTimers.delete(video);
            }

            video.pause();
            video.currentTime = 0;
          }
        });
      },
      {
        root: feedContainer,
        threshold: 0.1,
      }
    );

    function observeArticles() {
      feedContainer.querySelectorAll(".discoverPost").forEach((article) => {
        if (!observedArticles.has(article)) {
          observedArticles.add(article);
          observer.observe(article);
        }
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

      feedContainer.querySelectorAll("video").forEach((video) => {
        video.pause();
      });

      visibleVideos.clear();
      viewTimers.clear();
      observedArticles.clear();
    };
  }, [containerRef, loading, userId, markAsViewed]);
}
