/// <reference types="vite/client" />

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api.js";
import { initConvexTest } from "./setup.test.js";

describe("component lib", () => {
  beforeEach(async () => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  test("hello returns greeting", async () => {
    const t = initConvexTest();
    const result = await t.query(api.lib.hello, {});
    expect(result).toBe("Hello from component!");
  });
});
