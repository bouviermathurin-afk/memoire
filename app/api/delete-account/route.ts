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
  try {
    // Vérifier l'identité de la personne connectée.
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

    // Client administrateur utilisé uniquement côté serveur.
    const admin = createAdminClient();
    const userId = user.id;

    // Récupérer les forums créés par ce compte.
    const { data: ownedForums, error: forumsError } = await admin
      .from("forums")
      .select("id")
      .eq("created_by", userId);

    checkError(forumsError);

    const forumIds = (ownedForums ?? []).map((forum) => forum.id);

    // Récupérer les publications du Fil.
    const { data: ownedPosts, error: postsSelectError } = await admin
      .from("feed_posts")
      .select("id")
      .eq("user_id", userId);

    checkError(postsSelectError);

    const postIds = (ownedPosts ?? []).map((post) => post.id);

    // Supprimer les réponses et likes liés aux publications du compte.
    if (postIds.length > 0) {
      const { error: repliesError } = await admin
        .from("feed_replies")
        .delete()
        .in("post_id", postIds);

      checkError(repliesError);

      const { error: likesError } = await admin
        .from("feed_post_likes")
        .delete()
        .in("post_id", postIds);

      checkError(likesError);
    }

    // Supprimer aussi les réponses et likes laissés sur les publications d'autres membres.
    const { error: ownRepliesError } = await admin
      .from("feed_replies")
      .delete()
      .eq("user_id", userId);

    checkError(ownRepliesError);

    const { error: ownLikesError } = await admin
      .from("feed_post_likes")
      .delete()
      .eq("user_id", userId);

    checkError(ownLikesError);

    // Supprimer les publications du compte.
    if (postIds.length > 0) {
      const { error: deletePostsError } = await admin
        .from("feed_posts")
        .delete()
        .in("id", postIds);

      checkError(deletePostsError);
    }

    // Récupérer les messages écrits par le compte.
    const { data: ownMessages, error: ownMessagesError } = await admin
      .from("forum_messages")
      .select("id")
      .eq("user_id", userId);

    checkError(ownMessagesError);

    const ownMessageIds = (ownMessages ?? []).map((message) => message.id);

    // Supprimer les messages des forums créés par le compte.
    if (forumIds.length > 0) {
      const { error: detachForumRepliesError } = await admin
        .from("forum_messages")
        .update({ parent_id: null })
        .in("forum_id", forumIds);

      checkError(detachForumRepliesError);

      const { error: forumMessagesError } = await admin
        .from("forum_messages")
        .delete()
        .in("forum_id", forumIds);

      checkError(forumMessagesError);
    }

    // Détacher les éventuelles réponses aux messages du compte.
    if (ownMessageIds.length > 0) {
      const { error: detachRepliesError } = await admin
        .from("forum_messages")
        .update({ parent_id: null })
        .in("parent_id", ownMessageIds);

      checkError(detachRepliesError);

      // Supprimer les messages du compte dans les autres forums.
      const { error: ownForumMessagesError } = await admin
        .from("forum_messages")
        .delete()
        .eq("user_id", userId);

      checkError(ownForumMessagesError);
    }

    // Supprimer les adhésions du compte et celles liées à ses forums.
    const { error: ownMembershipError } = await admin
      .from("forum_members")
      .delete()
      .eq("user_id", userId);

    checkError(ownMembershipError);

    if (forumIds.length > 0) {
      const { error: forumMembershipsError } = await admin
        .from("forum_members")
        .delete()
        .in("forum_id", forumIds);

      checkError(forumMembershipsError);

      // Supprimer les forums créés par le compte.
      const { error: deleteForumsError } = await admin
        .from("forums")
        .delete()
        .in("id", forumIds);

      checkError(deleteForumsError);
    }

    // Supprimer définitivement le compte Supabase.
    const { error: deleteUserError } =
      await admin.auth.admin.deleteUser(userId);

    checkError(deleteUserError);

    return NextResponse.json({
      success: true,
      message: "Ton compte et ses données ont été supprimés.",
    });
  } catch (error) {
    console.error("Erreur suppression du compte :", error);

    return NextResponse.json(
      {
        error:
          "La suppression n'a pas pu être terminée. Certaines données peuvent déjà avoir été supprimées. Vérifie les journaux du serveur avant de réessayer.",
      },
      { status: 500 }
    );
  }
}
