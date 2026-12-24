
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function checkError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

export async function POST(request: Request) {
  let stage = "initialisation";

  try {
    // Protection contre les requêtes provenant d'autres sites
    stage = "vérification de l'origine";

    const origin = request.headers.get("origin");
    const host = request.headers.get("host");

    if (!origin || !host) {
      return NextResponse.json(
        { error: "Requête non autorisée." },
        { status: 403 }
      );
    }

    const originUrl = new URL(origin);

    if (
      originUrl.host !== host ||
      (originUrl.protocol !== "https:" &&
        originUrl.hostname !== "localhost")
    ) {
      return NextResponse.json(
        { error: "Requête non autorisée." },
        { status: 403 }
      );
    }

    // Vérification de la session utilisateur
    stage = "vérification de la connexion";

    const supabase = await createClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: "Tu dois être connecté pour supprimer ton compte." },
        { status: 401 }
      );
    }

    stage = "connexion administrateur";

    const admin = createAdminClient();
    const userId = user.id;

    // Récupération des forums créés par l'utilisateur
    stage = "récupération des forums";

    const { data: ownedForums, error: forumsError } = await admin
      .from("forums")
      .select("id")
      .eq("created_by", userId);

    checkError(forumsError);

    const forumIds = (ownedForums ?? []).map((forum) => forum.id);

    // Récupération de ses publications
    stage = "récupération des publications";

    const { data: ownedPosts, error: postsSelectError } = await admin
      .from("feed_posts")
      .select("id")
      .eq("user_id", userId);

    checkError(postsSelectError);

    const postIds = (ownedPosts ?? []).map((post) => post.id);

    // Suppression des réponses aux publications
    stage = "suppression des réponses aux publications";

    if (postIds.length > 0) {
      const { error } = await admin
        .from("feed_replies")
        .delete()
        .in("post_id", postIds);

      checkError(error);
    }

    // Suppression des likes sur ses publications
    stage = "suppression des likes des publications";

    if (postIds.length > 0) {
      const { error } = await admin
        .from("feed_post_likes")
        .delete()
        .in("post_id", postIds);

      checkError(error);
    }

    // Suppression des réponses écrites par l'utilisateur
    stage = "suppression des réponses écrites par le compte";

    const { error: ownRepliesError } = await admin
      .from("feed_replies")
      .delete()
      .eq("user_id", userId);

    checkError(ownRepliesError);

    // Suppression de ses likes
    stage = "suppression des likes écrits par le compte";

    const { error: ownLikesError } = await admin
      .from("feed_post_likes")
      .delete()
      .eq("user_id", userId);

    checkError(ownLikesError);

    // Suppression de ses publications
    stage = "suppression des publications";

    if (postIds.length > 0) {
      const { error } = await admin
        .from("feed_posts")
        .delete()
        .in("id", postIds);

      checkError(error);
    }

    // Récupération de ses messages de forum
    stage = "récupération des messages du forum";

    const { data: ownMessages, error: ownMessagesError } = await admin
      .from("forum_messages")
      .select("id")
      .eq("user_id", userId);

    checkError(ownMessagesError);

    const ownMessageIds = (ownMessages ?? []).map((message) => message.id);

    // Suppression des messages des forums créés
    stage = "suppression des messages des forums créés";

    if (forumIds.length > 0) {
      const { error } = await admin
        .from("forum_messages")
        .update({ parent_id: null })
        .in("forum_id", forumIds);

      checkError(error);

      const { error: deleteMessagesError } = await admin
        .from("forum_messages")
        .delete()
        .in("forum_id", forumIds);

      checkError(deleteMessagesError);
    }

    // Suppression des réponses aux messages de l'utilisateur
    stage = "suppression des réponses aux messages du compte";

    if (ownMessageIds.length > 0) {
      const { error } = await admin
        .from("forum_messages")
        .update({ parent_id: null })
        .in("parent_id", ownMessageIds);

      checkError(error);

      const { error: deleteOwnMessagesError } = await admin
        .from("forum_messages")
        .delete()
        .eq("user_id", userId);

      checkError(deleteOwnMessagesError);
    }

    // Suppression des adhésions
    stage = "suppression des adhésions";

    const { error: ownMembershipError } = await admin
      .from("forum_members")
      .delete()
      .eq("user_id", userId);

    checkError(ownMembershipError);

    if (forumIds.length > 0) {
      const { error } = await admin
        .from("forum_members")
        .delete()
        .in("forum_id", forumIds);

      checkError(error);
    }

    // Suppression des forums créés
    stage = "suppression des forums";

    if (forumIds.length > 0) {
      const { error } = await admin
        .from("forums")
        .delete()
        .in("id", forumIds);

      checkError(error);
    }

    // Suppression définitive du compte
    stage = "suppression définitive du compte Supabase";

    const { error: deleteUserError } =
      await admin.auth.admin.deleteUser(userId);

    checkError(deleteUserError);

    return NextResponse.json({
      success: true,
      message: "Ton compte et ses données ont été supprimés.",
    });
  } catch (error) {
    console.error("Erreur suppression du compte :", {
      etape: stage,
      detail: error instanceof Error ? error.message : String(error),
    });

    return NextResponse.json(
      {
        error: `La suppression a échoué à l'étape : ${stage}.`,
      },
      { status: 500 }
    );
  }
}
