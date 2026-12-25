const privateFields = new Set([
  "token",
  "accessToken",
  "refreshToken",
  "idToken",
  "access_token",
  "refresh_token",
  "id_token",
]);

// Browser clients authenticate with the HttpOnly cookie, including after OTP login.
export async function browserAuthResponse(response: Response) {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store");
  if (
    !response.body ||
    headers.get("content-type")?.includes("application/json") !== true
  )
    return new Response(response.body, { status: response.status, headers });
  const data: unknown = await response.json();
  headers.delete("content-length");
  headers.delete("etag");
  return new Response(
    JSON.stringify(data, (key, value: unknown) =>
      privateFields.has(key) ? undefined : value,
    ),
    { status: response.status, headers },
  );
}
