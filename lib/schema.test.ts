import { expect, test } from "vitest";
import { parseProcess, sample } from "./schema";

test("parses fenced JSON and rejects a bad shape", () => {
  const fenced = "```json\n" + JSON.stringify(sample) + "\n```";
  expect(parseProcess(fenced).title).toBe("Purchase approval");
  expect(() => parseProcess('{"title":"x"}')).toThrow();
});
