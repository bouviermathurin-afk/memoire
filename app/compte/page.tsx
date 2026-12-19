
import CompteParametres from "./CompteParametres";
import ComptePublications from "./ComptePublications";

export default function ComptePage() {
  return (
    <main style={{ minHeight: "100vh", position: "relative" }}>
      <header className="top">
        <a className="brand" href="/">
          MÉMOIRE<span>.</span>
        </a>

        <nav>
          <a href="/">ACCUEIL</a>
          <a href="/galerie">GALERIE</a>
          <a href="/decouvrir">DÉCOUVRIR</a>
          <a href="/publier">PUBLIER</a>
          <a href="/compte" className="active">MON COMPTE</a>
        </nav>
      </header>

      <section className="intro">
        <p className="eyebrow">ESPACE PERSONNEL</p>
        <h1>Mon compte.</h1>
        <p className="muted">
          Gérer mes informations et mes publications.
        </p>
      </section>

      <CompteParametres />

      <ComptePublications />

      <footer
        style={{
          background: "#000",
          color: "white",
          padding: "35px 20px",
          marginTop: "60px",
        }}
      >
        MÉMOIRE. <span>Documenter. Archiver. Transmettre.</span>
      </footer>
    </main>
  );
}
