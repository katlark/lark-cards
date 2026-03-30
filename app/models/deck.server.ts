import { prisma } from "~/db.server";

import type { User, Deck } from "../../generated/prisma/client";

export function getDeck({
  id,
  userId,
}: Pick<Deck, "id"> & {
  userId: User["id"];
}) {
  return prisma.deck.findFirst({
    select: { id: true, title: true },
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
  userId,
}: Pick<Deck, "title"> & {
  userId: User["id"];
}) {
  return prisma.deck.create({
    data: {
      title,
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
