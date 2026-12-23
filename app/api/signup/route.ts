import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  encryptRecoveryKey,
  generateRecoveryKey,
} from "@/lib/recovery";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const username =
      typeof body.username === "string" ? body.username.trim() : "";

    const password =
      typeof body.password === "string" ? body.password : "";

    // Vérification du pseudo
    if (!/^[a-z0-9._]{3,20}$/.test(username)) {
      return NextResponse.json(
        {
          error:
            "Le pseudo doit contenir entre 3 et 20 caractères : lettres minuscules, chiffres, points ou tirets bas.",
        },
        { status: 400 }
      );
    }

    // Vérification du mot de passe
    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        {
          error: "Le mot de passe doit contenir entre 8 et 128 caractères.",
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Vérifier que le pseudo n'existe pas déjà
    const { data: existingProfile, error: profileError } = await admin
      .from("profiles")
      .select("id")
      .eq("username", username)
      .maybeSingle();

    if (profileError) {
      console.error("Erreur vérification pseudo :", profileError);

      return NextResponse.json(
        { error: "Impossible de vérifier la disponibilité du pseudo." },
        { status: 500 }
      );
    }

    if (existingProfile) {
      return NextResponse.json(
        { error: "Ce pseudo est déjà utilisé." },
        { status: 409 }
      );
    }

    // Adresse technique interne, jamais demandée à l'utilisateur
    const internalEmail = `${username}@accounts.tribune.invalid`;

    // Création du compte Supabase
    const { data: authData, error: authError } =
      await admin.auth.admin.createUser({
        email: internalEmail,
        password,
        email_confirm: true,
        user_metadata: {
          username,
        },
      });

    if (authError || !authData.user) {
      console.error("Erreur création compte :", authError);

      return NextResponse.json(
        { error: "Impossible de créer ce compte." },
        { status: 400 }
      );
    }

    const userId = authData.user.id;

    try {
      // Générer et chiffrer la clé de récupération
      const recoveryKey = generateRecoveryKey();
      const encryptedKey = encryptRecoveryKey(recoveryKey);

      const { error: recoveryError } = await admin
        .from("recovery_keys")
        .insert({
          user_id: userId,
          ...encryptedKey,
        });

      if (recoveryError) {
        throw recoveryError;
      }
    } catch (error) {
      console.error("Erreur création clé de récupération :", error);

      // Supprimer le compte si sa clé n'a pas pu être enregistrée
      await admin.auth.admin.deleteUser(userId);

      return NextResponse.json(
        { error: "Impossible de finaliser la création du compte." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Ton compte TRIBUNE a été créé. Tu peux maintenant te connecter.",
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
