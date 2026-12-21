
import { createClient } from "@/lib/supabase/server";
import ParallaxBackground from "@/components/ParallaxBackground";

export const dynamic = "force-dynamic";

const categories = [
  {
    name: "MANIFESTATIONS",
    description: "Mobilisations, rassemblements et actions collectives.",
    slug: "manifestations",
  },
  {
    name: "MOUVEMENTS SOCIAUX",
    description: "Luttes sociales, revendications et mobilisations citoyennes.",
    slug: "mouvements-sociaux",
  },
  {
    name: "TÉMOIGNAGES",
    description: "Récits personnels et expériences de terrain.",
    slug: "temoignages",
  },
  {
    name: "DÉBATS",
    description: "Échanger des idées et confronter les points de vue.",
    slug: "debats",
  },
  {
    name: "ACTUALITÉS",
    description: "Informations et événements liés aux mouvements sociaux.",
    slug: "actualites",
  },
];

export default async function Home() {
  let isLoggedIn = false;

  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    isLoggedIn = !!user;
  } catch {}

  return (
    <main style={{ minHeight: "100vh", position: "relative" }}>
      <ParallaxBackground />

      <div style={{ position: "relative", zIndex: 1 }}>
        <header className="top">
          <a className="brand" href="/">
            TRIBUNE<span>.</span>
          </a>

          <nav>
            <a href="/" className="active">ACCUEIL</a>
            <a href="/discussions">DISCUSSIONS</a>
            <a href="/hashtags">HASHTAGS</a>

            {isLoggedIn ? (
              <>
                <a href="/discussions/nouvelle">PUBLIER</a>
                <a href="/compte">MON COMPTE</a>
              </>
            ) : (
              <a href="/connexion">CONNEXION</a>
            )}
          </nav>
        </header>

        <section
          className="intro"
          style={{
            textAlign: "left",
            maxWidth: "1000px",
            marginLeft: "auto",
            marginRight: "auto",
            paddingLeft: "25px",
            paddingRight: "25px",
          }}
        >
          <p className="eyebrow">
            ESPACE INDÉPENDANT DE DISCUSSION
          </p>

          <h1>
            Les idées
            <br />
            se discutent.
          </h1>

          <p className="muted">
            Mouvements sociaux · Témoignages · Débats
          </p>

          <div
            style={{
              maxWidth: "680px",
              marginTop: "28px",
              lineHeight: 1.8,
              color: "white",
              fontSize: "16px",
            }}
          >
            <p>
              TRIBUNE est un espace consacré aux mouvements
              sociaux, aux mobilisations citoyennes et aux
              débats qui les entourent.
            </p>

            <p style={{ marginTop: "16px" }}>
              Ouvrez une discussion, partagez un témoignage
              ou participez aux échanges de la communauté.
            </p>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              marginTop: "30px",
            }}
          >
            <a
              href="/discussions"
              style={{
                display: "inline-block",
                padding: "13px 20px",
                background: "white",
                color: "black",
                textDecoration: "none",
                fontSize: "11px",
                letterSpacing: "1px",
                fontWeight: 600,
              }}
            >
              VOIR LES DISCUSSIONS
            </a>

            {isLoggedIn ? (
              <a
                href="/discussions/nouvelle"
                style={{
                  display: "inline-block",
                  padding: "13px 20px",
                  border: "1px solid rgba(255,255,255,0.5)",
                  color: "white",
                  textDecoration: "none",
                  fontSize: "11px",
                  letterSpacing: "1px",
                }}
              >
                NOUVELLE DISCUSSION
              </a>
            ) : (
              <a
                href="/inscription"
                style={{
                  display: "inline-block",
                  padding: "13px 20px",
                  border: "1px solid rgba(255,255,255,0.5)",
                  color: "white",
                  textDecoration: "none",
                  fontSize: "11px",
                  letterSpacing: "1px",
                }}
              >
                CRÉER UN COMPTE
              </a>
            )}
          </div>
        </section>

        <section
          id="categories"
          style={{
            maxWidth: "1000px",
            margin: "85px auto 0",
            padding: "0 25px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "15px",
              borderBottom: "1px solid rgba(255,255,255,0.2)",
              paddingBottom: "16px",
              marginBottom: "10px",
            }}
          >
            <h2
              style={{
                color: "white",
                fontSize: "12px",
                fontWeight: 500,
                letterSpacing: "1.5px",
                margin: 0,
              }}
            >
              EXPLORER LES CATÉGORIES
            </h2>

            <span
              style={{
                color: "#888",
                fontSize: "10px",
                letterSpacing: "1px",
              }}
            >
              05 CATÉGORIES
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "0",
            }}
          >
            {categories.map((category, index) => (
              <a
                key={category.slug}
                href={`/discussions?categorie=${category.slug}`}
                style={{
                  display: "block",
                  padding: "25px 18px",
                  borderBottom: "1px solid rgba(255,255,255,0.14)",
                  borderRight:
                    index % 2 === 0
                      ? "1px solid rgba(255,255,255,0.14)"
                      : "none",
                  color: "white",
                  textDecoration: "none",
                  transition: "background 0.2s ease",
                }}
              >
                <div
                  style={{
                    color: "#777",
                    fontSize: "10px",
                    letterSpacing: "1px",
                    marginBottom: "13px",
                  }}
                >
                  0{index + 1}
                </div>

                <h3
                  style={{
                    fontSize: "12px",
                    letterSpacing: "1px",
                    fontWeight: 500,
                    margin: "0 0 10px",
                  }}
                >
                  {category.name}
                </h3>

                <p
                  style={{
                    color: "#999",
                    fontSize: "12px",
                    lineHeight: 1.7,
                    margin: 0,
                  }}
                >
                  {category.description}
                </p>
              </a>
            ))}
          </div>
        </section>

        <footer
          style={{
            background: "#000",
            position: "relative",
            zIndex: 2,
            padding: "30px 20px",
            color: "white",
            marginTop: "100px",
            borderTop: "1px solid #222",
          }}
        >
          TRIBUNE.
        </footer>
      </div>
    </main>
  );
}
