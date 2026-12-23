
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  decryptRecoveryKey,
  encryptRecoveryKey,
  generateRecoveryKey,
  verifyRecoveryKey,
} from "@/lib/supabase/recovery";
import { createHash } from "crypto";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const username =
      typeof body.username === "string" ? body.username.trim() : "";

    const recoveryKey =
      typeof body.recoveryKey === "string" ? body.recoveryKey.trim() : "";

    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

    if (!/^[a-z0-9._]{3,20}$/.test(username)) {
      return NextResponse.json(
        { error: "Informations de récupération invalides." },
        { status: 400 }
      );
    }

    if (!/^TRB-(?:[A-F0-9]{4}-){4}[A-F0-9]{4}$/i.test(recoveryKey)) {
      return NextResponse.json(
        { error: "Clé de récupération invalide." },
        { status: 400 }
      );
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      return NextResponse.json(
        { error: "Le nouveau mot de passe doit contenir entre 8 et 128 caractères." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("id")
      .eq("username", username)
      .maybeSingle();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: "Pseudo ou clé de récupération incorrect." },
        { status: 400 }
      );
    }

    const { data: storedKey, error: keyError } = await admin
      .from("recovery_keys")
      .select("encrypted_key, nonce, auth_tag")
      .eq("user_id", profile.id)
      .maybeSingle();

    if (keyError || !storedKey) {
      return NextResponse.json(
        { error: "Aucune clé de récupération disponible pour ce compte." },
        { status: 400 }
      );
    }

    const decryptedKey = decryptRecoveryKey(storedKey);

    if (!verifyRecoveryKey(recoveryKey, decryptedKey)) {
      const attemptKey = createHash("sha256")
        .update(`${username}:${request.headers.get("x-forwarded-for") || "unknown"}`)
        .digest("hex");

      await admin.from("recovery_attempts").insert({
        attempt_key: attemptKey,
      });

      const { count } = await admin
        .from("recovery_attempts")
        .select("id", { count: "exact", head: true })
        .eq("attempt_key", attemptKey)
        .gte(
          "attempted_at",
          new Date(Date.now() - 15 * 60 * 1000).toISOString()
        );

      if ((count || 0) >= 5) {
        return NextResponse.json(
          { error: "Trop de tentatives. Réessaie dans 15 minutes." },
          { status: 429 }
        );
      }

      return NextResponse.json(
        { error: "Pseudo ou clé de récupération incorrect." },
        { status: 400 }
      );
    }

    const { error: passwordError } =
      await admin.auth.admin.updateUserById(profile.id, {
        password: newPassword,
      });

    if (passwordError) {
      console.error("Erreur changement mot de passe :", passwordError);

      return NextResponse.json(
        { error: "Impossible de modifier le mot de passe." },
        { status: 500 }
      );
    }

    const newRecoveryKey = generateRecoveryKey();
    const encryptedNewKey = encryptRecoveryKey(newRecoveryKey);

    const { error: updateKeyError } = await admin
      .from("recovery_keys")
      .update(encryptedNewKey)
      .eq("user_id", profile.id);

    if (updateKeyError) {
      console.error("Erreur renouvellement clé :", updateKeyError);

      return NextResponse.json(
        {
          success: true,
          warning:
            "Mot de passe modifié, mais la clé de récupération n'a pas pu être renouvelée. Contacte l'assistance.",
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Mot de passe modifié. Ta nouvelle clé de récupération est disponible dans les paramètres de ton compte.",
    });
  } catch (error) {
    console.error("Erreur récupération :", error);

    return NextResponse.json(
      { error: "Une erreur est survenue pendant la récupération." },
      { status: 500 }
    );
  }
}
