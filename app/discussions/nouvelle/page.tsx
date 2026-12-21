
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const categories = [
  { name: "Manifestations", slug: "manifestations" },
  { name: "Mouvements sociaux", slug: "mouvements-sociaux" },
  { name: "Témoignages", slug: "temoignages" },
  { name: "Débats", slug: "debats" },
  { name: "Actualités", slug: "actualites" },
];

export default function NouvelleDiscussionPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("manifestations");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function publishDiscussion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const cleanTitle = title.trim();
    const cleanContent = content.trim();

    if (cleanTitle.length < 5 || cleanTitle.length > 180) {
      setError("Le titre doit contenir entre 5 et 180 caractères.");
      return;
    }

    if (!cleanContent || cleanContent.length > 10000) {
      setError("Le texte doit contenir entre 1 et 10 000 caractères.");
      return;
    }

    setLoading(true);

    const supabase = createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setError("Connectez-vous pour publier une discussion.");
      setLoading(false);
      return;
    }

    const { data: discussion, error: insertError } = await supabase
      .from("discussions")
      .insert({
        user_id: user.id,
        title: cleanTitle,
        content: cleanContent,
        category,
      })
      .select("id")
      .single();

    if (insertError || !discussion) {
      setError(
        insertError?.message || "Impossible de publier la discussion."
      );
      setLoading(false);
      return;
    }

    const hashtagNames = [
      ...new Set(
        (cleanTitle + " " + cleanContent).match(/#[a-zA-Z0-9_]{1,50}/g) || []
      ),
    ].map((tag) => tag.slice(1).toLowerCase());

    if (hashtagNames.length > 0) {
      const { data: existingTags, error: tagsError } = await supabase
        .from("hashtags")
        .select("id,name")
        .in("name", hashtagNames);

      if (tagsError) {
        setError("Discussion publiée, mais les hashtags n'ont pas pu être associés.");
        setLoading(false);
        router.push(`/discussions/${discussion.id}`);
        return;
      }

      const existingNames = new Set(
        (existingTags || []).map((tag) => tag.name)
      );

      const missingTags = hashtagNames
        .filter((name) => !existingNames.has(name))
        .map((name) => ({ name }));

      let allTags = existingTags || [];

      if (missingTags.length > 0) {
        const { data: createdTags, error: createTagsError } = await supabase
          .from("hashtags")
          .insert(missingTags)
          .select("id,name");

        if (createTagsError) {
          const { data: refreshedTags } = await supabase
            .from("hashtags")
            .select("id,name")
            .in("name", hashtagNames);

          allTags = refreshedTags || allTags;
        } else {
          allTags = [...allTags, ...(createdTags || [])];
        }
      }

      const associations = allTags.map((tag) => ({
        discussion_id: discussion.id,
        hashtag_id: tag.id,
      }));

      if (associations.length > 0) {
        const { error: associationError } = await supabase
          .from("discussion_hashtags")
          .insert(associations);

        if (associationError) {
          setError("Discussion publiée, mais certains hashtags n'ont pas été associés.");
          setLoading(false);
          router.push(`/discussions/${discussion.id}`);
          return;
        }
      }
    }

    router.push(`/discussions/${discussion.id}`);
    router.refresh();
  }

  return (
    <main className="newDiscussionPage">
      <header className="top">
        <Link className="brand" href="/">
          TRIBUNE<span>.</span>
        </Link>

        <nav>
          <Link href="/">ACCUEIL</Link>
          <Link href="/discussions">DISCUSSIONS</Link>
          <Link href="/hashtags">HASHTAGS</Link>
          <Link href="/compte">MON COMPTE</Link>
        </nav>
      </header>

      <section className="newDiscussionContainer">
        <p className="eyebrow">PARTICIPER AUX ÉCHANGES</p>
        <h1>Nouvelle discussion<span>.</span></h1>
        <p className="introText">
          Une expérience, une revendication, une question ou une analyse :
          ouvre le débat.
        </p>

        <form onSubmit={publishDiscussion}>
          <label htmlFor="category">CATÉGORIE</label>
          <select
            id="category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            disabled={loading}
          >
            {categories.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>

          <label htmlFor="title">TITRE</label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Quel est le sujet de votre discussion ?"
            maxLength={180}
            required
            disabled={loading}
          />
          <div className="counter">{title.length}/180</div>

          <label htmlFor="content">VOTRE TEXTE</label>
          <textarea
            id="content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Exprimez votre point de vue, partagez votre expérience ou lancez une réflexion..."
            maxLength={10000}
            rows={12}
            required
            disabled={loading}
          />
          <div className="counter">{content.length}/10000</div>

          <p className="hashtagHelp">
            Pour ajouter des hashtags, écrivez-les directement dans votre texte,
            par exemple : #mobilisation #justiceSociale
          </p>

          {error && <p className="formError">{error}</p>}

          <div className="formActions">
            <Link href="/discussions">ANNULER</Link>
            <button type="submit" disabled={loading}>
              {loading ? "PUBLICATION..." : "PUBLIER LA DISCUSSION"}
            </button>
          </div>
        </form>
      </section>

      <footer>TRIBUNE.</footer>

      <style jsx>{`
        .newDiscussionPage {
          min-height: 100vh;
          background: #090909;
          color: white;
        }

        .top {
          min-height: 72px;
          padding: 0 6vw;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 20px;
          border-bottom: 1px solid #292929;
        }

        .brand {
          color: white;
          text-decoration: none;
          font-size: 25px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .brand span,
        h1 span {
          color: #e43b36;
        }

        nav {
          display: flex;
          flex-wrap: wrap;
          gap: 22px;
        }

        nav a {
          color: #999;
          text-decoration: none;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        nav a:hover {
          color: white;
        }

        .newDiscussionContainer {
          max-width: 760px;
          margin: auto;
          padding: 65px 25px 90px;
        }

        .eyebrow {
          color: #e43b36;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 2px;
        }

        h1 {
          margin: 18px 0;
          font-size: clamp(38px, 7vw, 65px);
          letter-spacing: -3px;
          line-height: 1.1;
        }

        .introText {
          color: #999;
          line-height: 1.8;
          margin-bottom: 40px;
        }

        form {
          display: flex;
          flex-direction: column;
        }

        label {
          margin: 24px 0 10px;
          color: #ccc;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 1px;
        }

        input,
        textarea,
        select {
          width: 100%;
          box-sizing: border-box;
          padding: 15px;
          background: #141414;
          border: 1px solid #333;
          border-radius: 0;
          color: white;
          font: 14px Manrope, sans-serif;
          outline: none;
        }

        input:focus,
        textarea:focus,
        select:focus {
          border-color: #e43b36;
        }

        textarea {
          resize: vertical;
          min-height: 220px;
          line-height: 1.8;
        }

        select option {
          background: #141414;
          color: white;
        }

        .counter {
          margin-top: 7px;
          color: #777;
          text-align: right;
          font: 10px 'DM Mono', monospace;
        }

        .hashtagHelp {
          color: #888;
          font-size: 12px;
          line-height: 1.7;
          margin-top: 15px;
        }

        .formError {
          padding: 13px;
          margin-top: 20px;
          color: #ff7777;
          background: #241313;
          border: 1px solid #5b2929;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .formActions {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
          margin-top: 35px;
        }

        .formActions a {
          color: #999;
          text-decoration: none;
          font: 11px 'DM Mono', monospace;
        }

        .formActions button {
          padding: 15px 20px;
          border: 0;
          background: #e43b36;
          color: white;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .formActions button:disabled {
          opacity: .5;
          cursor: wait;
        }

        footer {
          padding: 30px 6vw;
          border-top: 1px solid #292929;
          color: #777;
          font: 11px 'DM Mono', monospace;
        }

        @media (max-width: 650px) {
          .top {
            padding: 18px 20px;
            align-items: flex-start;
            flex-direction: column;
          }

          nav {
            gap: 14px;
          }

          .newDiscussionContainer {
            padding: 45px 20px 65px;
          }

          .formActions {
            align-items: stretch;
            flex-direction: column-reverse;
          }

          .formActions button {
            width: 100%;
          }
        }
      `}</style>
    </main>
  );
}
