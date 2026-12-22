import { createClient } from "@/lib/supabase/server";
import ParallaxBackground from "@/components/ParallaxBackground";
import TopBar from "@/components/TopBar";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="home">
      <ParallaxBackground />

      <TopBar isLoggedIn={!!user} />

      <section className="intro">
        <h1>
          Réseaux social
          <br />
          du nouveau monde<span>.</span>
        </h1>

        <div className="descriptionBox">
          <p className="description">
            TRIBUNE est un espace pour échanger librement sur nos rêves du
            nouveau monde, partager nos idées, confronter nos visions et
            imaginer ensemble de nouvelles possibilités. Ici, chacun peut
            s'exprimer sans aucune censure, dans un esprit de bienveillance,
            de respect et d'ouverture.
          </p>
        </div>

        <blockquote className="quote">
          <p>
            « Les tyrans ne sont grands que parce que nous sommes à genoux. »
          </p>
          <cite>
            — Étienne de La Boétie, Discours de la servitude volontaire
          </cite>
        </blockquote>
      </section>

      <footer className="footer">
        <span>TRIBUNE. — LA PAROLE EST À VOUS.</span>
      </footer>

      <style>{`
        .home {
          min-height: 100vh;
          position: relative;
          color: #f5f5f5;
          overflow: hidden;
        }

        .intro {
          position: relative;
          z-index: 1;
          padding: 110px 12vw 100px;
        }

        h1 {
          font-size: clamp(48px, 8vw, 100px);
          line-height: 1.05;
          letter-spacing: -5px;
          margin: 25px 0;
          font-weight: 800;
          max-width: 1100px;
        }

        h1 span {
          color: #e43b36;
        }

        .descriptionBox {
          max-width: 650px;
          margin-top: 30px;
          padding: 22px 25px;
          background: rgba(15, 15, 15, 0.58);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 4px;
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
        }

        .description {
          color: #ccc;
          font-size: 15px;
          line-height: 1.9;
          margin: 0;
        }

        .quote {
          box-sizing: border-box;
          max-width: 650px;
          margin: 45px 0 0;
          padding: 25px;
          background: rgba(15, 15, 15, 0.58);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-left: 3px solid #e43b36;
          border-radius: 4px;
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
        }

        .quote p {
          color: #eee;
          font-size: clamp(17px, 2vw, 22px);
          line-height: 1.6;
          font-style: italic;
          margin: 0 0 15px;
        }

        .quote cite {
          color: #aaa;
          font-family: monospace;
          font-size: 10px;
          line-height: 1.7;
          letter-spacing: 0.5px;
          font-style: normal;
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

        @media (max-width: 700px) {
          .intro {
            padding: 75px 7vw 65px;
          }

          h1 {
            font-size: clamp(43px, 10vw, 68px);
            letter-spacing: -3px;
          }

          .descriptionBox {
            padding: 18px;
          }

          .description {
            font-size: 14px;
          }

          .quote {
            margin-top: 35px;
            padding: 20px;
          }

          .footer {
            flex-direction: column;
          }
        }
      `}</style>
    </main>
  );
}
