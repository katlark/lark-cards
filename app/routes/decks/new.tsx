import { PlusIcon, TrashIcon } from "@heroicons/react/16/solid";
import { useEffect, useRef, useState } from "react";
import { type ActionFunctionArgs, data, redirect, Form, useActionData } from "react-router";

import { Button } from "~/components/button";
import { ErrorMessage, Field, FieldGroup, Fieldset, Label, Legend } from "~/components/fieldset";
import { Heading } from "~/components/heading";
import { Input } from "~/components/input";
import { createDeck } from "~/models/deck.server";
import { Layout } from "~/routes/layout";
import { requireUserId } from "~/session.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const userId = await requireUserId(request);

  const formData = await request.formData();
  const title = formData.get("title");
  const trimmedTitle = typeof title === "string" ? title.trim() : "";

  if (trimmedTitle.length === 0) {
    return data({ errors: { cards: null, title: "Title is required" } }, { status: 400 });
  }

  const cardsByIndex = new Map<number, { front?: string; back?: string }>();

  for (const [key, value] of formData.entries()) {
    const match = key.match(/^cards\[(\d+)\]\.(front|back)$/);

    if (!match || typeof value !== "string") {
      continue;
    }

    const index = Number(match[1]);
    const field = match[2] as "front" | "back";
    const card = cardsByIndex.get(index) ?? {};

    card[field] = value.trim();
    cardsByIndex.set(index, card);
  }

  const cards = [...cardsByIndex.entries()]
    .sort(([leftIndex], [rightIndex]) => leftIndex - rightIndex)
    .map(([, card]) => ({
      front: card.front ?? "",
      back: card.back ?? "",
    }));

  if (
    cards.length === 0 ||
    cards.some((card) => card.front.length === 0 || card.back.length === 0)
  ) {
    return data(
      { errors: { cards: "Each card needs both a front and back.", title: null } },
      { status: 400 },
    );
  }

  const deck = await createDeck({ title: trimmedTitle, cards, userId });

  return redirect(`/decks/${deck.id}`);
};

export default function NewDeck() {
  const actionData = useActionData<typeof action>();
  const titleRef = useRef<HTMLInputElement>(null);
  const nextCardId = useRef(1);
  const nextCardFrontRef = useRef<HTMLInputElement | null>(null);
  const [cardIds, setCardIds] = useState([0]);
  const [focusNextCard, setFocusNextCard] = useState(false);

  useEffect(() => {
    if (actionData?.errors?.title) {
      titleRef.current?.focus();
    }
  }, [actionData]);

  useEffect(() => {
    if (!focusNextCard) {
      return;
    }

    nextCardFrontRef.current?.focus();
    setFocusNextCard(false);
  }, [cardIds, focusNextCard]);

  const addCard = () => {
    const cardId = nextCardId.current;
    nextCardId.current += 1;
    setCardIds((currentCardIds) => [...currentCardIds, cardId]);
    setFocusNextCard(true);
  };

  const removeCard = (cardId: number) => {
    setCardIds((currentCardIds) => {
      if (currentCardIds.length === 1) {
        return currentCardIds;
      }

      return currentCardIds.filter((currentCardId) => currentCardId !== cardId);
    });
  };

  return (
    <Layout>
      <Form method="post" className="mx-auto grid w-full max-w-2xl grid-cols-1 gap-8">
        <Heading>Create Deck</Heading>
        <Field>
          <Label>Title</Label>
          <Input
            required
            ref={titleRef}
            name="title"
            invalid={actionData?.errors?.title ? true : undefined}
          />
          {actionData?.errors?.title ? (
            <ErrorMessage>{actionData.errors.title}</ErrorMessage>
          ) : null}
        </Field>

        {cardIds.map((cardId, index) => {
          const isLastCard = index === cardIds.length - 1;

          return (
            <Fieldset
              key={cardId}
              className="rounded-lg border border-zinc-200 p-4 dark:border-white/10"
            >
              <div className="mb-4 flex items-center justify-between gap-4">
                <Legend>Card #{index + 1}</Legend>
                <Button
                  plain
                  type="button"
                  onClick={() => removeCard(cardId)}
                  disabled={cardIds.length === 1}
                >
                  <TrashIcon />
                  Remove
                </Button>
              </div>
              <FieldGroup className="grid grid-cols-2 gap-x-4">
                <Field>
                  <Label>Front</Label>
                  <Input
                    required
                    ref={isLastCard ? nextCardFrontRef : undefined}
                    name={`cards[${index}].front`}
                  />
                </Field>
                <Field>
                  <Label>Back</Label>
                  <Input
                    required
                    name={`cards[${index}].back`}
                    onKeyDown={(event) => {
                      if (!isLastCard || event.key !== "Tab" || event.shiftKey) {
                        return;
                      }

                      event.preventDefault();
                      addCard();
                    }}
                  />
                </Field>
              </FieldGroup>
            </Fieldset>
          );
        })}

        {actionData?.errors?.cards ? (
          <p className="text-base/6 text-red-600 data-disabled:opacity-50 sm:text-sm/6 dark:text-red-500">
            {actionData.errors.cards}
          </p>
        ) : null}

        <Button outline type="button" onClick={addCard}>
          <PlusIcon />
          Add card
        </Button>

        <Button color="sky" type="submit">
          Save
        </Button>
      </Form>
    </Layout>
  );
}
