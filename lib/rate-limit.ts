
import { createHash } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export async function checkRateLimit(
  request: Request,
  action: "login" | "signup",
  limit: number,
  windowSeconds: number
) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");

  const ip = forwardedFor?.split(",")[0]?.trim() || realIp?.trim();

  if (!ip) {
    console.error("Adresse IP introuvable pour le contrôle anti-abus.");
    return { allowed: false, unavailable: true };
  }

  const ipHash = createHash("sha256").update(ip).digest("hex");
  const rateKey = `${action}:${ipHash}`;

  try {
    const admin = createAdminClient();

    const { data, error } = await admin.rpc("check_api_rate_limit", {
      p_rate_key: rateKey,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });

    if (error) {
      console.error("Erreur du limiteur :", error);
      return { allowed: false, unavailable: true };
    }

    return { allowed: data === true, unavailable: false };
  } catch (error) {
    console.error("Erreur du limiteur :", error);
    return { allowed: false, unavailable: true };
  }
}
