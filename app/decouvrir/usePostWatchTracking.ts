
"use client";

import { useEffect, type RefObject } from "react";
import { createClient } from "@/lib/supabase/client";

type WatchSession = {
  baseSeconds: number;
  sessionSeconds: number;
  loaded: boolean;
  loading: boolean;
  flushing: boolean;
  completed: boolean;
  timer: number | null;
  viewTimer: number | null;
  loadPromise: Promise<void> | null;
};

export function usePostWatchTracking(
  containerRef: RefObject<HTMLDivElement | null>,
  loading: boolean,
  userId: string | null,
  markAsViewed: (postId: string) => Promise<void>
) {
  useEffect(() => {
    const container = containerRef.current;

    if (!container || loading || !userId) return;

    const supabase = createClient();
    const sessions = new Map<HTMLVideoElement, WatchSession>();
    const visibleVideos = new Set<HTMLVideoElement>();

    let observer: IntersectionObserver;

    async function flushSession(
      video: HTMLVideoElement,
      postId: string,
      session: WatchSession
    ) {
      if (
        !session.loaded ||
        session.loading ||
        session.flushing ||
        (session.sessionSeconds <= 0 && !session.completed)
      ) {
        return;
      }

      session.flushing = true;

      const secondsToSave = session.sessionSeconds;
      const totalSeconds = session.baseSeconds + secondsToSave;

      const { error } = await supabase
        .from("post_watch_stats")
        .upsert(
          {
            post_id: postId,
            user_id: userId,
            watch_seconds: totalSeconds,
            completed: session.completed,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "post_id,user_id" }
        );

      if (error) {
        console.error("Erreur de sauvegarde du visionnage :", error);
      } else {
        session.baseSeconds = totalSeconds;
        session.sessionSeconds = Math.max(
          0,
          session.sessionSeconds - secondsToSave
        );
      }

      session.flushing = false;

      if (session.sessionSeconds > 0 || session.completed) {
        void flushSession(video, postId, session);
      }
    }

    async function prepareSession(
      video: HTMLVideoElement,
      postId: string
    ) {
      let session = sessions.get(video);

      if (!session) {
        session = {
          baseSeconds: 0,
          sessionSeconds: 0,
          loaded: false,
          loading: true,
          flushing: false,
          completed: false,
          timer: null,
          viewTimer: null,
          loadPromise: null,
        };

        sessions.set(video, session);

        session.loadPromise = (async () => {
          const { data, error } = await supabase
            .from("post_watch_stats")
            .select("watch_seconds, completed")
            .eq("post_id", postId)
            .eq("user_id", userId)
            .maybeSingle();

          if (error) {
            console.error("Erreur de lecture du visionnage :", error);
          } else {
            session!.baseSeconds = data?.watch_seconds || 0;
            session!.completed = data?.completed || false;
          }

          session!.loaded = true;
          session!.loading = false;
        })();
      }

      if (session.loadPromise) {
        await session.loadPromise;
      }

      return session;
    }

    function stopSession(
      video: HTMLVideoElement,
      postId: string,
      session: WatchSession
    ) {
      if (session.timer !== null) {
        window.clearInterval(session.timer);
        session.timer = null;
      }

      if (session.viewTimer !== null) {
        window.clearTimeout(session.viewTimer);
        session.viewTimer = null;
      }

      void flushSession(video, postId, session);
    }

    function onEnded(event: Event) {
      const video = event.currentTarget as HTMLVideoElement;
      const article = video.closest(".discoverPost") as HTMLElement | null;
      const postId = article?.dataset.postId;
      const session = sessions.get(video);

      if (!postId || !session) return;

      session.completed = true;
      void flushSession(video, postId, session);
    }

    function observeArticles() {
      container.querySelectorAll(".discoverPost").forEach((article) => {
        if (!article.hasAttribute("data-watch-observed")) {
          article.setAttribute("data-watch-observed", "true");
          observer.observe(article);
        }
      });
    }

    observer = new IntersectionObserver(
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

            video.addEventListener("ended", onEnded);

            void prepareSession(video, postId).then((session) => {
              if (!visibleVideos.has(video)) return;

              video.play().then(() => {
                if (session.viewTimer === null) {
                  session.viewTimer = window.setTimeout(() => {
                    if (
                      visibleVideos.has(video) &&
                      !video.paused &&
                      !video.ended
                    ) {
                      void markAsViewed(postId);
                    }

                    session.viewTimer = null;
                  }, 2000);
                }

                if (session.timer === null) {
                  session.timer = window.setInterval(() => {
                    if (
                      visibleVideos.has(video) &&
                      !video.paused &&
                      !video.ended &&
                      video.readyState >= 3
                    ) {
                      session.sessionSeconds += 1;

                      if (session.sessionSeconds >= 5) {
                        void flushSession(video, postId, session);
                      }
                    }
                  }, 1000);
                }
              }).catch((error) => {
                console.error("Lecture vidéo impossible :", error);
              });
            });
          } else {
            if (video) {
              visibleVideos.delete(video);

              const session = sessions.get(video);

              if (session) {
                stopSession(video, postId, session);
              }

              video.pause();
              video.currentTime = 0;
            }
          }
        });
      },
      {
        root: container,
        threshold: 0.1,
      }
    );

    observeArticles();

    const mutationObserver = new MutationObserver(() => {
      observeArticles();

      container.querySelectorAll("video").forEach((video) => {
        video.addEventListener("ended", onEnded);
      });
    });

    mutationObserver.observe(container, {
      childList: true,
      subtree: true,
    });

    container.querySelectorAll("video").forEach((video) => {
      video.addEventListener("ended", onEnded);
    });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();

      container.querySelectorAll("video").forEach((video) => {
        video.removeEventListener("ended", onEnded);
      });

      sessions.forEach((session, video) => {
        if (session.timer !== null) {
          window.clearInterval(session.timer);
        }

        if (session.viewTimer !== null) {
          window.clearTimeout(session.viewTimer);
        }

        const article = video.closest(".discoverPost") as HTMLElement | null;
        const postId = article?.dataset.postId;

        if (postId) {
          void flushSession(video, postId, session);
        }
      });
    };
  }, [containerRef, loading, userId, markAsViewed]);
}
