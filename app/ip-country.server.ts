import { prisma } from "~/db.server";

const COUNTRY_CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 30;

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
  return (
    ipAddress === "::1" ||
    ipAddress.startsWith("fc") ||
    ipAddress.startsWith("fd") ||
    ipAddress.startsWith("fe80:") ||
    isIpv4Private(ipAddress)
  );
}

function isCacheFresh(lookedUpAt: Date) {
  return Date.now() - lookedUpAt.getTime() < COUNTRY_CACHE_TTL_MS;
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

    return typeof payload.country === "string" ? payload.country : null;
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

export async function getCountryInfoMap(ipAddresses: Array<string | null>) {
  const uniqueIpAddresses = [
    ...new Set(ipAddresses.filter((ipAddress): ipAddress is string => !!ipAddress)),
  ];

  if (uniqueIpAddresses.length === 0) {
    return new Map<
      string,
      {
        countryCode: string | null;
        countryName: string | null;
      }
    >();
  }

  const cachedRows = await prisma.ipCountryCache.findMany({
    where: {
      ipAddress: { in: uniqueIpAddresses },
    },
  });

  const cachedByIp = new Map(cachedRows.map((row) => [row.ipAddress, row]));
  const missingOrStale = uniqueIpAddresses.filter((ipAddress) => {
    const cached = cachedByIp.get(ipAddress);
    return !cached || !isCacheFresh(cached.lookedUpAt);
  });

  await Promise.all(
    missingOrStale.map(async (ipAddress) => {
      const countryCode = await fetchCountryCode(ipAddress);

      await prisma.ipCountryCache.upsert({
        where: { ipAddress },
        update: {
          countryCode,
          lookedUpAt: new Date(),
        },
        create: {
          ipAddress,
          countryCode,
        },
      });
    }),
  );

  const freshRows =
    missingOrStale.length > 0
      ? await prisma.ipCountryCache.findMany({
          where: {
            ipAddress: { in: uniqueIpAddresses },
          },
        })
      : cachedRows;

  return new Map(
    freshRows.map((row) => [
      row.ipAddress,
      {
        countryCode: row.countryCode,
        countryName: getCountryName(row.countryCode),
      },
    ]),
  );
}
