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

    const firstConfirmation = window.confirm(
      "ATTENTION : cette action est définitive.\n\nTon compte, tes publications, tes messages et les forums que tu as créés seront supprimés.\n\nVeux-tu vraiment continuer ?"
    );

    if (!firstConfirmation) return;

    const secondConfirmation = window.confirm(
      "Dernière confirmation : veux-tu vraiment supprimer définitivement ton compte TRIBUNE ?"
    );

    if (!secondConfirmation) return;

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
        return;
      }

      const supabase = createClient();
      await supabase.auth.signOut();

      window.location.replace("/");
    } catch {
      setProfileMessage(
        "Une erreur est survenue pendant la suppression du compte."
      );
      setDeletingAccount(false);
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
          <span className="dangerEyebrow">ZONE DANGEREUSE</span>

          <h3>Supprimer mon compte</h3>

          <p>
            Cette action supprimera définitivement ton compte, tes
            publications, tes messages, tes réponses, tes likes et les
            forums que tu as créés. Cette opération est irréversible.
          </p>

          <button
            className="deleteAccountButton"
            onClick={deleteAccount}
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

        .dangerEyebrow {
          color: #e43b36;
          font: 10px "DM Mono", monospace;
          letter-spacing: 1.5px;
        }

        .dangerZone h3 {
          margin: 18px 0 10px;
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

          .dangerZone {
            padding: 20px;
          }

          .deleteAccountButton {
            width: 100%;
            line-height: 1.6;
          }
        }
      `}</style>
    </>
  );
}
