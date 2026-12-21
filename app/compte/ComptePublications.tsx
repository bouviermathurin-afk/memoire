
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Publication = {
  id: string;
  content: string;
  created_at: string;
};

type Forum = {
  id: string;
  name: string;
  description: string;
  created_at: string;
};

type ElementCompte =
  | {
      type: "publication";
      id: string;
      content: string;
      created_at: string;
    }
  | {
      type: "forum";
      id: string;
      name: string;
      description: string;
      created_at: string;
    };

export default function ComptePublications() {
  const [elements, setElements] = useState<ElementCompte[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadContent() {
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
        { data: publications, error: publicationsError },
        { data: forums, error: forumsError },
      ] = await Promise.all([
        supabase
          .from("feed_posts")
          .select("id,content,created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),

        supabase
          .from("forums")
          .select("id,name,description,created_at")
          .eq("created_by", user.id)
          .order("created_at", { ascending: false }),
      ]);

      if (cancelled) return;

      if (publicationsError || forumsError) {
        setMessage(
          "Impossible de charger tes publications. " +
            (publicationsError?.message || forumsError?.message || "")
        );
        setLoading(false);
        return;
      }

      const publicationItems: ElementCompte[] = (
        (publications || []) as Publication[]
      ).map((publication) => ({
        type: "publication",
        id: publication.id,
        content: publication.content,
        created_at: publication.created_at,
      }));

      const forumItems: ElementCompte[] = ((forums || []) as Forum[]).map(
        (forum) => ({
          type: "forum",
          id: forum.id,
          name: forum.name,
          description: forum.description,
          created_at: forum.created_at,
        })
      );

      const allItems = [...publicationItems, ...forumItems].sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      );

      setElements(allItems);
      setLoading(false);
    }

    loadContent();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="myPublications">
      <div className="publicationHeading">
        <h2>MES PUBLICATIONS</h2>
        <span>{elements.length}</span>
      </div>

      {message && <p className="publicationMessage">{message}</p>}

      {loading ? (
        <p className="muted">Chargement...</p>
      ) : elements.length === 0 ? (
        <div className="publicationEmpty">
          <p>Tu n'as pas encore publié de message ni créé de forum.</p>

          <div className="emptyActions">
            <Link href="/fil/nouveau">ÉCRIRE UN MESSAGE</Link>
            <Link href="/discussions/nouveau-forum">CRÉER UN FORUM</Link>
          </div>
        </div>
      ) : (
        <div className="publicationList">
          {elements.map((element) => (
            <Link
              key={`${element.type}-${element.id}`}
              href={
                element.type === "publication"
                  ? "/fil"
                  : `/discussions/forum/${element.id}`
              }
              className="publicationCard"
            >
              <div className="publicationMeta">
                <span className="publicationType">
                  {element.type === "publication" ? "FIL" : "FORUM CRÉÉ"}
                </span>

                <time>
                  {new Date(element.created_at).toLocaleDateString("fr-FR")}
                </time>
              </div>

              {element.type === "publication" ? (
                <>
                  <p className="publicationContent">
                    {element.content.length > 260
                      ? element.content.slice(0, 260) + "…"
                      : element.content}
                  </p>

                  <span className="publicationLink">
                    RETROUVER DANS LE FIL →
                  </span>
                </>
              ) : (
                <>
                  <h3>{element.name}</h3>

                  <p className="publicationContent">
                    {element.description || "Aucune description."}
                  </p>

                  <span className="publicationLink">
                    OUVRIR LE FORUM →
                  </span>
                </>
              )}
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
