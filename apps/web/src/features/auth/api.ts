export const signInPreviewAccount = async (): Promise<void> => {
  const response = await fetch("/v1/auth/preview-sign-in", { method: "POST" });
  if (!response.ok) throw new Error("Preview sign-in failed");
};
