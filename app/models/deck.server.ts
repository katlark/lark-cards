import { prisma } from "~/db.server";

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
