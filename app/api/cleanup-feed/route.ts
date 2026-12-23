import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const secret = process.env.CRON_SECRET;

    if (!secret) {
      return NextResponse.json(
        { error: "Configuration de sécurité manquante." },
        { status: 500 }
      );
    }

    const authorization = request.headers.get("authorization");

    if (authorization !== `Bearer ${secret}`) {
      return NextResponse.json(
        { error: "Accès non autorisé." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();

    const expirationDate = new Date(
      Date.now() - 24 * 60 * 60 * 1000
    ).toISOString();

    const { data: expiredPosts, error: selectError } = await admin
      .from("feed_posts")
      .select("id")
      .lt("created_at", expirationDate)
      .limit(500);

    if (selectError) {
      console.error("Erreur recherche publications expirées :", selectError);

      return NextResponse.json(
        { error: "Impossible de rechercher les publications expirées." },
        { status: 500 }
      );
    }

    if (!expiredPosts || expiredPosts.length === 0) {
      return NextResponse.json({
        success: true,
        deleted: 0,
        message: "Aucune publication à supprimer.",
      });
    }

    const postIds = expiredPosts.map((post) => post.id);

    const { error: repliesError } = await admin
      .from("feed_replies")
      .delete()
      .in("post_id", postIds);

    if (repliesError) {
      console.error("Erreur suppression réponses :", repliesError);

      return NextResponse.json(
        { error: "Impossible de supprimer les réponses." },
        { status: 500 }
      );
    }

    const { error: likesError } = await admin
      .from("feed_post_likes")
      .delete()
      .in("post_id", postIds);

    if (likesError) {
      console.error("Erreur suppression likes :", likesError);

      return NextResponse.json(
        { error: "Impossible de supprimer les likes." },
        { status: 500 }
      );
    }

    const { error: postsError } = await admin
      .from("feed_posts")
      .delete()
      .in("id", postIds);

    if (postsError) {
      console.error("Erreur suppression publications :", postsError);

      return NextResponse.json(
        { error: "Impossible de supprimer les publications." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      deleted: postIds.length,
      message: `${postIds.length} publication(s) supprimée(s).`,
    });
  } catch (error) {
    console.error("Erreur nettoyage du fil :", error);

    return NextResponse.json(
      { error: "Une erreur est survenue pendant le nettoyage." },
      { status: 500 }
    );
  }
}
