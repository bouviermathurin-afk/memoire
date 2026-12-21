
"use client";

import { useState } from "react";
import CompteParametres from "./CompteParametres";
import ComptePublications from "./ComptePublications";
import CompteAbonnements from "./CompteAbonnements";

type Onglet = "discussions" | "abonnements" | "parametres";

export default function ComptePage() {
  const [onglet, setOnglet] = useState<Onglet>("discussions");

  return (
    <main style={{ minHeight: "100vh", position: "relative" }}>
      <header className="top">
        <a className="brand" href="/">
          TRIBUNE<span>.</span>
        </a>

        <nav>
          <a href="/">ACCUEIL</a>
          <a href="/discussions">DISCUSSIONS</a>
          <a href="/hashtags">HASHTAGS</a>
          <a href="/discussions/nouvelle">PUBLIER</a>
          <a href="/compte" className="active">MON COMPTE</a>
        </nav>
      </header>

      <section
        className="intro"
        style={{
          position: "relative",
          overflow: "hidden",
          backgroundImage: `
            linear-gradient(
              rgba(0,0,0,0.55),
              rgba(0,0,0,0.75)
            ),
            url("/fond-galerie.jpg")
          `,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          padding: "65px 6vw",
          minHeight: "230px",
        }}
      >
        <p className="eyebrow">ESPACE PERSONNEL</p>
        <h1>Mon compte.</h1>
        <p className="muted">
          Gérer mes informations, mes discussions et mes abonnements.
        </p>
      </section>

      <div className="accountTabs">
        <button
          type="button"
          className={onglet === "discussions" ? "selected" : ""}
          onClick={() => setOnglet("discussions")}
        >
          MES DISCUSSIONS
        </button>

        <button
          type="button"
          className={onglet === "abonnements" ? "selected" : ""}
          onClick={() => setOnglet("abonnements")}
        >
          ABONNEMENTS
        </button>

        <button
          type="button"
          className={onglet === "parametres" ? "selected" : ""}
          onClick={() => setOnglet("parametres")}
        >
          PARAMÈTRES
        </button>
      </div>

      <section className="accountContent">
        {onglet === "discussions" && <ComptePublications />}

        {onglet === "abonnements" && <CompteAbonnements />}

        {onglet === "parametres" && <CompteParametres />}
      </section>

      <footer
        style={{
          background: "#000",
          color: "white",
          padding: "35px 20px",
          marginTop: "60px",
        }}
      >
        TRIBUNE.
      </footer>

      <style jsx>{`
        .accountTabs {
          display: flex;
          flex-wrap: wrap;
          gap: 28px;
          margin: 35px 6vw;
          border-bottom: 1px solid #333;
        }

        .accountTabs button {
          position: relative;
          padding: 14px 0;
          border: none;
          background: transparent;
          color: #888;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .accountTabs button:hover {
          color: white;
        }

        .accountTabs button.selected {
          color: white;
        }

        .accountTabs button.selected::after {
          content: "";
          position: absolute;
          left: 0;
          right: 0;
          bottom: -1px;
          height: 2px;
          background: #e43b36;
        }

        .accountContent {
          margin: 35px 6vw;
          min-height: 250px;
        }

        @media (max-width: 600px) {
          .accountTabs {
            gap: 18px;
            margin: 25px 20px;
          }

          .accountTabs button {
            font-size: 9px;
          }

          .accountContent {
            margin: 25px 20px;
          }
        }
      `}</style>
    </main>
  );
}
