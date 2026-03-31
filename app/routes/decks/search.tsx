import { Form, useLoaderData } from "react-router";

import { Button } from "~/components/button";
import { Heading } from "~/components/heading";
import { Input } from "~/components/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/table";
import { searchDecks } from "~/models/deck.server";
import { Layout } from "~/routes/layout";

import type { Route } from "./+types/search";

export async function loader({ request }: Route.LoaderArgs) {
  const query = new URL(request.url).searchParams.get("q");

  return { decks: query ? await searchDecks({ query }) : [] };
}

export default function Search() {
  const { decks } = useLoaderData<typeof loader>();

  return (
    <Layout>
      <Heading>Search</Heading>
      <Form>
        <Input type="search" name="q" placeholder="Search decks" />
        <Button color="sky" type="submit">
          Search
        </Button>
      </Form>

      <Table>
        <TableHead>
          <TableRow>
            <TableHeader>Title</TableHeader>
            <TableHeader>Author</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {decks.map((deck) => (
            <TableRow key={deck.id}>
              <TableCell>{deck.title}</TableCell>
              <TableCell>{deck.user.name}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Layout>
  );
}
