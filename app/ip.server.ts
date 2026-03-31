import { prisma } from "~/db.server";

export type AuthEventType = "login" | "signup";

type CountryInfo = {
  countryCode: string | null;
  countryEmoji: string | null;
  countryName: string | null;
};

function firstForwardedIp(value: string | null) {
  if (!value) {
    return null;
  }

  const [first] = value.split(",");
  const ipAddress = first?.trim();

  return ipAddress || null;
}

export function getClientIp(request: Request) {
  return (
    request.headers.get("Fly-Client-IP") ??
    request.headers.get("CF-Connecting-IP") ??
    firstForwardedIp(request.headers.get("X-Forwarded-For"))
  );
}

function isRegionalIndicatorCode(countryCode: string) {
  return /^[A-Z]{2}$/.test(countryCode);
}

function getCountryEmoji(countryCode: string | null | undefined) {
  if (!countryCode) {
    return null;
  }

  const normalizedCode = countryCode.toUpperCase();

  if (!isRegionalIndicatorCode(normalizedCode)) {
    return null;
  }

  // oxlint-disable-next-line typescript/no-misused-spread
  return [...normalizedCode]
    .map((char) => String.fromCodePoint(char.charCodeAt(0) + 127397))
    .join("");
}

function isIpv4Private(ipAddress: string) {
  const parts = ipAddress.split(".").map(Number);

  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part))) {
    return false;
  }

  return (
    parts[0] === 10 ||
    parts[0] === 127 ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168)
  );
}

function isLocalAddress(ipAddress: string) {
  const normalizedIpAddress = ipAddress.toLowerCase();

  return (
    normalizedIpAddress === "::1" ||
    normalizedIpAddress.startsWith("fc") ||
    normalizedIpAddress.startsWith("fd") ||
    normalizedIpAddress.startsWith("fe80:") ||
    isIpv4Private(ipAddress)
  );
}

async function fetchCountryCode(ipAddress: string) {
  if (isLocalAddress(ipAddress)) {
    return null;
  }

  try {
    const response = await fetch(`https://api.country.is/${encodeURIComponent(ipAddress)}`, {
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as { country?: string };

    return typeof payload.country === "string" ? payload.country.toUpperCase() : null;
  } catch (error) {
    console.error("Failed to fetch country for IP", { error, ipAddress });
    return null;
  }
}

function getCountryName(countryCode: string | null) {
  if (!countryCode) {
    return null;
  }

  try {
    return (
      new Intl.DisplayNames(["en"], {
        type: "region",
      }).of(countryCode) ?? countryCode
    );
  } catch {
    return countryCode;
  }
}

export async function recordAuthEvent({
  request,
  userId,
  type,
}: {
  request: Request;
  userId: string;
  type: AuthEventType;
}) {
  const ipAddress = getClientIp(request);

  try {
    await prisma.authEvent.create({
      data: {
        type,
        userId,
        ipAddress,
      },
    });
  } catch (error) {
    console.error("Failed to record auth event", { error, type, userId });
  }
}

export async function getCountryInfoMap(ipAddresses: Array<string | null>) {
  const uniqueIpAddresses = [
    ...new Set(ipAddresses.filter((ipAddress): ipAddress is string => !!ipAddress)),
  ];

  if (uniqueIpAddresses.length === 0) {
    return new Map<string, CountryInfo>();
  }

  const cachedRows = await prisma.authEvent.findMany({
    where: {
      ipAddress: { in: uniqueIpAddresses },
      NOT: {
        countryCode: null,
      },
    },
    select: {
      ipAddress: true,
      countryCode: true,
    },
  });

  const countryCodeByIp = new Map(
    cachedRows.flatMap((row) =>
      row.ipAddress && row.countryCode ? [[row.ipAddress, row.countryCode] as const] : [],
    ),
  );

  const missing = uniqueIpAddresses.filter((ipAddress) => {
    return !countryCodeByIp.has(ipAddress);
  });

  const fetchedEntries = await Promise.all(
    missing.map(async (ipAddress) => {
      const countryCode = await fetchCountryCode(ipAddress);

      if (countryCode) {
        await prisma.authEvent.updateMany({
          where: { ipAddress },
          data: { countryCode },
        });
      }

      return [ipAddress, countryCode] as const;
    }),
  );

  for (const [ipAddress, countryCode] of fetchedEntries) {
    if (countryCode) {
      countryCodeByIp.set(ipAddress, countryCode);
    }
  }

  return new Map(
    uniqueIpAddresses.map((ipAddress) => [
      ipAddress,
      {
        countryCode: countryCodeByIp.get(ipAddress) ?? null,
        countryEmoji: getCountryEmoji(countryCodeByIp.get(ipAddress) ?? null),
        countryName: getCountryName(countryCodeByIp.get(ipAddress) ?? null),
      } satisfies CountryInfo,
    ]),
  );
}
