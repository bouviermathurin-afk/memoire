
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function CompteParametres() {
  const [username, setUsername] = useState("");
  const [activeEditor, setActiveEditor] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [profileMessage, setProfileMessage] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [loading, setLoading] = useState(true);

  const [recoveryKey, setRecoveryKey] = useState("");
  const [showRecoveryKey, setShowRecoveryKey] = useState(false);
  const [loadingRecoveryKey, setLoadingRecoveryKey] = useState(true);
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

      const { data } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .maybeSingle();

      setUsername(data?.username || "");
      setLoading(false);

      await loadRecoveryKey();
    }

    async function loadRecoveryKey() {
      setLoadingRecoveryKey(true);
      setRecoveryMessage("");

      try {
        const response = await fetch("/api/recovery-key", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success || !data.recoveryKey) {
          throw new Error(
            data.error || "Impossible de charger la clé de récupération."
          );
        }

        setRecoveryKey(data.recoveryKey);
      } catch (error) {
        setRecoveryMessage(
          error instanceof Error
            ? error.message
            : "Impossible de charger la clé de récupération."
        );
      } finally {
        setLoadingRecoveryKey(false);
      }
    }

    loadProfile();
  }, []);

  function openEditor() {
    setActiveEditor(true);
    setProfileMessage("");
    setNewPassword("");
    setConfirmPassword("");
  }

  async function savePassword() {
    if (savingProfile) return;

    setSavingProfile(true);
    setProfileMessage("");

    if (newPassword.length < 8) {
      setProfileMessage(
        "Le mot de passe doit contenir au moins 8 caractères."
      );
      setSavingProfile(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      setProfileMessage("Les deux mots de passe ne correspondent pas.");
      setSavingProfile(false);
      return;
    }

    const supabase = createClient();

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      setProfileMessage("Erreur : " + error.message);
      setSavingProfile(false);
      return;
    }

    setProfileMessage("Mot de passe modifié avec succès.");
    setNewPassword("");
    setConfirmPassword("");
    setActiveEditor(false);
    setSavingProfile(false);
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
          </div>

          <div className="settingRow">
            <div>
              <span className="eyebrow">MOT DE PASSE</span>
              <p>••••••••••••</p>
            </div>

            <button onClick={openEditor}>
              MODIFIER
            </button>
          </div>
        </div>

        {profileMessage && (
          <p className="profileMessage">{profileMessage}</p>
        )}
      </section>

      <section className="recoverySection">
        <h2 className="recoveryTitle">
          CLÉ DE RÉCUPÉRATION TRIBUNE
        </h2>

        <p className="recoveryDescription">
          Cette clé permet de récupérer ton compte si tu oublies ton mot de
          passe. Conserve-la dans un endroit sûr et ne la communique à personne.
        </p>

        {loadingRecoveryKey ? (
          <p className="recoveryStatus">Chargement de ta clé...</p>
        ) : recoveryKey ? (
          <>
            <div className="recoveryKeyBox">
              <span>
                {showRecoveryKey
                  ? recoveryKey
                  : "••••-••••-••••-••••-••••"}
              </span>
            </div>

            <div className="recoveryActions">
              <button
                type="button"
                onClick={() => setShowRecoveryKey(!showRecoveryKey)}
              >
                {showRecoveryKey ? "MASQUER" : "AFFICHER"}
              </button>

              <button
                type="button"
                onClick={copyRecoveryKey}
              >
                COPIER
              </button>
            </div>
          </>
        ) : (
          <p className="recoveryStatus">
            {recoveryMessage || "Clé de récupération indisponible."}
          </p>
        )}

        {recoveryMessage && recoveryKey && (
          <p className="recoveryStatus">{recoveryMessage}</p>
        )}
      </section>

      {activeEditor && (
        <div
          className="settingsOverlay"
          onClick={() => setActiveEditor(false)}
        >
          <div
            className="settingsModal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="settingsClose"
              onClick={() => setActiveEditor(false)}
            >
              ×
            </button>

            <p className="eyebrow">PARAMÈTRES DU COMPTE</p>

            <h2>Modifier mon mot de passe</h2>

            <label>NOUVEAU MOT DE PASSE</label>
            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Nouveau mot de passe"
            />

            <label>CONFIRMER LE MOT DE PASSE</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) =>
                setConfirmPassword(event.target.value)
              }
              placeholder="Confirmer le mot de passe"
            />

            {profileMessage && (
              <p className="profileMessage">{profileMessage}</p>
            )}

            <button
              className="saveProfileButton"
              onClick={savePassword}
              disabled={savingProfile}
            >
              {savingProfile ? "ENREGISTREMENT..." : "ENREGISTRER"}
            </button>
          </div>
        </div>
      )}

      <style jsx>{`
        .accountSettings {
          padding: 20px 6vw 25px;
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
          font: 10px "DM Mono", monospace;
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
          padding: 20px 6vw 45px;
          max-width: 850px;
        }

        .recoveryTitle {
          color: #e53935;
          font-size: 16px;
          letter-spacing: 1px;
          margin-bottom: 15px;
        }

        .recoveryDescription {
          color: #aaa;
          font-size: 13px;
          line-height: 1.7;
          max-width: 600px;
          margin-bottom: 20px;
        }

        .recoveryKeyBox {
          padding: 17px;
          background: #111;
          border: 1px solid #444;
          color: white;
          font: 14px "DM Mono", monospace;
          letter-spacing: 1px;
          overflow-wrap: anywhere;
        }

        .recoveryActions {
          display: flex;
          gap: 10px;
          margin-top: 12px;
        }

        .recoveryActions button {
          background: transparent;
          color: white;
          border: 1px solid #555;
          padding: 10px 15px;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .recoveryStatus {
          color: #bbb;
          font-size: 12px;
          line-height: 1.6;
          margin-top: 12px;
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
          font: 11px "DM Mono", monospace;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .saveProfileButton:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        @media (max-width: 600px) {
          .settingsModal {
            padding: 25px;
          }
        }
      `}</style>
    </>
  );
}
