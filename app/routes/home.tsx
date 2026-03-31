import { type LoaderFunctionArgs } from "react-router";

import { Button } from "~/components/button";
import { Divider } from "~/components/divider";
import { Heading } from "~/components/heading";
import { getDeckListItems } from "~/models/deck.server";
import { Layout } from "~/routes/layout";
import { requireUserId } from "~/session.server";

export function meta() {
  return [
    { title: "New React Router App" },
    { name: "description", content: "Welcome to React Router!" },
  ];
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const userId = await requireUserId(request);
  const deckListItems = await getDeckListItems({ userId });
  return { deckListItems };
};

export default function Example() {
  return (
    <Layout>
      <Heading>Jump back in</Heading>
      <Divider className="mt-6" />
      <Button className="mt-6" href="/decks/new" color="sky">
        New Deck
      </Button>
    </Layout>
  );
}
