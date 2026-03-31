import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { redirect, Form, isRouteErrorResponse, useLoaderData, useRouteError } from "react-router";
import invariant from "tiny-invariant";

import { Button } from "~/components/button";
import { Divider } from "~/components/divider";
import { Heading } from "~/components/heading";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/table";
import { deleteDeck, getDeck } from "~/models/deck.server";
import { Layout } from "~/routes/layout";
import { requireUserId } from "~/session.server";

export const loader = async ({ params, request }: LoaderFunctionArgs) => {
  const userId = await requireUserId(request);
  invariant(params.deckId, "deckId not found");

  const deck = await getDeck({ id: params.deckId, userId });

  if (!deck) {
    throw new Response("Not Found", { status: 404 });
  }

  return { deck };
};

export const action = async ({ params, request }: ActionFunctionArgs) => {
  const userId = await requireUserId(request);
  invariant(params.deckId, "deckId not found");

  await deleteDeck({ id: params.deckId, userId });

  return redirect("/");
};

export default function ViewDeck() {
  const data = useLoaderData<typeof loader>();
  const { deck } = useLoaderData<typeof loader>();

  return (
    <Layout>
      <Heading>{deck.title}</Heading>
      <Divider />
      <Table>
        <TableHead>
          <TableRow>
            <TableHeader />
            <TableHeader>Term</TableHeader>
            <TableHeader>Definition</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {deck.cards.map((card, index) => (
            <TableRow key={card.id}>
              <TableCell className="text-zinc-500">{index + 1}</TableCell>
              <TableCell>{card.front}</TableCell>
              <TableCell>{card.back}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Form method="post">
        <Button type="submit" color="rose">
          Delete
        </Button>
      </Form>
    </Layout>
  );
}
