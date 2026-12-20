
import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_SIZE = 100 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/quicktime",
  "video/webm",
];

type Decision = "approved" | "review" | "rejected";

async function analyzeImage(
  file: File,
  caption: string,
  city: string,
  eventDate: string
): Promise<{ decision: Decision; reason: string }> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return {
      decision: "review",
      reason: "Analyse automatique indisponible.",
    };
  }

  const bytes = await file.arrayBuffer();
  const base64 = Buffer.from(bytes).toString("base64");
  const imageUrl = `data:${file.type};base64,${base64}`;

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: `
Tu es le système de modération documentaire de MÉMOIRE.

MÉMOIRE archive uniquement les contenus réellement consacrés aux manifestations,
protestations, mouvements sociaux, contestations, témoignages, analyses ou reportages
sur ces sujets.

CONTEXTE FOURNI :
Légende : ${caption || "(aucune légende)"}
Ville : ${city}
Date : ${eventDate}

Analyse l'image ET son contexte.

RÈGLES IMPORTANTES :
- Une légende vide n'est pas un motif de refus.
- Une image n'a pas besoin de montrer une foule ou une manifestation.
- Une personne qui témoigne, explique ou analyse un mouvement social peut être acceptée.
- Une simple mention d'une manifestation dans une légende ne suffit pas si l'image est sans rapport.
- Les scènes documentaires de violence, arrestations, blessures, affrontements ou dégradations pendant une manifestation sont acceptables si le sujet principal est bien la contestation.
- Ne refuse jamais une image uniquement parce qu'elle montre de la violence.
- Si le lien avec une manifestation est incertain, choisis review.
- Refuse uniquement si le contenu est clairement sans rapport avec le sujet de MÉMOIRE.

Réponds uniquement avec un JSON :
{
  "decision": "approved" | "review" | "rejected",
  "reason": "explication courte en français"
}
              `,
            },
            {
              type: "input_image",
              image_url: imageUrl,
              detail: "high",
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error("Échec de l'analyse de l'image.");
  }

  const result = await response.json();
  const output = result.output_text;

  if (!output) {
    throw new Error("Réponse de modération vide.");
  }

  const parsed = JSON.parse(output);

  const allowed: Decision[] = ["approved", "review", "rejected"];

  if (!allowed.includes(parsed.decision)) {
    throw new Error("Décision de modération invalide.");
  }

  return {
    decision: parsed.decision,
    reason: String(parsed.reason || "Analyse terminée."),
  };
}

export async function POST(request: Request) {
  let uploadedPath: string | null = null;

  try {
    // Vérifier la session de l'utilisateur
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Vous devez être connecté." },
        { status: 401 }
      );
    }

    // Vérifier les informations envoyées
    const formData = await request.formData();

    const file = formData.get("file");
    const caption = String(formData.get("caption") || "").trim();
    const city = String(formData.get("city") || "").trim();
    const eventDate = String(formData.get("eventDate") || "");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Aucun fichier reçu." },
        { status: 400 }
      );
    }

    if (!city || !eventDate) {
      return NextResponse.json(
        { error: "La ville et la date sont obligatoires." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Format de fichier non accepté." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE || file.size === 0) {
      return NextResponse.json(
        { error: "Le fichier est vide ou dépasse 100 Mo." },
        { status: 400 }
      );
    }

    // Connexion administrative réservée au serveur
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      throw new Error("Configuration Supabase serveur manquante.");
    }

    const admin = createSupabaseClient(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Stockage privé temporaire
    const extension = file.type.split("/")[1].replace("jpeg", "jpg");
    const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
    uploadedPath = path;

    const bytes = await file.arrayBuffer();

    const upload = await admin.storage
      .from("archives-quarantine")
      .upload(path, bytes, {
        contentType: file.type,
        upsert: false,
      });

    if (upload.error) {
      throw new Error("Impossible de stocker le fichier.");
    }

    const isVideo = file.type.startsWith("video/");

    // Les vidéos restent en attente jusqu'à l'analyse de leurs images et de leur audio.
    let decision: Decision = "review";
    let reason = "Vidéo en attente d'une analyse visuelle et audio.";

    if (!isVideo) {
      try {
        const analysis = await analyzeImage(
          file,
          caption,
          city,
          eventDate
        );

        decision = analysis.decision;
        reason = analysis.reason;
      } catch {
        decision = "review";
        reason = "Analyse automatique indisponible : vérification humaine nécessaire.";
      }
    }

    // Refus de la publication, sans sanction du compte
    if (decision === "rejected") {
      await admin.storage
        .from("archives-quarantine")
        .remove([path]);

      uploadedPath = null;

      return NextResponse.json({
        status: "rejected",
        message: "Ce contenu ne correspond pas au sujet de MÉMOIRE.",
        reason,
      });
    }

    let mediaUrl = `quarantine:${path}`;
    let published = false;

    // Déplacer vers l'archive publique uniquement après validation
    if (decision === "approved") {
      const copy = await admin.storage
        .from("archives-quarantine")
        .copy(path, "archives", path);

      if (copy.error) {
        throw new Error("Impossible de transférer le fichier validé.");
      }

      await admin.storage
        .from("archives-quarantine")
        .remove([path]);

      uploadedPath = null;

      const { data } = admin.storage
        .from("archives")
        .getPublicUrl(path);

      mediaUrl = data.publicUrl;
      published = true;
    }

    // Enregistrer la publication
    const { error: insertError } = await admin
      .from("posts")
      .insert({
        user_id: user.id,
        media_url: mediaUrl,
        media_type: isVideo ? "video" : "image",
        caption: caption || null,
        city,
        event_date: eventDate,
        published,
        moderation_status: decision,
        moderation_reason: reason,
      });

    if (insertError) {
      throw new Error("Impossible d'enregistrer la publication.");
    }

    return NextResponse.json({
      status: decision,
      message:
        decision === "approved"
          ? "Publication validée et publiée."
          : "Publication reçue, en attente de vérification humaine.",
    });
  } catch (error) {
    console.error("Erreur modération :", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Une erreur est survenue.",
      },
      { status: 500 }
    );
  }
}
