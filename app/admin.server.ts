import { requireUser } from "~/session.server";

function getAdminEmails() {
  const raw = process.env.ADMIN_EMAILS ?? process.env.ADMIN_EMAIL ?? "";

  return new Set(
    raw
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isAdminEmail(email: string | null | undefined) {
  const adminEmails = getAdminEmails();

  if (adminEmails.size === 0) {
    return process.env.NODE_ENV !== "production";
  }

  return typeof email === "string" && adminEmails.has(email.toLowerCase());
}

export async function requireAdmin(request: Request) {
  const user = await requireUser(request);

  if (!isAdminEmail(user.email)) {
    throw new Response("Forbidden", { status: 403 });
  }

  return user;
}
