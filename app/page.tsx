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
      </section>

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
          padding: 55px 12vw 100px;
        }

        h1 {
          font-size: clamp(48px, 8vw, 100px);
          line-height: 1.05;
          letter-spacing: -5px;
          margin: 15px 0 25px;
          font-weight: 800;
          max-width: 1100px;
        }

        h1 span {
          color: #e43b36;
        }

        .descriptionBox {
          box-sizing: border-box;
          max-width: 650px;
          margin-top: 25px;
          padding: 20px 24px;
          background: rgba(15, 15, 15, 0.22);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 4px;
          backdrop-filter: blur(3px);
          -webkit-backdrop-filter: blur(3px);
        }

        .description {
          color: #ccc;
          font-size: 15px;
          line-height: 1.9;
          margin: 0;
        }

        @media (max-width: 700px) {
          .intro {
            padding: 45px 7vw 65px;
          }

          h1 {
            font-size: clamp(43px, 10vw, 68px);
            letter-spacing: -3px;
            margin-top: 10px;
          }

          .descriptionBox {
            padding: 17px 18px;
          }

          .description {
            font-size: 14px;
          }
        }
      `}</style>
    </main>
  );
}
