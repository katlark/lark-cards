import { beforeEach, expect, test, vi } from "vite-plus/test";

const prisma = {
  authEvent: {
    create: vi.fn(),
    findMany: vi.fn(),
    updateMany: vi.fn(),
  },
};

vi.mock("~/db.server", () => ({
  prisma,
}));

const { getClientIp, getCountryInfoMap, recordAuthEvent } = await import("./ip.server");

beforeEach(() => {
  vi.clearAllMocks();
});

test("getClientIp prefers Fly headers and falls back to the first forwarded IP", () => {
  const proxiedRequest = new Request("https://example.com", {
    headers: {
      "Fly-Client-IP": "1.1.1.1",
      "CF-Connecting-IP": "2.2.2.2",
      "X-Forwarded-For": "3.3.3.3, 4.4.4.4",
    },
  });

  const forwardedRequest = new Request("https://example.com", {
    headers: {
      "X-Forwarded-For": "3.3.3.3, 4.4.4.4",
    },
  });

  expect(getClientIp(proxiedRequest)).toBe("1.1.1.1");
  expect(getClientIp(forwardedRequest)).toBe("3.3.3.3");
});

test("recordAuthEvent stores the resolved client IP and event type", async () => {
  prisma.authEvent.create.mockResolvedValue({ id: "evt_1" });

  await recordAuthEvent({
    request: new Request("https://example.com", {
      headers: {
        "CF-Connecting-IP": "203.0.113.7",
      },
    }),
    userId: "user_1",
    type: "login",
  });

  expect(prisma.authEvent.create).toHaveBeenCalledWith({
    data: {
      ipAddress: "203.0.113.7",
      type: "login",
      userId: "user_1",
    },
  });
});

test("getCountryInfoMap reuses stored country codes without fetching again", async () => {
  prisma.authEvent.findMany.mockResolvedValue([
    {
      ipAddress: "8.8.8.8",
      countryCode: "US",
    },
  ]);

  const fetchSpy = vi.fn();
  vi.stubGlobal("fetch", fetchSpy);

  const countryByIp = await getCountryInfoMap(["8.8.8.8", null, "8.8.8.8"]);

  expect(fetchSpy).not.toHaveBeenCalled();
  expect(countryByIp.get("8.8.8.8")).toEqual({
    countryCode: "US",
    countryEmoji: "🇺🇸",
    countryName: "United States",
  });
});

test("getCountryInfoMap fetches and backfills missing country codes", async () => {
  prisma.authEvent.findMany.mockResolvedValue([]);
  prisma.authEvent.updateMany.mockResolvedValue({ count: 2 });

  const fetchSpy = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ country: "gb" }),
  });
  vi.stubGlobal("fetch", fetchSpy);

  const countryByIp = await getCountryInfoMap(["8.8.4.4"]);

  expect(fetchSpy).toHaveBeenCalledWith("https://api.country.is/8.8.4.4", {
    headers: {
      Accept: "application/json",
    },
  });
  expect(prisma.authEvent.updateMany).toHaveBeenCalledWith({
    where: { ipAddress: "8.8.4.4" },
    data: { countryCode: "GB" },
  });
  expect(countryByIp.get("8.8.4.4")).toEqual({
    countryCode: "GB",
    countryEmoji: "🇬🇧",
    countryName: "United Kingdom",
  });
});

test("getCountryInfoMap skips remote lookup for local addresses", async () => {
  prisma.authEvent.findMany.mockResolvedValue([]);

  const fetchSpy = vi.fn();
  vi.stubGlobal("fetch", fetchSpy);

  const countryByIp = await getCountryInfoMap(["127.0.0.1", "FE80::1"]);

  expect(fetchSpy).not.toHaveBeenCalled();
  expect(prisma.authEvent.updateMany).not.toHaveBeenCalled();
  expect(countryByIp.get("127.0.0.1")).toEqual({
    countryCode: null,
    countryEmoji: null,
    countryName: null,
  });
  expect(countryByIp.get("FE80::1")).toEqual({
    countryCode: null,
    countryEmoji: null,
    countryName: null,
  });
});
