
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  decryptRecoveryKey,
  encryptRecoveryKey,
  generateRecoveryKey,
} from "@/lib/supabase/recovery";

export const runtime = "nodejs";

export async function GET() {
  let stage = "initialisation";

  try {
    stage = "authentification";

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Tu dois être connecté." },
        { status: 401 }
      );
    }

    stage = "connexion administrateur Supabase";

    const admin = createAdminClient();

    stage = "lecture de la table recovery_keys";

    const { data: storedKey, error: keyError } = await admin
      .from("recovery_keys")
      .select("encrypted_key, nonce, auth_tag")
      .eq("user_id", user.id)
      .maybeSingle();

    if (keyError) {
      console.error("Erreur lecture clé :", keyError);

      return NextResponse.json(
        {
          error: "Impossible de récupérer ta clé.",
          diagnostic: stage,
          detail: keyError.message,
          code: keyError.code,
        },
        { status: 500 }
      );
    }

    if (storedKey) {
      stage = "déchiffrement de la clé";

      const recoveryKey = decryptRecoveryKey(storedKey);

      return NextResponse.json({
        success: true,
        recoveryKey,
      });
    }

    stage = "création de la clé";

    const recoveryKey = generateRecoveryKey();
    const encryptedKey = encryptRecoveryKey(recoveryKey);

    stage = "enregistrement dans recovery_keys";

    const { error: insertError } = await admin
      .from("recovery_keys")
      .insert({
        user_id: user.id,
        ...encryptedKey,
      });

    if (insertError) {
      console.error("Erreur création clé :", insertError);

      return NextResponse.json(
        {
          error: "Impossible de créer ta clé.",
          diagnostic: stage,
          detail: insertError.message,
          code: insertError.code,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      recoveryKey,
    });
  } catch (error) {
    console.error("Erreur clé de récupération :", error);

    return NextResponse.json(
      {
        error: "Une erreur est survenue.",
        diagnostic: stage,
        detail:
          error instanceof Error ? error.message : "Erreur inconnue",
      },
      { status: 500 }
    );
  }
}
