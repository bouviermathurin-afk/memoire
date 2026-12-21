
"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const licenses = [
  { value: "all-rights-reserved", label: "Tous droits réservés" },
  { value: "CC BY", label: "CC BY — Attribution" },
  { value: "CC BY-SA", label: "CC BY-SA — Attribution - Partage dans les mêmes conditions" },
  { value: "CC BY-ND", label: "CC BY-ND — Attribution - Pas de modification" },
  { value: "CC BY-NC", label: "CC BY-NC — Attribution - Pas d'utilisation commerciale" },
  { value: "CC BY-NC-SA", label: "CC BY-NC-SA — Attribution - Pas d'utilisation commerciale - Partage dans les mêmes conditions" },
  { value: "CC BY-NC-ND", label: "CC BY-NC-ND — Attribution - Pas d'utilisation commerciale - Pas de modification" },
  { value: "CC0", label: "CC0 — Mise à disposition dans le domaine public" },
];

export default function Publier() {
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [city, setCity] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [ccLicense, setCcLicense] = useState("all-rights-reserved");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const backgroundRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function checkUser() {
      const s = createClient();
      const { data: { user } } = await s.auth.getUser();

      if (!user) window.location.href = "/connexion";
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

    return () => window.removeEventListener("scroll", updateBackground);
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
    setMsg("Envoi de votre publication…");

    const s = createClient();
    let uploadedPath: string | null = null;

    try {
      const {
        data: { user },
        error: authError,
      } = await s.auth.getUser();

      if (authError || !user) {
        window.location.href = "/connexion";
        return;
      }

      const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

      const upload = await s.storage
        .from("archives")
        .upload(path, file, {
          upsert: false,
          contentType: file.type,
        });

      if (upload.error) {
        throw new Error(`Erreur de stockage : ${upload.error.message}`);
      }

      uploadedPath = path;

      const { data: { publicUrl } } = s.storage
        .from("archives")
        .getPublicUrl(path);

      const { error: insertError } = await s
        .from("posts")
        .insert({
          user_id: user.id,
          media_url: publicUrl,
          media_type: file.type.startsWith("video/") ? "video" : "image",
          caption: caption.trim() || null,
          city: city.trim(),
          event_date: eventDate,
          cc_license: ccLicense,
          published: true,
          moderation_status: "approved",
          moderation_reason: "Publication directe, sans modération automatique.",
        });

      if (insertError) {
        await s.storage.from("archives").remove([path]);
        uploadedPath = null;
        throw new Error(`Erreur d'enregistrement : ${insertError.message}`);
      }

      uploadedPath = null;

      setMsg("Publication envoyée avec succès !");
      setFile(null);
      setCaption("");
      setCity("");
      setEventDate("");
      setCcLicense("all-rights-reserved");

      const input = document.getElementById("media-file") as HTMLInputElement | null;
      if (input) input.value = "";

    } catch (error) {
      console.error("Erreur publication :", error);

      setMsg(
        error instanceof Error
          ? error.message
          : "Impossible d'envoyer la publication."
      );

      if (uploadedPath) {
        await s.storage.from("archives").remove([uploadedPath]);
      }
    } finally {
      setLoading(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "15px",
    background: "#141414",
    border: "1px solid #292929",
    color: "white",
    font: "13px Manrope, Arial, sans-serif",
  };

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
            linear-gradient(rgba(0,0,0,0.62), rgba(0,0,0,0.72)),
            url("/fond-publier.jpg")
          `,
          backgroundSize: "100% 100%, cover",
          backgroundPosition: "center top, center top",
          backgroundRepeat: "no-repeat",
        }}
      />

      <div style={{ position: "relative", zIndex: 1 }}>
        <header className="top">
          <a className="brand" href="/">MÉMOIRE<span>.</span></a>
          <nav>
            <a href="/">ACCUEIL</a>
            <a href="/galerie">GALERIE</a>
            <a href="/decouvrir">DÉCOUVRIR</a>
            <a href="/publier" className="active">PUBLIER</a>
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
          <form onSubmit={submit} style={{ display: "grid", gap: "18px" }}>
            <label className="eyebrow" htmlFor="media-file">PHOTO OU VIDÉO</label>
            <input
              id="media-file"
              type="file"
              accept="image/*,video/*"
              required
              disabled={loading}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              style={{
                ...inputStyle,
                padding: "18px",
              }}
            />

            <label className="eyebrow" htmlFor="event-date">DATE</label>
            <input
              id="event-date"
              type="date"
              required
              disabled={loading}
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              style={{ ...inputStyle, colorScheme: "dark" }}
            />

            <label className="eyebrow" htmlFor="city">LIEU</label>
            <input
              id="city"
              placeholder="Ville"
              required
              disabled={loading}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              style={inputStyle}
            />

            <label className="eyebrow" htmlFor="cc-license">
              DROITS D'UTILISATION
            </label>
            <select
              id="cc-license"
              value={ccLicense}
              disabled={loading}
              onChange={(e) => setCcLicense(e.target.value)}
              style={{
                ...inputStyle,
                minHeight: "50px",
                cursor: "pointer",
              }}
            >
              {licenses.map((license) => (
                <option key={license.value} value={license.value}>
                  {license.label}
                </option>
              ))}
            </select>

            <label className="eyebrow" htmlFor="caption">LÉGENDE</label>
            <textarea
              id="caption"
              placeholder="Ajoutez une légende (facultatif)"
              disabled={loading}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              style={{
                ...inputStyle,
                minHeight: "130px",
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
              {loading ? "ENVOI EN COURS…" : "ENVOYER LA PUBLICATION"}
            </button>
          </form>

          <p className="notice">{msg}</p>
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
