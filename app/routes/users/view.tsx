import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { isRouteErrorResponse, useLoaderData, useRouteError } from "react-router";
import invariant from "tiny-invariant";

import { Avatar } from "~/components/avatar";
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
import { getPublicDeckListItems } from "~/models/deck.server";
import { getUserByName } from "~/models/user.server";

import { Layout } from "../layout";

export const loader = async ({ params }: LoaderFunctionArgs) => {
  invariant(params.name, "name not found");
  const user = await getUserByName(params.name);

  if (!user) {
    throw new Response("Not Found", { status: 404 });
  }

  const deckListItems = await getPublicDeckListItems({ userId: user.id });

  return { user, deckListItems };
};

export const meta: MetaFunction<typeof loader> = ({ data }) => [
  { title: data ? `${data.user.name}` : "Profile" },
];

function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
  }).format(new Date(value));
}

function getInitials(name: string) {
  return name.slice(0, 2).toUpperCase();
}

export default function ViewUser() {
  const data = useLoaderData<typeof loader>();
  const publicUrl = `https://lark.com/${data.user.name}`;

  return (
    <Layout>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <Avatar
            initials={getInitials(data.user.name)}
            alt={data.user.name}
            className="size-14 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
          />
          <div>
            <Badge color="sky">Profile</Badge>
            <Heading className="mt-4">{data.user.name}</Heading>
            <Text className="mt-2 max-w-2xl">
              Public profile for {data.user.name}, sharing {data.deckListItems.length} deck
              {data.deckListItems.length === 1 ? "" : "s"} on Lark Cards.
            </Text>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button outline href={publicUrl}>
            Open profile URL
          </Button>
        </div>
      </div>

      <Divider className="my-8" />

      <section>
        <Subheading>Profile details</Subheading>
        <DescriptionList className="mt-4">
          <DescriptionTerm>Public URL</DescriptionTerm>
          <DescriptionDetails>{publicUrl}</DescriptionDetails>

          <DescriptionTerm>Decks</DescriptionTerm>
          <DescriptionDetails>{data.deckListItems.length}</DescriptionDetails>

          <DescriptionTerm>Member since</DescriptionTerm>
          <DescriptionDetails>{formatDate(data.user.createdAt)}</DescriptionDetails>
        </DescriptionList>
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <Subheading>Decks</Subheading>
            <Text className="mt-1">Recent decks shared by {data.user.name}.</Text>
          </div>
        </div>
        <div className="mt-4">
          {data.deckListItems.length > 0 ? (
            <Table bleed grid striped>
              <TableHead>
                <TableRow>
                  <TableHeader>Title</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.deckListItems.map((deck) => (
                  <TableRow key={deck.id}>
                    <TableCell>{deck.title}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Text>No public decks yet.</Text>
          )}
        </div>
      </section>
    </Layout>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();

  if (error instanceof Error) {
    return <div>An unexpected error occurred: {error.message}</div>;
  }

  if (!isRouteErrorResponse(error)) {
    return <h1>Unknown Error</h1>;
  }

  if (error.status === 404) {
    return <div>User not found</div>;
  }

  return <div>An unexpected error occurred: {error.statusText}</div>;
}
