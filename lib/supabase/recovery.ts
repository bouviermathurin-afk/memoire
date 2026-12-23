import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  timingSafeEqual,
} from "crypto";

function getEncryptionKey(): Buffer {
  const value = process.env.RECOVERY_ENCRYPTION_KEY;

  if (!value) {
    throw new Error("RECOVERY_ENCRYPTION_KEY manquante.");
  }

  const key = Buffer.from(value, "base64");

  if (key.length !== 32) {
    throw new Error(
      "RECOVERY_ENCRYPTION_KEY doit contenir exactement 32 octets."
    );
  }

  return key;
}

export function generateRecoveryKey(): string {
  const bytes = randomBytes(10).toString("hex").toUpperCase();

  const groups = bytes.match(/.{1,4}/g);

  if (!groups) {
    throw new Error("Impossible de générer la clé de récupération.");
  }

  return `TRB-${groups.join("-")}`;
}

export function encryptRecoveryKey(key: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);

  const encrypted = Buffer.concat([
    cipher.update(key, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return {
    encrypted_key: encrypted.toString("base64"),
    nonce: iv.toString("base64"),
    auth_tag: authTag.toString("base64"),
  };
}

export function decryptRecoveryKey(data: {
  encrypted_key: string;
  nonce: string;
  auth_tag: string;
}): string {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(data.nonce, "base64")
  );

  decipher.setAuthTag(Buffer.from(data.auth_tag, "base64"));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(data.encrypted_key, "base64")),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

export function verifyRecoveryKey(
  submitted: string,
  stored: string
): boolean {
  const a = Buffer.from(submitted.trim().toUpperCase());
  const b = Buffer.from(stored.trim().toUpperCase());

  if (a.length !== b.length) {
    return false;
  }

  return timingSafeEqual(a, b);
}
