import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { redirect, Form, isRouteErrorResponse, useLoaderData, useRouteError } from "react-router";
import invariant from "tiny-invariant";

import { deleteDeck, getDeck } from "~/models/deck.server";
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

  return (
    <div>
      <div className="mb-4 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
        <div className="bg-white p-4 dark:bg-zinc-900">
          <h3 className="text-2xl font-bold">{data.deck.title}</h3>
        </div>
      </div>

      <hr className="my-4" />
      <Form method="post">
        <button
          type="submit"
          className="rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 focus:bg-blue-400"
        >
          Delete
        </button>
      </Form>
    </div>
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
    return <div>Note not found</div>;
  }

  return <div>An unexpected error occurred: {error.statusText}</div>;
}
