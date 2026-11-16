// Server-side only use: reads OWNER_EMAIL (a private secret) inside the call.
export function emailIsOwner(email: unknown): boolean {
  const owner = process.env["OWNER_EMAIL"]?.trim().toLowerCase();
  return !!owner && typeof email === "string" && email.trim().toLowerCase() === owner;
}
