import { createDatabase } from "@foundly/db";
import { createPageForUser } from "@foundly/db/repositories/page";
import { betterAuth } from "better-auth";
import { createCoreAuthOptions } from "../core-options";
import {
  getDatabaseConnection,
  readServerEnv,
  type ServerBindings,
} from "../env";
import { hasPreviewProxyAccess, isPreviewOrigin } from "../preview-access";

const testEmail = "preview-test@example.invalid";
const testHandle = "preview-test";

export const signInPreviewAccount = async (
  headers: Headers,
  bindings: Readonly<ServerBindings>,
) => {
  const proxyToken = bindings.PREVIEW_PROXY_TOKEN;
  const password = bindings.PREVIEW_TEST_PASSWORD;
  if (
    proxyToken === undefined ||
    password === undefined ||
    password.length < 32 ||
    !hasPreviewProxyAccess(headers, proxyToken) ||
    !isPreviewOrigin(headers, bindings)
  )
    return new Response(null, { status: 404 });

  const db = createDatabase(getDatabaseConnection(bindings));
  const auth = betterAuth({
    ...createCoreAuthOptions(readServerEnv(bindings), db),
    emailAndPassword: { enabled: true, autoSignIn: false },
  });

  const findUser = () =>
    db.query.user.findFirst({
      columns: { id: true },
      where: (user, { eq }) => eq(user.email, testEmail),
    });
  let user = await findUser();
  if (user === undefined) {
    try {
      await auth.api.signUpEmail({
        headers,
        body: { name: "Preview account", email: testEmail, password },
      });
    } catch (error: unknown) {
      // A simultaneous authorized request may have created the same account.
      if ((await findUser()) === undefined) throw error;
    }
    user = await findUser();
  }
  if (user === undefined)
    throw new Error("Preview account was not provisioned");
  await createPageForUser(db, user.id, testHandle);

  return auth.api.signInEmail({
    asResponse: true,
    headers,
    body: { email: testEmail, password },
  });
};
