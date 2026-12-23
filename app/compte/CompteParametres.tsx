
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type ProfileField = "username" | "password";

export default function CompteParametres() {
  const [userId, setUserId] = useState("");
  const [username, setUsername] = useState("");

  const [activeField, setActiveField] = useState<ProfileField | null>(null);
  const [newValue, setNewValue] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [loading, setLoading] = useState(true);

  const [recoveryKey, setRecoveryKey] = useState("");
  const [loadingRecoveryKey, setLoadingRecoveryKey] = useState(true);
  const [showRecoveryKey, setShowRecoveryKey] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const supabase = createClient();

      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) {
        window.location.href = "/connexion";
        return;
      }

      setUserId(user.id);

      const { data } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .maybeSingle();

      setUsername(data?.username || "");
      setLoading(false);

      loadRecoveryKey();
    }

    async function loadRecoveryKey() {
      setLoadingRecoveryKey(true);
      setRecoveryMessage("");

      try {
        const response = await fetch("/api/account/recovery-key", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          setRecoveryMessage(
            data.error || "Impossible de charger la clé de récupération."
          );
          return;
        }

        setRecoveryKey(data.recoveryKey || "");
      } catch {
        setRecoveryMessage(
          "Impossible de contacter le serveur pour récupérer ta clé."
        );
      } finally {
        setLoadingRecoveryKey(false);
      }
    }

    loadProfile();
  }, []);

  function openEditor(field: ProfileField) {
    setActiveField(field);
    setProfileMessage("");
    setNewValue(field === "username" ? username : "");
    setConfirmPassword("");
  }

  async function saveProfile() {
    if (!activeField || !userId) return;

    const supabase = createClient();

    setSavingProfile(true);
    setProfileMessage("");

    if (activeField === "username") {
      const cleanUsername = newValue.trim();

      if (!/^[a-z0-9._]{3,20}$/.test(cleanUsername)) {
        setProfileMessage(
          "Le pseudo doit contenir 3 à 20 caractères : lettres minuscules, chiffres, points ou tirets bas."
        );
        setSavingProfile(false);
        return;
      }

      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .ilike("username", cleanUsername)
        .neq("id", userId)
        .maybeSingle();

      if (existing) {
        setProfileMessage("Ce pseudo est déjà utilisé.");
        setSavingProfile(false);
        return;
      }

      const { error } = await supabase
        .from("profiles")
        .upsert(
          { id: userId, username: cleanUsername },
          { onConflict: "id" }
        );

      if (error) {
        setProfileMessage("Erreur : " + error.message);
        setSavingProfile(false);
        return;
      }

      await supabase.auth.updateUser({
        data: { username: cleanUsername },
      });

      setUsername(cleanUsername);
      setProfileMessage("Pseudo modifié.");
    }

    if (activeField === "password") {
      if (newValue.length < 8 || newValue.length > 128) {
        setProfileMessage(
          "Le mot de passe doit contenir entre 8 et 128 caractères."
        );
        setSavingProfile(false);
        return;
      }

      if (newValue !== confirmPassword) {
        setProfileMessage("Les deux mots de passe ne correspondent pas.");
        setSavingProfile(false);
        return;
      }

      const { error } = await supabase.auth.updateUser({
        password: newValue,
      });

      if (error) {
        setProfileMessage("Erreur : " + error.message);
        setSavingProfile(false);
        return;
      }

      setProfileMessage("Mot de passe modifié.");
    }

    setSavingProfile(false);
    setNewValue("");
    setConfirmPassword("");
    setActiveField(null);
  }

  async function copyRecoveryKey() {
    if (!recoveryKey) return;

    try {
      await navigator.clipboard.writeText(recoveryKey);
      setRecoveryMessage("Clé copiée dans le presse-papiers.");
    } catch {
      setRecoveryMessage("Impossible de copier la clé automatiquement.");
    }
  }

  if (loading) {
    return (
      <section className="accountSettings">
        <p className="muted">Chargement des paramètres...</p>
      </section>
    );
  }

  return (
    <>
      <section className="accountSettings">
        <h2 className="settingsTitle">PARAMÈTRES DU COMPTE</h2>

        <div className="settingsList">
          <div className="settingRow">
            <div>
              <span className="eyebrow">PSEUDO</span>
              <p>{username || "Aucun pseudo renseigné"}</p>
            </div>

            <button onClick={() => openEditor("username")}>
              MODIFIER
            </button>
          </div>

          <div className="settingRow">
            <div>
              <span className="eyebrow">MOT DE PASSE</span>
              <p>••••••••••••</p>
            </div>

            <button onClick={() => openEditor("password")}>
              MODIFIER
            </button>
          </div>
        </div>

        {profileMessage && (
          <p className="profileMessage">{profileMessage}</p>
        )}

        <div className="recoverySection">
          <span className="eyebrow">SÉCURITÉ DU COMPTE</span>

          <h3>CLÉ DE RÉCUPÉRATION TRIBUNE</h3>

          <p className="recoveryDescription">
            Cette clé te permet de récupérer ton compte si tu oublies ton
            mot de passe. Conserve-la dans un endroit sûr et ne la partage
            avec personne.
          </p>

          <div className="recoveryKeyBox">
            {loadingRecoveryKey ? (
              <p>Chargement de ta clé...</p>
            ) : recoveryKey ? (
              <span>
                {showRecoveryKey
                  ? recoveryKey
                  : "••••-••••-••••-••••-••••"}
              </span>
            ) : (
              <p>Clé indisponible.</p>
            )}
          </div>

          {recoveryKey && (
            <div className="recoveryActions">
              <button
                onClick={() => setShowRecoveryKey(!showRecoveryKey)}
              >
                {showRecoveryKey ? "MASQUER" : "AFFICHER"}
              </button>

              <button onClick={copyRecoveryKey}>
                COPIER LA CLÉ
              </button>
            </div>
          )}

          {recoveryMessage && (
            <p className="profileMessage">{recoveryMessage}</p>
          )}

          <p className="recoveryWarning">
            ATTENTION : si tu perds cette clé et ton mot de passe, tu ne
            pourras plus récupérer ton compte.
          </p>
        </div>
      </section>

      {activeField && (
        <div
          className="settingsOverlay"
          onClick={() => setActiveField(null)}
        >
          <div
            className="settingsModal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="settingsClose"
              onClick={() => setActiveField(null)}
            >
              ×
            </button>

            <p className="eyebrow">PARAMÈTRES DU COMPTE</p>

            <h2>
              {activeField === "username"
                ? "Modifier mon pseudo"
                : "Modifier mon mot de passe"}
            </h2>

            <label>
              {activeField === "username"
                ? "NOUVEAU PSEUDO"
                : "NOUVEAU MOT DE PASSE"}
            </label>

            <input
              type={activeField === "password" ? "password" : "text"}
              value={newValue}
              onChange={(event) => setNewValue(event.target.value)}
              placeholder={
                activeField === "username"
                  ? "Mon pseudo"
                  : "Nouveau mot de passe"
              }
            />

            {activeField === "password" && (
              <>
                <label>CONFIRMER LE MOT DE PASSE</label>

                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  placeholder="Confirmer le mot de passe"
                />
              </>
            )}

            {profileMessage && (
              <p className="profileMessage">{profileMessage}</p>
            )}

            <button
              className="saveProfileButton"
              onClick={saveProfile}
              disabled={savingProfile}
            >
              {savingProfile ? "ENREGISTREMENT..." : "ENREGISTRER"}
            </button>
          </div>
        </div>
      )}

      <style jsx>{`
        .accountSettings {
          padding: 20px 6vw 45px;
        }

        .settingsTitle {
          font-size: 16px;
          letter-spacing: 1px;
          margin-bottom: 20px;
        }

        .settingsList {
          max-width: 850px;
          border-top: 1px solid #333;
        }

        .settingRow {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          padding: 20px 0;
          border-bottom: 1px solid #333;
        }

        .settingRow p {
          margin: 8px 0 0;
          color: white;
          font-size: 14px;
        }

        .settingRow button {
          background: transparent;
          color: white;
          border: 1px solid #555;
          padding: 10px 15px;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .profileMessage {
          color: #ddd;
          font-size: 13px;
          max-width: 600px;
          line-height: 1.6;
        }

        .recoverySection {
          max-width: 850px;
          margin-top: 45px;
          padding-top: 25px;
          border-top: 1px solid #333;
        }

        .recoverySection h3 {
          font-size: 14px;
          letter-spacing: 1px;
          margin: 15px 0;
        }

        .recoveryDescription {
          color: #aaa;
          font-size: 13px;
          line-height: 1.7;
          max-width: 600px;
        }

        .recoveryKeyBox {
          margin-top: 20px;
          padding: 18px;
          background: #111;
          border: 1px solid #444;
          color: white;
          font: 15px 'DM Mono', monospace;
          letter-spacing: 2px;
          overflow-wrap: anywhere;
        }

        .recoveryKeyBox p {
          margin: 0;
          color: #aaa;
          font: 13px Arial, sans-serif;
          letter-spacing: normal;
        }

        .recoveryActions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 15px;
        }

        .recoveryActions button {
          background: transparent;
          color: white;
          border: 1px solid #555;
          padding: 10px 15px;
          font: 10px 'DM Mono', monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .recoveryWarning {
          margin-top: 20px;
          color: #c98b70;
          font-size: 11px;
          line-height: 1.7;
          max-width: 600px;
        }

        .settingsOverlay {
          position: fixed;
          inset: 0;
          z-index: 1100;
          background: rgba(0, 0, 0, 0.94);
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px;
        }

        .settingsModal {
          position: relative;
          width: 100%;
          max-width: 450px;
          background: #111;
          border: 1px solid #333;
          padding: 35px;
        }

        .settingsModal h2 {
          font-size: 22px;
          font-weight: 400;
          margin: 15px 0 30px;
        }

        .settingsModal label {
          display: block;
          margin-top: 20px;
          font-size: 10px;
          letter-spacing: 1px;
          color: #aaa;
        }

        .settingsModal input {
          display: block;
          width: 100%;
          box-sizing: border-box;
          margin-top: 10px;
          padding: 14px;
          background: #1a1a1a;
          border: 1px solid #444;
          color: white;
          font: 14px Arial, sans-serif;
          outline: none;
        }

        .settingsClose {
          position: absolute;
          right: 18px;
          top: 12px;
          color: white;
          background: transparent;
          border: none;
          font-size: 26px;
          cursor: pointer;
        }

        .saveProfileButton {
          width: 100%;
          margin-top: 25px;
          padding: 15px;
          color: white;
          background: #222;
          border: 1px solid #666;
          font: 11px 'DM Mono', monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        @media (max-width: 600px) {
          .settingsModal {
            padding: 25px;
          }

          .settingRow {
            gap: 12px;
          }
        }
      `}</style>
    </>
  );
}
