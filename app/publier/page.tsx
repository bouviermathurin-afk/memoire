
"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Publier() {
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [city, setCity] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const backgroundRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function checkUser() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        window.location.href = "/connexion";
      }
    }

    checkUser();
  }, []);

  useEffect(() => {
    const updateBackground = () => {
      if (!backgroundRef.current) return;

      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;

      const progress =
        maxScroll > 0 ? window.scrollY / maxScroll : 0;

      backgroundRef.current.style.backgroundPosition =
        `center top, center ${progress * 100}%`;
    };

    window.addEventListener("scroll", updateBackground, {
      passive: true,
    });

    updateBackground();

    return () => {
      window.removeEventListener("scroll", updateBackground);
    };
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    if (!file) {
      setMsg("Veuillez sélectionner une photo ou une vidéo.");
      return;
    }

    if (!eventDate || !city.trim()) {
      setMsg("Veuillez renseigner la date et le lieu.");
      return;
    }

    setLoading(true);
    setMsg("Envoi et analyse en cours…");

    try {
      const formData = new FormData();

      formData.append("file", file);
      formData.append("caption", caption);
      formData.append("city", city.trim());
      formData.append("eventDate", eventDate);

      const response = await fetch("/api/moderation", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        setMsg(result.message || result.error || "Une erreur est survenue.");
        return;
      }

      if (result.status === "approved") {
        setMsg("Publication validée et publiée.");
      } else if (result.status === "review") {
        setMsg(
          "Publication reçue. Elle est en attente de vérification humaine."
        );
      } else if (result.status === "rejected") {
        setMsg(
          "Publication refusée : ce contenu ne correspond pas au sujet de MÉMOIRE."
        );
        return;
      } else {
        setMsg("Réponse inattendue du serveur.");
        return;
      }

      setFile(null);
      setCaption("");
      setCity("");
      setEventDate("");

      e.currentTarget.reset();
    } catch (error) {
      console.error("Erreur publication :", error);
      setMsg("Impossible de contacter le serveur. Réessayez.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ minHeight: "100vh", position: "relative" }}>
      <div
        ref={backgroundRef}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          backgroundImage: `
            linear-gradient(
              rgba(0,0,0,0.62),
              rgba(0,0,0,0.72)
            ),
            url("/fond-publier.jpg")
          `,
          backgroundSize: "100% 100%, cover",
          backgroundPosition: "center top, center top",
          backgroundRepeat: "no-repeat",
        }}
      />

      <div style={{ position: "relative", zIndex: 1 }}>
        <header className="top">
          <a className="brand" href="/">
            MÉMOIRE<span>.</span>
          </a>

          <nav>
            <a href="/">ACCUEIL</a>
            <a href="/galerie">GALERIE</a>
            <a href="/decouvrir">DÉCOUVRIR</a>
            <a href="/publier" className="active">
              PUBLIER
            </a>
            <a href="/compte">MON COMPTE</a>
          </nav>
        </header>

        <section className="intro">
          <p className="eyebrow">CONTRIBUER AUX ARCHIVES</p>

          <h1>Publier.</h1>

          <p className="muted">
            Partagez vos photos et vidéos des manifestations.
          </p>
        </section>

        <section
          style={{
            maxWidth: "650px",
            margin: "0 auto",
            padding: "55px 24px 90px",
          }}
        >
          <form
            onSubmit={submit}
            style={{
              display: "grid",
              gap: "18px",
            }}
          >
            <label className="eyebrow">
              PHOTO OU VIDÉO
            </label>

            <input
              type="file"
              accept="image/*,video/*"
              required
              disabled={loading}
              onChange={(e) =>
                setFile(e.target.files?.[0] || null)
              }
              style={{
                width: "100%",
                padding: "18px",
                background: "#141414",
                border: "1px solid #292929",
                color: "white",
              }}
            />

            <label className="eyebrow">
              DATE
            </label>

            <input
              type="date"
              required
              disabled={loading}
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              style={{
                width: "100%",
                padding: "15px",
                background: "#141414",
                border: "1px solid #292929",
                color: "white",
                font: "13px Manrope, Arial, sans-serif",
                colorScheme: "dark",
              }}
            />

            <label className="eyebrow">
              LIEU
            </label>

            <input
              placeholder="Ville"
              required
              disabled={loading}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              style={{
                width: "100%",
                padding: "15px",
                background: "#141414",
                border: "1px solid #292929",
                color: "white",
                font: "13px Manrope, Arial, sans-serif",
              }}
            />

            <label className="eyebrow">
              LÉGENDE
            </label>

            <textarea
              placeholder="Ajoutez une légende (facultatif)"
              disabled={loading}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              style={{
                width: "100%",
                minHeight: "130px",
                padding: "15px",
                background: "#141414",
                border: "1px solid #292929",
                color: "white",
                fontFamily: "Manrope, Arial, sans-serif",
              }}
            />

            <button
              className="button"
              type="submit"
              disabled={loading}
              style={{
                opacity: loading ? 0.6 : 1,
                cursor: loading ? "wait" : "pointer",
              }}
            >
              {loading
                ? "ANALYSE EN COURS…"
                : "ENVOYER LA PUBLICATION"}
            </button>
          </form>

          <p className="notice" aria-live="polite">
            {msg}
          </p>
        </section>

        <footer
          style={{
            background: "#000",
            position: "relative",
            zIndex: 2,
            padding: "35px 6vw",
            color: "white",
          }}
        >
          MÉMOIRE.
          <span>Documenter. Archiver. Transmettre.</span>
        </footer>
      </div>
    </main>
  );
}
