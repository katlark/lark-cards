import { prisma } from "~/db.server";
import { fuzzysearch } from "~/fuzzy";

import type { Card, User, Deck } from "../../generated/prisma/client";

export function getDeck({
  id,
  userId,
}: Pick<Deck, "id"> & {
  userId: User["id"];
}) {
  return prisma.deck.findFirst({
    select: {
      id: true,
      title: true,
      cards: {
        select: { id: true, front: true, back: true },
        orderBy: { createdAt: "asc" },
      },
    },
    where: { id, userId },
  });
}

export function getDeckListItems({ userId }: { userId: User["id"] }) {
  return prisma.deck.findMany({
    where: { userId },
    select: { id: true, title: true },
    orderBy: { updatedAt: "desc" },
  });
}

export function getPublicDeckListItems({ userId }: { userId: User["id"] }) {
  return prisma.deck.findMany({
    where: { userId },
    select: { id: true, title: true },
    orderBy: { updatedAt: "desc" },
    take: 12,
  });
}

export function createDeck({
  title,
  cards,
  userId,
}: Pick<Deck, "title"> & {
  cards: Array<Pick<Card, "front" | "back">>;
  userId: User["id"];
}) {
  return prisma.deck.create({
    data: {
      title,
      cards: {
        create: cards,
      },
      user: {
        connect: {
          id: userId,
        },
      },
    },
  });
}

export function deleteDeck({ id, userId }: Pick<Deck, "id"> & { userId: User["id"] }) {
  return prisma.deck.deleteMany({
    where: { id, userId },
  });
}

export async function searchDecks({ query }: { query: string }) {
  const decks = await prisma.deck.findMany({
    select: { id: true, title: true, user: { select: { id: true, name: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return decks.filter((deck) => fuzzysearch(query.toLowerCase(), deck.title.toLowerCase()));
}
