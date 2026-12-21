
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ParallaxBackground from "@/components/ParallaxBackground";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="home">
      <ParallaxBackground />

      <header className="top">
        <Link href="/" className="brand">
          TRIBUNE<span>.</span>
        </Link>

        <nav>
          <Link href="/" className="active">ACCUEIL</Link>
          <Link href="/discussions">DISCUSSIONS</Link>
          <Link href="/fil">FIL</Link>
          <Link href={user ? "/compte" : "/connexion"}>
            {user ? "MON COMPTE" : "CONNEXION"}
          </Link>
        </nav>
      </header>

      <section className="intro">
        <p className="eyebrow">UN ESPACE D'EXPRESSION LIBRE</p>

        <h1>
          Les idées
          <br />
          se discutent<span>.</span>
        </h1>

        <p className="description">
          TRIBUNE est un espace pour partager des idées, raconter des
          expériences, échanger et faire entendre les voix qui comptent.
        </p>

        <div className="actions">
          <Link href="/discussions" className="primary">
            EXPLORER LES DISCUSSIONS
          </Link>
          <Link href="/fil" className="secondary">
            DÉCOUVRIR LE FIL →
          </Link>
        </div>
      </section>

      <section className="spaces">
        <Link href="/discussions" className="space-card">
          <span className="number">01</span>
          <div>
            <h2>DISCUSSIONS</h2>
            <p>
              Crée un forum, rejoins des espaces d'échange et participe
              aux conversations.
            </p>
          </div>
          <span className="arrow">↗</span>
        </Link>

        <Link href="/fil" className="space-card">
          <span className="number">02</span>
          <div>
            <h2>FIL</h2>
            <p>
              Publie librement tes messages, découvre les prises de parole
              et réponds à la communauté.
            </p>
          </div>
          <span className="arrow">↗</span>
        </Link>
      </section>

      <footer className="footer">
        <span>TRIBUNE. — LA PAROLE EST À VOUS.</span>
        <Link href={user ? "/fil/nouveau" : "/connexion"}>
          PRENDRE LA PAROLE →
        </Link>
      </footer>

      <style>{`
        .home {
          min-height: 100vh;
          position: relative;
          color: #f5f5f5;
          overflow: hidden;
        }

        .top {
          height: 72px;
          padding: 0 6vw;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #292929;
          background: rgba(9, 9, 9, 0.75);
          position: relative;
          z-index: 5;
          backdrop-filter: blur(12px);
        }

        .brand {
          color: white;
          font-size: 25px;
          font-weight: 800;
          text-decoration: none;
          letter-spacing: -1px;
        }

        .brand span,
        h1 span {
          color: #e43b36;
        }

        nav {
          display: flex;
          gap: 25px;
        }

        nav a {
          color: #999;
          font-size: 10px;
          letter-spacing: 1.2px;
          text-decoration: none;
          transition: color 0.2s;
        }

        nav a:hover,
        nav a.active {
          color: white;
        }

        .intro {
          position: relative;
          z-index: 1;
          padding: 110px 12vw 85px;
        }

        .eyebrow {
          color: #e43b36;
          font-family: monospace;
          font-size: 11px;
          letter-spacing: 2px;
        }

        h1 {
          font-size: clamp(58px, 9vw, 112px);
          line-height: 0.95;
          letter-spacing: -7px;
          margin: 25px 0;
          font-weight: 800;
        }

        .description {
          color: #aaa;
          font-size: 15px;
          line-height: 1.8;
          max-width: 520px;
        }

        .actions {
          display: flex;
          align-items: center;
          gap: 30px;
          margin-top: 35px;
          flex-wrap: wrap;
        }

        .primary {
          display: inline-block;
          background: #e43b36;
          color: white;
          padding: 17px 23px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1px;
          text-decoration: none;
          transition: opacity 0.2s;
        }

        .primary:hover {
          opacity: 0.8;
        }

        .secondary {
          color: white;
          font-size: 10px;
          letter-spacing: 1px;
          text-decoration: none;
        }

        .spaces {
          position: relative;
          z-index: 1;
          width: 76%;
          margin: 0 auto 80px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 18px;
        }

        .space-card {
          min-height: 190px;
          padding: 25px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          background: rgba(15, 15, 15, 0.82);
          border: 1px solid #303030;
          color: white;
          text-decoration: none;
          transition: border-color 0.2s, transform 0.2s;
        }

        .space-card:hover {
          border-color: #e43b36;
          transform: translateY(-3px);
        }

        .number {
          color: #e43b36;
          font-family: monospace;
          font-size: 11px;
        }

        .space-card h2 {
          font-size: 21px;
          letter-spacing: -0.5px;
          margin: 20px 0 8px;
        }

        .space-card p {
          color: #999;
          font-size: 13px;
          line-height: 1.7;
          max-width: 360px;
          margin: 0;
        }

        .arrow {
          align-self: flex-end;
          color: #e43b36;
          font-size: 20px;
        }

        .footer {
          position: relative;
          z-index: 1;
          border-top: 1px solid #292929;
          padding: 25px 6vw;
          display: flex;
          justify-content: space-between;
          gap: 20px;
          color: #777;
          font-family: monospace;
          font-size: 10px;
          letter-spacing: 1px;
        }

        .footer a {
          color: white;
          text-decoration: none;
        }

        @media (max-width: 700px) {
          .top {
            height: auto;
            min-height: 72px;
            padding: 15px 5vw;
            align-items: flex-start;
            flex-direction: column;
            gap: 18px;
          }

          nav {
            width: 100%;
            gap: 16px;
            flex-wrap: wrap;
          }

          nav a {
            font-size: 9px;
          }

          .intro {
            padding: 75px 7vw 55px;
          }

          h1 {
            letter-spacing: -4px;
          }

          .spaces {
            width: 86%;
            grid-template-columns: 1fr;
            margin-bottom: 55px;
          }

          .footer {
            flex-direction: column;
          }
        }
      `}</style>
    </main>
  );
}
