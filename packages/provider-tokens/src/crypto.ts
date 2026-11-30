interface EncryptedToken {
  tokenCiphertext: string;
  initializationVector: string;
}

export const encryptToken = async (
  secret: string,
  accessToken: string,
): Promise<EncryptedToken> => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await encryptionKey(secret),
    new TextEncoder().encode(accessToken),
  );
  return {
    tokenCiphertext: toBase64(new Uint8Array(ciphertext)),
    initializationVector: toBase64(iv),
  };
};

export const decryptToken = async (
  secret: string,
  ciphertext: string,
  iv: string,
): Promise<string> => {
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(iv) },
    await encryptionKey(secret),
    fromBase64(ciphertext),
  );
  return new TextDecoder().decode(plaintext);
};

export const fingerprint = async (value: string): Promise<string> => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
};

const encryptionKey = async (secret: string): Promise<CryptoKey> => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(secret),
  );
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
};

const toBase64 = (bytes: Uint8Array): string => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCodePoint(byte);
  return btoa(binary);
};

const fromBase64 = (value: string): Uint8Array<ArrayBuffer> => {
  const binary = atob(value);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    const codePoint = binary.codePointAt(index);
    if (codePoint === undefined) throw new Error("Invalid base64 data.");
    bytes[index] = codePoint;
  }
  return bytes;
};
