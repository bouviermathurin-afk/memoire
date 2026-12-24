
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const rateLimit = await checkRateLimit(request, "signup", 5, 3600);

    if (rateLimit.unavailable) {
      return NextResponse.json(
        { error: "Le service est temporairement indisponible. Réessaie plus tard." },
        { status: 503 }
      );
    }

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Trop de tentatives d'inscription. Réessaie dans une heure." },
        { status: 429 }
      );
    }

    const body = await request.json();

    const username =
      typeof body.username === "string" ? body.username.trim() : "";

    const password =
      typeof body.password === "string" ? body.password : "";

    if (!/^[a-z0-9._]{3,20}$/.test(username)) {
      return NextResponse.json(
        {
          error:
            "Le pseudo doit contenir entre 3 et 20 caractères : lettres minuscules, chiffres, points ou tirets bas.",
        },
        { status: 400 }
      );
    }

    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        {
          error:
            "Le mot de passe doit contenir entre 8 et 128 caractères.",
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    const { data: existingProfile, error: profileError } = await admin
      .from("profiles")
      .select("id")
      .eq("username", username)
      .maybeSingle();

    if (profileError) {
      console.error("Erreur recherche pseudo :", profileError);

      return NextResponse.json(
        { error: "Impossible de vérifier ce pseudo." },
        { status: 500 }
      );
    }

    if (existingProfile) {
      return NextResponse.json(
        { error: "Ce pseudo est déjà utilisé." },
        { status: 409 }
      );
    }

    const internalEmail = `${username}@accounts.tribune.invalid`;

    const { data: authData, error: authError } =
      await admin.auth.admin.createUser({
        email: internalEmail,
        password,
        email_confirm: true,
        user_metadata: { username },
      });

    if (authError || !authData.user) {
      console.error("Erreur création compte :", authError);

      return NextResponse.json(
        { error: "Impossible de créer ce compte." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message:
          "Ton compte TRIBUNE a été créé. Tu peux maintenant te connecter.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur inscription :", error);

    return NextResponse.json(
      { error: "Une erreur est survenue pendant l'inscription." },
      { status: 500 }
    );
  }
}
