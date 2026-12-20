
"use client";

import { useEffect } from "react";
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
};

export function usePostWatchTracking(
  containerRef: React.RefObject<HTMLDivElement | null>,
  loading: boolean,
  userId: string | null,
  markAsViewed: (postId: string) => Promise<void>
) {
  useEffect(() => {
    const container = containerRef.current;

    if (!container || loading || !userId) return;

    const supabase = createClient();
    const sessions = new Map<HTMLVideoElement, WatchSession>();

    async function flushSession(
      video: HTMLVideoElement,
      postId: string,
      session: WatchSession
    ) {
      if (
        !session.loaded ||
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
        if (session.sessionSeconds >= 5) {
          void flushSession(video, postId, session);
        }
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
        };

        sessions.set(video, session);

        const { data, error } = await supabase
          .from("post_watch_stats")
          .select("watch_seconds, completed")
          .eq("post_id", postId)
          .eq("user_id", userId)
          .maybeSingle();

        if (error) {
          console.error("Erreur de lecture du visionnage :", error);
        } else {
          session.baseSeconds = data?.watch_seconds || 0;
          session.completed = data?.completed || false;
        }

        session.loaded = true;
        session.loading = false;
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

    const onEnded = (event: Event) => {
      const video = event.currentTarget as HTMLVideoElement;
      const article = video.closest(".discoverPost") as HTMLElement | null;
      const postId = article?.dataset.postId;
      const session = sessions.get(video);

      if (!postId || !session) return;

      session.completed = true;
      void flushSession(video, postId, session);
    };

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

            void prepareSession(video, postId).then((session) => {
              if (!entry.isIntersecting) return;

              video.play().then(() => {
                if (session.viewTimer === null) {
                  session.viewTimer = window.setTimeout(() => {
                    if (!video.paused && !video.ended) {
                      void markAsViewed(postId);
                    }

                    session.viewTimer = null;
                  }, 2000);
                }

                if (session.timer === null) {
                  session.timer = window.setInterval(() => {
                    if (!video.paused && !video.ended) {
                      session.sessionSeconds += 1;

                      if (session.sessionSeconds >= 5) {
                        void flushSession(video, postId, session);
                      }
                    }
                  }, 1000);
                }
              }).catch(() => {});
            });
          } else {
            if (video) {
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

    container.querySelectorAll(".discoverPost").forEach((article) => {
      observer.observe(article);
    });

    const videos = Array.from(
      container.querySelectorAll("video")
    );

    videos.forEach((video) => {
      video.addEventListener("ended", onEnded);
    });

    return () => {
      observer.disconnect();

      videos.forEach((video) => {
        video.removeEventListener("ended", onEnded);

        const article = video.closest(".discoverPost") as HTMLElement | null;
        const postId = article?.dataset.postId;
        const session = sessions.get(video);

        if (session) {
          if (session.timer !== null) {
            window.clearInterval(session.timer);
          }

          if (session.viewTimer !== null) {
            window.clearTimeout(session.viewTimer);
          }

          if (postId) {
            void flushSession(video, postId, session);
          }
        }
      });
    };
  }, [containerRef, loading, userId, markAsViewed]);
}
