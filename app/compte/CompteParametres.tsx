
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
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [loading, setLoading] = useState(true);

  const [deleteStep, setDeleteStep] = useState(0);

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

  async function deleteAccount() {
    if (deletingAccount) return;

    setDeletingAccount(true);
    setProfileMessage("");

    try {
      const response = await fetch("/api/delete-account", {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setProfileMessage(
          result.error || "Impossible de supprimer ton compte."
        );
        setDeletingAccount(false);
        setDeleteStep(0);
        return;
      }

      const supabase = createClient();

      await supabase.auth.signOut({ scope: "local" });

      window.location.replace("/");
    } catch {
      setProfileMessage(
        "Le compte a peut-être été supprimé, mais la redirection a échoué. Retourne à l'accueil."
      );
      setDeletingAccount(false);
      setDeleteStep(0);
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

        <div className="dangerZone">
          <h3>Supprimer mon compte</h3>

          <p>
            Cette action supprimera définitivement ton compte, tes
            publications, tes messages, tes réponses, tes likes et les
            forums que tu as créés. Cette opération est irréversible.
          </p>

          <button
            className="deleteAccountButton"
            onClick={() => setDeleteStep(1)}
            disabled={deletingAccount}
          >
            {deletingAccount
              ? "SUPPRESSION EN COURS..."
              : "SUPPRIMER DÉFINITIVEMENT MON COMPTE"}
          </button>
        </div>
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

      {deleteStep > 0 && (
        <div
          className="settingsOverlay"
          onClick={() => {
            if (!deletingAccount) setDeleteStep(0);
          }}
        >
          <div
            className="settingsModal deleteModal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="settingsClose"
              onClick={() => setDeleteStep(0)}
              disabled={deletingAccount}
            >
              ×
            </button>

            <p className="eyebrow">ZONE DE SUPPRESSION</p>

            {deleteStep === 1 ? (
              <>
                <h2>Supprimer mon compte ?</h2>

                <p className="deleteDescription">
                  Attention : cette action est définitive.
                </p>

                <p className="deleteDescription">
                  Ton compte, tes publications, tes messages, tes réponses,
                  tes likes et les forums que tu as créés seront supprimés.
                </p>

                <p className="deleteWarning">
                  Cette opération est irréversible.
                </p>

                <div className="confirmationActions">
                  <button
                    className="cancelButton"
                    onClick={() => setDeleteStep(0)}
                  >
                    ANNULER
                  </button>

                  <button
                    className="confirmDeleteButton"
                    onClick={() => setDeleteStep(2)}
                  >
                    CONTINUER
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2>Dernière confirmation.</h2>

                <p className="deleteDescription">
                  Tu es sur le point de supprimer définitivement ton compte
                  TRIBUNE.
                </p>

                <p className="deleteWarning">
                  Tu ne pourras pas récupérer ton compte ni tes données.
                </p>

                <div className="confirmationActions">
                  <button
                    className="cancelButton"
                    onClick={() => setDeleteStep(0)}
                    disabled={deletingAccount}
                  >
                    ANNULER
                  </button>

                  <button
                    className="confirmDeleteButton"
                    onClick={deleteAccount}
                    disabled={deletingAccount}
                  >
                    {deletingAccount
                      ? "SUPPRESSION..."
                      : "SUPPRIMER DÉFINITIVEMENT"}
                  </button>
                </div>
              </>
            )}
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

        .dangerZone {
          max-width: 850px;
          margin-top: 65px;
          padding: 25px;
          border: 1px solid #572b2b;
          background: #130b0b;
        }

        .dangerZone h3 {
          margin: 0 0 10px;
          color: white;
          font-size: 20px;
          font-weight: 500;
        }

        .dangerZone p {
          max-width: 600px;
          margin: 0 0 22px;
          color: #aaa;
          font-size: 13px;
          line-height: 1.7;
        }

        .deleteAccountButton {
          padding: 14px 18px;
          border: 1px solid #e43b36;
          background: transparent;
          color: #e43b36;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          cursor: pointer;
          transition: background .2s, color .2s;
        }

        .deleteAccountButton:hover:not(:disabled) {
          background: #e43b36;
          color: white;
        }

        .deleteAccountButton:disabled {
          opacity: .5;
          cursor: wait;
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
          animation: fadeIn .2s ease;
        }

        .settingsModal {
          position: relative;
          width: 100%;
          max-width: 450px;
          background: #111;
          border: 1px solid #333;
          padding: 35px;
          animation: modalIn .25s ease;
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

        .settingsClose:disabled {
          opacity: .5;
          cursor: not-allowed;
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

        .deleteModal {
          border-color: #572b2b;
          max-width: 480px;
        }

        .deleteModal h2 {
          margin-bottom: 22px;
        }

        .deleteDescription {
          color: #aaa;
          font-size: 13px;
          line-height: 1.8;
          margin: 0 0 15px;
        }

        .deleteWarning {
          color: #e43b36;
          font-size: 11px;
          line-height: 1.7;
          letter-spacing: .5px;
          margin: 20px 0 25px;
        }

        .confirmationActions {
          display: flex;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 30px;
        }

        .confirmationActions button {
          padding: 13px 16px;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1px;
          cursor: pointer;
          transition: background .2s, color .2s;
        }

        .cancelButton {
          color: #aaa;
          background: transparent;
          border: 1px solid #555;
        }

        .cancelButton:hover:not(:disabled) {
          color: white;
          border-color: white;
        }

        .confirmDeleteButton {
          color: #e43b36;
          background: transparent;
          border: 1px solid #e43b36;
        }

        .confirmDeleteButton:hover:not(:disabled) {
          color: white;
          background: #e43b36;
        }

        .confirmationActions button:disabled {
          opacity: .5;
          cursor: wait;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes modalIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 600px) {
          .settingsModal {
            padding: 25px;
          }

          .dangerZone {
            padding: 20px;
          }

          .deleteAccountButton {
            width: 100%;
            line-height: 1.6;
          }

          .confirmationActions {
            flex-direction: column-reverse;
          }

          .confirmationActions button {
            width: 100%;
          }
        }
      `}</style>
    </>
  );
}
