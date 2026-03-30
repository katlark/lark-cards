import { prisma } from "~/db.server";

function firstForwardedIp(value: string | null) {
  if (!value) return null;

  const [first] = value.split(",");
  const ip = first?.trim();

  return ip || null;
}

export function getClientIp(request: Request) {
  return (
    request.headers.get("Fly-Client-IP") ??
    request.headers.get("CF-Connecting-IP") ??
    firstForwardedIp(request.headers.get("X-Forwarded-For"))
  );
}

export async function recordAuthEvent({
  request,
  userId,
  kind,
}: {
  request: Request;
  userId: string;
  kind: "login" | "signup";
}) {
  const ipAddress = getClientIp(request);

  try {
    await prisma.authEvent.create({
      data: {
        kind,
        userId,
        ipAddress,
      },
    });
  } catch (error) {
    console.error("Failed to record auth event", { error, kind, userId });
  }
}
