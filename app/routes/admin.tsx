import type { LoaderFunctionArgs } from "react-router";

import { requireAdmin } from "~/admin.server";
import { Badge } from "~/components/badge";
import { Button } from "~/components/button";
import {
  DescriptionDetails,
  DescriptionList,
  DescriptionTerm,
} from "~/components/description-list";
import { Divider } from "~/components/divider";
import { Heading, Subheading } from "~/components/heading";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/table";
import { Text } from "~/components/text";
import { prisma } from "~/db.server";
import { getCountryInfoMap } from "~/ip.server";

export function meta() {
  return [{ title: "Admin | Lark Cards" }];
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const adminUser = await requireAdmin(request);

  const [userCount, deckCount, users, decks, authEvents] = await Promise.all([
    prisma.user.count(),
    prisma.deck.count(),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        _count: { select: { decks: true } },
      },
    }),
    prisma.deck.findMany({
      orderBy: { updatedAt: "desc" },
      take: 10,
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        user: { select: { name: true } },
      },
    }),
    prisma.authEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        type: true,
        ipAddress: true,
        createdAt: true,
        user: { select: { name: true } },
      },
    }),
  ]);

  const countryByIp = await getCountryInfoMap(authEvents.map((event) => event.ipAddress));

  return {
    adminUser: adminUser.email,
    userCount,
    deckCount,
    users,
    decks,
    authEvents: authEvents.map((event) => {
      const country = event.ipAddress ? countryByIp.get(event.ipAddress) : undefined;

      return {
        ...event,
        countryCode: country?.countryCode ?? null,
        countryEmoji: country?.countryEmoji ?? null,
        countryName: country?.countryName ?? null,
      };
    }),
  };
};

function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

export default function AdminRoute({
  loaderData,
}: {
  loaderData: Awaited<ReturnType<typeof loader>>;
}) {
  const { adminUser, userCount, deckCount, users, decks, authEvents } = loaderData;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Badge color="sky">Admin</Badge>
          <Heading className="mt-4">Production overview</Heading>
          <Text className="mt-2 max-w-2xl">
            Read-only access to the live app data that matters most, without opening a raw database
            browser.
          </Text>
        </div>
        <div className="flex items-center gap-3">
          <Text>Signed in as {adminUser}</Text>
          <Button outline href="/">
            Back to app
          </Button>
        </div>
      </div>

      <Divider className="my-8" />

      <section>
        <Subheading>Snapshot</Subheading>
        <DescriptionList className="mt-4">
          <DescriptionTerm>Total users</DescriptionTerm>
          <DescriptionDetails>{userCount}</DescriptionDetails>

          <DescriptionTerm>Total decks</DescriptionTerm>
          <DescriptionDetails>{deckCount}</DescriptionDetails>

          <DescriptionTerm>Average decks per user</DescriptionTerm>
          <DescriptionDetails>
            {userCount === 0 ? "0.0" : (deckCount / userCount).toFixed(1)}
          </DescriptionDetails>
        </DescriptionList>
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <Subheading>Recent users</Subheading>
            <Text className="mt-1">The 10 most recently created accounts.</Text>
          </div>
        </div>
        <div className="mt-4">
          <Table bleed grid striped>
            <TableHead>
              <TableRow>
                <TableHeader>Email</TableHeader>
                <TableHeader>Username</TableHeader>
                <TableHeader>Decks</TableHeader>
                <TableHeader>Joined</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.name}</TableCell>
                  <TableCell>{user._count.decks}</TableCell>
                  <TableCell>{formatDate(user.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <Subheading>Recent decks</Subheading>
            <Text className="mt-1">The 10 most recently updated decks in the app.</Text>
          </div>
        </div>
        <div className="mt-4">
          <Table bleed grid striped>
            <TableHead>
              <TableRow>
                <TableHeader>Title</TableHeader>
                <TableHeader>Owner</TableHeader>
                <TableHeader>Created</TableHeader>
                <TableHeader>Updated</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {decks.map((deck) => (
                <TableRow key={deck.id}>
                  <TableCell>{deck.title}</TableCell>
                  <TableCell>{deck.user.name}</TableCell>
                  <TableCell>{formatDate(deck.createdAt)}</TableCell>
                  <TableCell>{formatDate(deck.updatedAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <Subheading>Recent auth events</Subheading>
            <Text className="mt-1">
              Recent logins and joins with country estimated from the stored client IP.
            </Text>
          </div>
        </div>
        <div className="mt-4">
          <Table bleed grid striped>
            <TableHead>
              <TableRow>
                <TableHeader>Type</TableHeader>
                <TableHeader>User</TableHeader>
                <TableHeader>Country</TableHeader>
                <TableHeader>IP</TableHeader>
                <TableHeader>When</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {authEvents.map((event) => (
                <TableRow key={event.id}>
                  <TableCell>
                    <Badge color={event.type === "join" ? "emerald" : "sky"}>{event.type}</Badge>
                  </TableCell>
                  <TableCell>{event.user.name}</TableCell>
                  <TableCell>
                    {event.countryCode ? (
                      <div className="flex items-center gap-2">
                        <span aria-hidden="true" className="text-xl leading-none">
                          {event.countryEmoji ?? "🏳️"}
                        </span>
                        <span>{event.countryName ?? event.countryCode}</span>
                      </div>
                    ) : (
                      "Unknown"
                    )}
                  </TableCell>
                  <TableCell>{event.ipAddress ?? "Unknown"}</TableCell>
                  <TableCell>{formatDate(event.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </main>
  );
}
