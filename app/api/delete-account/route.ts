
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    // Vérification de l'origine de la requête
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

    // Vérification de l'utilisateur connecté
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

    // Suppression du compte et de ses données associées
    const admin = createAdminClient();

    const { error: deleteError } =
      await admin.auth.admin.deleteUser(user.id);

    if (deleteError) {
      console.error(
        "Erreur suppression du compte :",
        deleteError.message
      );

      return NextResponse.json(
        { error: "Impossible de supprimer le compte." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Ton compte et ses données ont été supprimés.",
    });
  } catch (error) {
    console.error("Erreur suppression du compte :", error);

    return NextResponse.json(
      { error: "Une erreur est survenue pendant la suppression." },
      { status: 500 }
    );
  }
}
