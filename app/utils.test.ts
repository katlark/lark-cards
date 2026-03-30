import { expect, test } from "vite-plus/test";

import { validateEmail, validateName } from "./utils";

test("validateEmail returns false for non-emails", () => {
  expect(validateEmail(undefined)).toBe(false);
  expect(validateEmail(null)).toBe(false);
  expect(validateEmail("")).toBe(false);
  expect(validateEmail("not-an-email")).toBe(false);
  expect(validateEmail("n@")).toBe(false);
});

test("validateEmail returns true for emails", () => {
  expect(validateEmail("me@here.com")).toBe(true);
});

test("validateName returns false for non URL-safe usernames", () => {
  expect(validateName(undefined)).toBe(false);
  expect(validateName(null)).toBe(false);
  expect(validateName("")).toBe(false);
  expect(validateName("ab")).toBe(false);
  expect(validateName("has space")).toBe(false);
  expect(validateName("slash/name")).toBe(false);
  expect(validateName("name?query")).toBe(false);
  expect(validateName("name%20")).toBe(false);
});

test("validateName returns true for URL-safe usernames", () => {
  expect(validateName("kat")).toBe(true);
  expect(validateName("kat-dev")).toBe(true);
  expect(validateName("kat_dev")).toBe(true);
  expect(validateName("KAT123")).toBe(true);
});
