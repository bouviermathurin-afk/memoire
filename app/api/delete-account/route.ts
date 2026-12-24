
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

export async function POST() {
  let stage = "initialisation";

  try {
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

    stage = "récupération des forums";

    const { data: ownedForums, error: forumsError } = await admin
      .from("forums")
      .select("id")
      .eq("created_by", userId);

    checkError(forumsError);

    const forumIds = (ownedForums ?? []).map((forum) => forum.id);

    stage = "récupération des publications";

    const { data: ownedPosts, error: postsSelectError } = await admin
      .from("feed_posts")
      .select("id")
      .eq("user_id", userId);

    checkError(postsSelectError);

    const postIds = (ownedPosts ?? []).map((post) => post.id);

    stage = "suppression des réponses aux publications";

    if (postIds.length > 0) {
      const { error } = await admin
        .from("feed_replies")
        .delete()
        .in("post_id", postIds);

      checkError(error);
    }

    stage = "suppression des likes des publications";

    if (postIds.length > 0) {
      const { error } = await admin
        .from("feed_post_likes")
        .delete()
        .in("post_id", postIds);

      checkError(error);
    }

    stage = "suppression des réponses écrites par le compte";

    const { error: ownRepliesError } = await admin
      .from("feed_replies")
      .delete()
      .eq("user_id", userId);

    checkError(ownRepliesError);

    stage = "suppression des likes écrits par le compte";

    const { error: ownLikesError } = await admin
      .from("feed_post_likes")
      .delete()
      .eq("user_id", userId);

    checkError(ownLikesError);

    stage = "suppression des publications";

    if (postIds.length > 0) {
      const { error } = await admin
        .from("feed_posts")
        .delete()
        .in("id", postIds);

      checkError(error);
    }

    stage = "récupération des messages du forum";

    const { data: ownMessages, error: ownMessagesError } = await admin
      .from("forum_messages")
      .select("id")
      .eq("user_id", userId);

    checkError(ownMessagesError);

    const ownMessageIds = (ownMessages ?? []).map((message) => message.id);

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

    stage = "suppression des forums";

    if (forumIds.length > 0) {
      const { error } = await admin
        .from("forums")
        .delete()
        .in("id", forumIds);

      checkError(error);
    }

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
