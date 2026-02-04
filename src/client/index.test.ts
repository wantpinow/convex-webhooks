import { describe, expect, test } from "vitest";
import { createApi } from "./index.js";
import { anyApi, type ApiFromModules } from "convex/server";
import { components, initConvexTest } from "./setup.test.js";

export const { hello } = createApi(components.convexEphemeralWebhooks);

const testApi = (
  anyApi as unknown as ApiFromModules<{
    "index.test": {
      hello: typeof hello;
    };
  }>
)["index.test"];

describe("client tests", () => {
  test("should be able to use client", async () => {
    const t = initConvexTest();
    const result = await t.query(testApi.hello, {});
    expect(result).toBe("Hello from component!");
  });
});
