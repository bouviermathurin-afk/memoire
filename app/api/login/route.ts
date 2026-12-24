
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const rateLimit = await checkRateLimit(request, "login", 10, 900);

    if (rateLimit.unavailable) {
      return NextResponse.json(
        { error: "Le service est temporairement indisponible. Réessaie plus tard." },
        { status: 503 }
      );
    }

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Trop de tentatives de connexion. Réessaie dans 15 minutes." },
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
        { error: "Pseudo ou mot de passe incorrect." },
        { status: 401 }
      );
    }

    if (!password || password.length > 128) {
      return NextResponse.json(
        { error: "Pseudo ou mot de passe incorrect." },
        { status: 401 }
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
        { error: "Pseudo ou mot de passe incorrect." },
        { status: 401 }
      );
    }

    const {
      data: { user },
      error: userError,
    } = await admin.auth.admin.getUserById(profile.id);

    if (userError || !user?.email) {
      return NextResponse.json(
        { error: "Pseudo ou mot de passe incorrect." },
        { status: 401 }
      );
    }

    const supabase = await createClient();

    const { error: loginError } =
      await supabase.auth.signInWithPassword({
        email: user.email,
        password,
      });

    if (loginError) {
      return NextResponse.json(
        { error: "Pseudo ou mot de passe incorrect." },
        { status: 401 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur connexion :", error);

    return NextResponse.json(
      { error: "Une erreur est survenue pendant la connexion." },
      { status: 500 }
    );
  }
}
