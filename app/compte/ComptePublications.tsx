"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Forum = {
  id: string;
  name: string;
  description: string;
  created_at: string;
  created_by: string;
};

export default function ComptePublications() {
  const [forums, setForums] = useState<Forum[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadForums() {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (cancelled) return;

      if (authError || !user) {
        window.location.href = "/connexion";
        return;
      }

      const [
        { data: createdForums, error: createdError },
        { data: memberships, error: membershipError },
      ] = await Promise.all([
        supabase
          .from("forums")
          .select("id,name,description,created_at,created_by")
          .eq("created_by", user.id)
          .order("created_at", { ascending: false }),

        supabase
          .from("forum_members")
          .select("forum_id")
          .eq("user_id", user.id),
      ]);

      if (cancelled) return;

      if (createdError || membershipError) {
        setMessage(
          "Impossible de charger tes forums. " +
            (createdError?.message || membershipError?.message || "")
        );
        setLoading(false);
        return;
      }

      const createdIds = new Set(
        (createdForums || []).map((forum) => forum.id)
      );

      const joinedIds = (memberships || [])
        .map((membership) => membership.forum_id)
        .filter((id) => !createdIds.has(id));

      let joinedForums: Forum[] = [];

      if (joinedIds.length > 0) {
        const { data, error: joinedError } = await supabase
          .from("forums")
          .select("id,name,description,created_at,created_by")
          .in("id", joinedIds);

        if (cancelled) return;

        if (joinedError) {
          setMessage(
            "Impossible de charger les forums que tu as rejoints. " +
              joinedError.message
          );
          setLoading(false);
          return;
        }

        joinedForums = (data || []) as Forum[];
      }

      const allForums = [
        ...((createdForums || []) as Forum[]),
        ...joinedForums,
      ].sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      );

      setForums(allForums);
      setLoading(false);
    }

    loadForums();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="myPublications">
      <div className="publicationHeading">
        <h2>MES FORUMS</h2>
        <span>{forums.length}</span>
      </div>

      {message && <p className="publicationMessage">{message}</p>}

      {loading ? (
        <p className="muted">Chargement...</p>
      ) : forums.length === 0 ? (
        <div className="publicationEmpty">
          <p>Tu ne fais encore partie d'aucun forum.</p>

          <div className="emptyActions">
            <Link href="/discussions">DÉCOUVRIR LES FORUMS</Link>
            <Link href="/discussions/nouveau-forum">CRÉER UN FORUM</Link>
          </div>
        </div>
      ) : (
        <div className="publicationList">
          {forums.map((forum) => (
            <Link
              key={forum.id}
              href={`/discussions/forum/${forum.id}`}
              className="publicationCard"
            >
              <div className="publicationMeta">
                <span className="publicationType">
                  {forum.created_by === forum.created_by &&
                  forum.created_by
                    ? "FORUM"
                    : "FORUM"}
                </span>

                <time>
                  {new Date(forum.created_at).toLocaleDateString("fr-FR")}
                </time>
              </div>

              <h3>{forum.name}</h3>

              <p className="publicationContent">
                {forum.description || "Aucune description."}
              </p>

              <span className="publicationLink">
                OUVRIR LE FORUM →
              </span>
            </Link>
          ))}
        </div>
      )}

      <style jsx>{`
        .myPublications {
          padding: 30px 6vw 90px;
        }

        .publicationHeading {
          display: flex;
          align-items: center;
          gap: 12px;
          border-bottom: 1px solid #333;
          margin-bottom: 25px;
          padding-bottom: 15px;
        }

        .publicationHeading h2 {
          margin: 0;
          color: white;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        .publicationHeading span {
          color: #777;
          font: 10px 'DM Mono', monospace;
        }

        .publicationMessage {
          color: #ddd;
          font-size: 13px;
          line-height: 1.6;
        }

        .publicationEmpty {
          padding: 45px 25px;
          border: 1px solid #292929;
          text-align: center;
        }

        .publicationEmpty p {
          color: #888;
          font-size: 14px;
          margin-bottom: 22px;
        }

        .emptyActions {
          display: flex;
          justify-content: center;
          gap: 25px;
          flex-wrap: wrap;
        }

        .emptyActions a {
          color: #e43b36;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
          text-decoration: none;
        }

        .publicationList {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .publicationCard {
          display: block;
          padding: 24px;
          border: 1px solid #292929;
          background: #111;
          color: white;
          text-decoration: none;
          transition: border-color 0.2s ease;
        }

        .publicationCard:hover {
          border-color: #e43b36;
        }

        .publicationMeta {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          color: #888;
          font: 10px 'DM Mono', monospace;
        }

        .publicationType {
          color: #e43b36;
          letter-spacing: 1px;
        }

        .publicationCard h3 {
          margin: 18px 0 10px;
          font-size: 20px;
          font-weight: 600;
        }

        .publicationContent {
          color: #aaa;
          font-size: 13px;
          line-height: 1.8;
          white-space: pre-wrap;
        }

        .publicationLink {
          display: inline-block;
          margin-top: 15px;
          color: #e43b36;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        @media (max-width: 600px) {
          .myPublications {
            padding: 20px 0 60px;
          }

          .publicationCard {
            padding: 18px;
          }

          .publicationCard h3 {
            font-size: 17px;
          }
        }
      `}</style>
    </section>
  );
}
