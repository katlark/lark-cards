import { expect, test } from "vite-plus/test";

import { fuzzysearch } from "./fuzzy";

test("fuzzysearch matches expected ASCII cases", () => {
  expect(fuzzysearch("car", "cartwheel")).toBe(true);
  expect(fuzzysearch("cwhl", "cartwheel")).toBe(true);
  expect(fuzzysearch("cwheel", "cartwheel")).toBe(true);
  expect(fuzzysearch("cartwheel", "cartwheel")).toBe(true);
  expect(fuzzysearch("cwheeel", "cartwheel")).toBe(false);
  expect(fuzzysearch("lw", "cartwheel")).toBe(false);
});

test("fuzzysearch matches expected Unicode cases", () => {
  expect(fuzzysearch("语言", "php语言")).toBe(true);
  expect(fuzzysearch("hp语", "php语言")).toBe(true);
  expect(fuzzysearch("Py开发", "Python开发者")).toBe(true);
  expect(fuzzysearch("Py 开发", "Python开发者")).toBe(false);
  expect(fuzzysearch("爪哇进阶", "爪哇开发进阶")).toBe(true);
  expect(fuzzysearch("格式工具", "非常简单的格式化工具")).toBe(true);
  expect(fuzzysearch("正则", "学习正则表达式怎么学习")).toBe(true);
  expect(fuzzysearch("学习正则", "正则表达式怎么学习")).toBe(false);
});
