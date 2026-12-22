
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = {
  isLoggedIn: boolean;
};

export default function TopBar({ isLoggedIn }: Props) {
  const pathname = usePathname();

  const active = (path: string) => {
    if (path === "/") return pathname === "/";
    if (path === "/compte") return pathname.startsWith("/compte");
    if (path === "/connexion") return pathname === "/connexion";
    return pathname === path || pathname.startsWith(path + "/");
  };

  return (
    <>
      <header className="top">
        <Link className="brand" href="/">
          TRIBUNE<span>.</span>
        </Link>

        <nav>
          <Link href="/" className={active("/") ? "active" : ""}>
            ACCUEIL
          </Link>

          <Link
            href="/discussions"
            className={active("/discussions") ? "active" : ""}
          >
            DISCUSSIONS
          </Link>

          <Link
            href="/fil"
            className={active("/fil") ? "active" : ""}
          >
            FIL
          </Link>

          <Link
            href={isLoggedIn ? "/compte" : "/connexion"}
            className={
              active("/compte") || active("/connexion") ? "active" : ""
            }
          >
            {isLoggedIn ? "MON COMPTE" : "CONNEXION"}
          </Link>
        </nav>
      </header>

      <style jsx>{`
        .top {
          height: 72px;
          padding: 0 6vw;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #292929;
          background: rgba(9, 9, 9, 0.75);
          position: relative;
          z-index: 50;
          backdrop-filter: blur(12px);
        }

        .brand {
          color: white;
          font-size: 25px;
          font-weight: 800;
          text-decoration: none;
          letter-spacing: -1px;
        }

        .brand span {
          color: #e43b36;
        }

        nav {
          display: flex;
          align-items: center;
          gap: 25px;
          height: 100%;
        }

        nav a {
          position: relative;
          height: 100%;
          display: flex;
          align-items: center;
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

        nav a.active::after {
          content: "";
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: #e43b36;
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
            height: 30px;
            gap: 16px;
            flex-wrap: wrap;
          }

          nav a {
            height: 30px;
            font-size: 9px;
          }
        }
      `}</style>
    </>
  );
}
