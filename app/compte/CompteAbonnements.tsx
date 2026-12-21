
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Abonnement = {
  id: string;
  username: string;
  publicationCount: number;
};

export default function CompteAbonnements() {
  const [abonnements, setAbonnements] = useState<Abonnement[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadSubscriptions() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        if (!cancelled) setLoading(false);
        return;
      }

      const { data: follows, error } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", user.id);

      if (error) {
        console.error(error);
        if (!cancelled) setLoading(false);
        return;
      }

      const ids = (follows || []).map((item) => item.following_id);

      if (ids.length === 0) {
        if (!cancelled) {
          setAbonnements([]);
          setLoading(false);
        }
        return;
      }

      const [{ data: profiles }, { data: publications, error: publicationsError }] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("id, username")
            .in("id", ids),

          supabase
            .from("feed_posts")
            .select("user_id")
            .in("user_id", ids),
        ]);

      if (publicationsError) {
        console.error(publicationsError);
      }

      const counts: Record<string, number> = {};

      (publications || []).forEach((publication) => {
        counts[publication.user_id] =
          (counts[publication.user_id] || 0) + 1;
      });

      const result = (profiles || []).map((profile) => ({
        id: profile.id,
        username: profile.username || "Utilisateur",
        publicationCount: counts[profile.id] || 0,
      }));

      if (!cancelled) {
        setAbonnements(result);
        setLoading(false);
      }
    }

    loadSubscriptions();

    return () => {
      cancelled = true;
    };
  }, []);

  async function unfollow(profileId: string) {
    setRemovingId(profileId);

    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setRemovingId(null);
      return;
    }

    const { error } = await supabase
      .from("follows")
      .delete()
      .eq("follower_id", user.id)
      .eq("following_id", profileId);

    if (error) {
      alert("Impossible de vous désabonner : " + error.message);
    } else {
      setAbonnements((previous) =>
        previous.filter((abonnement) => abonnement.id !== profileId)
      );
    }

    setRemovingId(null);
  }

  if (loading) {
    return <p className="message">Chargement des abonnements...</p>;
  }

  return (
    <section className="subscriptions">
      <h2>MES ABONNEMENTS</h2>

      {abonnements.length === 0 ? (
        <p className="message">
          Tu ne suis encore aucun membre.
        </p>
      ) : (
        <div className="creatorList">
          {abonnements.map((abonnement) => (
            <article className="creator" key={abonnement.id}>
              <div className="creatorInfo">
                <Link href={`/profil/${abonnement.id}`}>
                  @{abonnement.username}
                </Link>

                <p>
                  {abonnement.publicationCount} publication
                  {abonnement.publicationCount > 1 ? "s" : ""}
                </p>
              </div>

              <div className="creatorActions">
                <Link
                  className="profileLink"
                  href={`/profil/${abonnement.id}`}
                >
                  VOIR LE PROFIL
                </Link>

                <button
                  type="button"
                  onClick={() => unfollow(abonnement.id)}
                  disabled={removingId === abonnement.id}
                >
                  {removingId === abonnement.id ? "..." : "ABONNÉ"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <style jsx>{`
        .subscriptions {
          width: 100%;
          color: white;
        }

        h2 {
          font-size: 13px;
          letter-spacing: 2px;
          margin-bottom: 28px;
        }

        .message {
          color: #999;
          font-size: 13px;
        }

        .creatorList {
          display: flex;
          flex-direction: column;
        }

        .creator {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding: 20px 0;
          border-bottom: 1px solid #292929;
        }

        .creatorInfo a {
          color: white;
          font-size: 16px;
          font-weight: 700;
          text-decoration: none;
        }

        .creatorInfo a:hover,
        .profileLink:hover {
          color: #e63946;
        }

        .creatorInfo p {
          color: #888;
          font-size: 11px;
          margin-top: 7px;
        }

        .creatorActions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
        }

        .profileLink {
          color: #aaa;
          font: 10px monospace;
          letter-spacing: 1px;
          text-decoration: none;
        }

        button {
          padding: 9px 16px;
          border: 1px solid #555;
          background: transparent;
          color: white;
          font: 10px monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        button:hover {
          border-color: #e63946;
        }

        button:disabled {
          opacity: 0.5;
          cursor: wait;
        }

        @media (max-width: 550px) {
          .creator {
            align-items: flex-start;
            flex-direction: column;
          }
        }
      `}</style>
    </section>
  );
}

