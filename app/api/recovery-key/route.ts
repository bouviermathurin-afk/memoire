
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
  try {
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

    const admin = createAdminClient();

    const { data: storedKey, error: keyError } = await admin
      .from("recovery_keys")
      .select("encrypted_key, nonce, auth_tag")
      .eq("user_id", user.id)
      .maybeSingle();

    if (keyError) {
      console.error("Erreur lecture clé :", keyError);

      return NextResponse.json(
        { error: "Impossible de récupérer ta clé." },
        { status: 500 }
      );
    }

    if (storedKey) {
      const recoveryKey = decryptRecoveryKey(storedKey);

      return NextResponse.json({
        success: true,
        recoveryKey,
      });
    }

    const recoveryKey = generateRecoveryKey();
    const encryptedKey = encryptRecoveryKey(recoveryKey);

    const { error: insertError } = await admin
      .from("recovery_keys")
      .insert({
        user_id: user.id,
        ...encryptedKey,
      });

    if (insertError) {
      console.error("Erreur création clé :", insertError);

      return NextResponse.json(
        { error: "Impossible de créer ta clé." },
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
      { error: "Une erreur est survenue." },
      { status: 500 }
    );
  }
}
