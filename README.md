# MÉMOIRE.

MVP Next.js + Supabase : fil public, galerie, comptes pseudo/mot de passe et dépôt de médias.

## Démarrage
1. Installer Node.js 20+.
2. Créer un projet Supabase.
3. Dans Supabase > SQL Editor, exécuter `supabase/schema.sql`.
4. Dans Supabase > Authentication > Providers > Email, désactiver la confirmation e-mail. L'application utilise un identifiant e-mail technique `pseudo@memoire.local` : aucune adresse n'est demandée à l'utilisateur. Ce choix implique qu'il n'y a pas de récupération de mot de passe par e-mail.
5. Copier `.env.example` vers `.env.local` et renseigner l'URL Supabase et la clé anon publique.
6. Exécuter `npm install`, puis `npm run dev`.

## À compléter avant ouverture publique
- Ajouter une modération et un flux de signalement.
- Ajouter limites anti-spam / anti-bot et validation des fichiers côté serveur.
- Configurer sauvegardes, règles de conservation et procédure de retrait légal.
- Tester les règles RLS et la sécurité des comptes.
- Ne pas afficher les lieux trop précis ni les métadonnées EXIF/GPS. Le traitement EXIF doit être ajouté avant publication.
- Pour une vraie récupération de compte sans e-mail : prévoir des codes de récupération générés à l'inscription et stockés sous forme hachée.

Le projet n'est pas encore hébergé et nécessite les identifiants de ton propre projet Supabase.
