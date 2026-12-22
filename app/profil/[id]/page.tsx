import FollowButton from "@/components/FollowButton";
import TopBar from "@/components/TopBar";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import ProfilPublicContent from "./ProfilPublicContent";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ProfilPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("id", id)
    .maybeSingle();

  if (!profile) {
    notFound();
  }

  const [followersResult, followingResult] = await Promise.all([
    supabase
      .from("follows")
      .select("id", { count: "exact", head: true })
      .eq("following_id", id),

    supabase
      .from("follows")
      .select("id", { count: "exact", head: true })
      .eq("follower_id", id),
  ]);

  return (
    <main className="profilePage">
      <TopBar isLoggedIn={!!user} />

      <section className="profileHeader">
        <p className="eyebrow">PROFIL PUBLIC</p>

        <div className="profileTitle">
          <h1>@{profile.username || "Utilisateur"}</h1>

          {user && user.id !== profile.id && (
            <FollowButton
              profileId={profile.id}
              currentUserId={user.id}
            />
          )}
        </div>

        <div className="profileStats">
          <span>
            <strong>—</strong> publications
          </span>

          <span>
            <strong>{followersResult.count ?? 0}</strong> abonnés
          </span>

          <span>
            <strong>{followingResult.count ?? 0}</strong> abonnements
          </span>
        </div>
      </section>

      <ProfilPublicContent
        profileId={profile.id}
        profileUsername={profile.username || "Utilisateur"}
        currentUserId={user?.id ?? null}
      />

      <footer>TRIBUNE.</footer>

      <style>{`
        .profilePage {
          min-height: 100vh;
          background: #080808;
          color: white;
        }

        .profileHeader {
          padding: 65px 6vw 45px;
          border-bottom: 1px solid #222;
        }

        .eyebrow {
          color: #e43b36;
          font: 11px monospace;
          letter-spacing: 2px;
        }

        .profileTitle {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 22px;
        }

        .profileTitle h1 {
          margin: 15px 0;
          font-size: clamp(32px, 6vw, 58px);
          overflow-wrap: anywhere;
        }

        .profileStats {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 24px;
          margin-top: 12px;
          color: #999;
          font-family: 'DM Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.3px;
        }

        .profileStats strong {
          color: white;
          font-size: 13px;
          font-weight: 600;
          margin-right: 4px;
        }

        footer {
          padding: 35px 6vw;
          margin-top: 40px;
          border-top: 1px solid #222;
          color: #999;
          font-size: 12px;
        }

        @media (max-width: 700px) {
          .profileHeader {
            padding-left: 20px;
            padding-right: 20px;
          }

          .profileTitle {
            gap: 12px;
          }

          .profileTitle h1 {
            font-size: clamp(28px, 8vw, 42px);
          }

          .profileStats {
            gap: 14px;
            font-size: 10px;
          }
        }
      `}</style>
    </main>
  );
}
