import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { initConvexTest } from "./setup.test";
import { api } from "./_generated/api";

describe("example", () => {
  beforeEach(async () => {
    vi.useFakeTimers();
  });

  afterEach(async () => {
    vi.useRealTimers();
  });

  test("helloFromComponent returns greeting", async () => {
    const t = initConvexTest();
    const result = await t.query(api.example.helloFromComponent, {});
    expect(result).toBe("Hello from component!");
  });
});
