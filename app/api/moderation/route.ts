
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

function jsonResponse(
  status: number,
  message: string,
  extra: Record<string, unknown> = {}
) {
  return NextResponse.json(
    { message, ...extra },
    { status }
  );
}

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

  const response = await fetch(
    "https://api.openai.com/v1/responses",
    {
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

MÉMOIRE archive uniquement les contenus réellement consacrés aux :
- manifestations et protestations ;
- mouvements sociaux ;
- contestations ;
- témoignages liés à ces événements ;
- analyses et reportages sur ces sujets.

CONTEXTE :
Légende : ${caption || "(aucune légende)"}
Ville : ${city}
Date : ${eventDate}

RÈGLES :
1. Une légende vide n'est pas un motif de refus.
2. Une foule ou une manifestation n'a pas besoin d'être visible.
3. Une personne qui témoigne, explique ou analyse un mouvement social peut être acceptée.
4. Une simple mention d'une manifestation dans une légende ne suffit pas si l'image est sans rapport.
5. Les images documentaires de violences, arrestations, blessures, affrontements ou dégradations pendant une manifestation sont acceptables si le sujet principal est bien la contestation.
6. Ne refuse jamais une image uniquement parce qu'elle montre de la violence.
7. Si le rapport avec le sujet est incertain, choisis review.
8. Refuse uniquement les contenus clairement sans rapport avec MÉMOIRE.

Réponds uniquement en JSON :
{
  "decision": "approved" | "review" | "rejected",
  "reason": "explication courte en français"
}
                `,
              },
              {
                type: "input_image",
                image_url: `data:${file.type};base64,${base64}`,
                detail: "high",
              },
            ],
          },
        ],
      }),
    }
  );

  if (!response.ok) {
    throw new Error("Erreur pendant l'analyse OpenAI.");
  }

  const result = await response.json();

  if (!result.output_text) {
    throw new Error("Réponse OpenAI vide.");
  }

  let parsed;

  try {
    parsed = JSON.parse(result.output_text);
  } catch {
    throw new Error("Réponse de modération illisible.");
  }

  const validDecisions: Decision[] = [
    "approved",
    "review",
    "rejected",
  ];

  if (!validDecisions.includes(parsed.decision)) {
    throw new Error("Décision de modération invalide.");
  }

  return {
    decision: parsed.decision,
    reason: String(parsed.reason || "Analyse terminée."),
  };
}

export async function POST(request: Request) {
  let uploadedPath: string | null = null;
  let publicUploadedPath: string | null = null;

  try {
    // 1. Vérifier la connexion
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse(401, "Vous devez être connecté.");
    }

    // 2. Récupérer le formulaire
    const formData = await request.formData();

    const file = formData.get("file");
    const caption = String(formData.get("caption") || "").trim();
    const city = String(formData.get("city") || "").trim();
    const eventDate = String(formData.get("eventDate") || "");

    if (!(file instanceof File)) {
      return jsonResponse(400, "Aucun fichier reçu.");
    }

    if (!city || !eventDate) {
      return jsonResponse(400, "La ville et la date sont obligatoires.");
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) ||
      Number.isNaN(Date.parse(`${eventDate}T00:00:00`))
    ) {
      return jsonResponse(400, "La date est invalide.");
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return jsonResponse(400, "Format de fichier non accepté.");
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return jsonResponse(400, "Fichier vide ou supérieur à 100 Mo.");
    }

    // 3. Connexion administrative Supabase
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      throw new Error("Configuration Supabase serveur manquante.");
    }

    const admin = createSupabaseClient(
      supabaseUrl,
      serviceKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // 4. Stocker le fichier dans le bucket privé
    const extension = file.name.split(".").pop()?.toLowerCase() || "bin";
    const path = `${user.id}/${crypto.randomUUID()}.${extension}`;

    const bytes = await file.arrayBuffer();

    const { error: uploadError } = await admin.storage
      .from("archives-quarantine")
      .upload(path, bytes, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Impossible de stocker le fichier : ${uploadError.message}`);
    }

    uploadedPath = path;

    // 5. Modération
    const isVideo = file.type.startsWith("video/");

    let decision: Decision = "review";
    let reason = "Vidéo en attente d'analyse visuelle et audio.";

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
      } catch (error) {
        console.error("Erreur OpenAI :", error);

        decision = "review";
        reason = "Analyse indisponible : vérification humaine nécessaire.";
      }
    }

    // 6. Refuser les contenus hors sujet
    if (decision === "rejected") {
      const { error: removeError } = await admin.storage
        .from("archives-quarantine")
        .remove([path]);

      if (removeError) {
        throw new Error("Impossible de supprimer le fichier refusé.");
      }

      uploadedPath = null;

      return jsonResponse(200, "Contenu refusé.", {
        status: "rejected",
        reason,
      });
    }

    let mediaUrl = `quarantine:${path}`;
    let published = false;

    // 7. Transférer les contenus approuvés
    if (decision === "approved") {
      const { data: privateFile, error: downloadError } =
        await admin.storage
          .from("archives-quarantine")
          .download(path);

      if (downloadError || !privateFile) {
        throw new Error("Impossible de récupérer le fichier validé.");
      }

      const { error: publicUploadError } = await admin.storage
        .from("archives")
        .upload(path, privateFile, {
          contentType: file.type,
          upsert: false,
        });

      if (publicUploadError) {
        throw new Error("Impossible de transférer le fichier validé.");
      }

      publicUploadedPath = path;

      const { error: removeError } = await admin.storage
        .from("archives-quarantine")
        .remove([path]);

      if (removeError) {
        throw new Error("Impossible de finaliser le transfert.");
      }

      uploadedPath = null;

      const { data } = admin.storage
        .from("archives")
        .getPublicUrl(path);

      mediaUrl = data.publicUrl;
      published = true;
    }

    // 8. Enregistrer la publication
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
      console.error("ERREUR SUPABASE INSERT :", {
        message: insertError.message,
        details: insertError.details,
        hint: insertError.hint,
        code: insertError.code,
      });

      throw new Error(
        `Impossible d'enregistrer la publication : ${insertError.message}`
      );
    }

    // Le fichier est maintenant associé à une publication enregistrée.
    uploadedPath = null;
    publicUploadedPath = null;

    return jsonResponse(
      200,
      decision === "approved"
        ? "Publication validée et publiée."
        : "Publication reçue, en attente de vérification.",
      { status: decision }
    );

  } catch (error) {
    console.error("Erreur API modération :", error);

    // Nettoyer les fichiers si l'enregistrement a échoué.
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

      if (supabaseUrl && serviceKey) {
        const admin = createSupabaseClient(
          supabaseUrl,
          serviceKey,
          {
            auth: {
              autoRefreshToken: false,
              persistSession: false,
            },
          }
        );

        if (uploadedPath) {
          await admin.storage
            .from("archives-quarantine")
            .remove([uploadedPath]);
        }

        if (publicUploadedPath) {
          await admin.storage
            .from("archives")
            .remove([publicUploadedPath]);
        }
      }
    } catch (cleanupError) {
      console.error("Erreur nettoyage fichiers :", cleanupError);
    }

    return jsonResponse(
      500,
      error instanceof Error
        ? error.message
        : "Une erreur est survenue."
    );
  }
}
