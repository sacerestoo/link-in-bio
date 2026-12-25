import { Resend } from "resend";

export const sendAccountDeletionEmail = async ({
  apiKey,
  from,
  email,
  token,
}: Readonly<{
  apiKey: string;
  from: string;
  email: string;
  token: string;
}>): Promise<void> => {
  const { error } = await new Resend(apiKey).emails.send({
    from,
    to: email,
    subject: "Delete your Foundly account",
    text: `Enter this code in Foundly settings to permanently delete your account.\n\n${token}\n\nIf you did not request this, ignore this email.`,
  });

  if (error !== null)
    throw new Error("Unable to send the account deletion email.");
};
