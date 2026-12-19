
"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Publier() {
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [city, setCity] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [msg, setMsg] = useState("");

  const backgroundRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function checkUser() {
      const s = createClient();
      const { data: { user } } = await s.auth.getUser();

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

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    if (!file) return;

    if (!eventDate || !city.trim()) {
      setMsg("Veuillez renseigner la date et le lieu.");
      return;
    }

    setMsg("Envoi…");

    const s = createClient();
    const { data: { user } } = await s.auth.getUser();

    if (!user) {
      window.location.href = "/connexion";
      return;
    }

    const ext = file.name.split(".").pop() || "bin";
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

    const up = await s.storage
      .from("archives")
      .upload(path, file, { upsert: false });

    if (up.error) {
      setMsg(up.error.message);
      return;
    }

    const { data: { publicUrl } } = s.storage
      .from("archives")
      .getPublicUrl(path);

    const ins = await s.from("posts").insert({
      user_id: user.id,
      media_url: publicUrl,
      media_type: file.type.startsWith("video") ? "video" : "image",
      caption: caption || null,
      city: city.trim(),
      event_date: eventDate,
    });

    setMsg(
      ins.error ? ins.error.message : "Publication envoyée."
    );

    if (!ins.error) {
      setFile(null);
      setCaption("");
      setCity("");
      setEventDate("");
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
            <a href="/publier">PUBLIER</a>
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

            <button className="button" type="submit">
              ENVOYER LA PUBLICATION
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

        </footer>
      </div>
    </main>
  );
}
