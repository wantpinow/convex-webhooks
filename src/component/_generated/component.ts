/* eslint-disable */
/**
 * Generated `ComponentApi` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type { FunctionReference } from "convex/server";

/**
 * A utility for referencing a Convex component's exposed API.
 *
 * Useful when expecting a parameter like `components.myComponent`.
 * Usage:
 * ```ts
 * async function myFunction(ctx: QueryCtx, component: ComponentApi) {
 *   return ctx.runQuery(component.someFile.someQuery, { ...args });
 * }
 * ```
 */
export type ComponentApi<Name extends string | undefined = string | undefined> =
  {
    lib: {
      generateToken: FunctionReference<
        "mutation",
        "internal",
        {
          baseUrl: string;
          expiresAt?: number;
          path: string;
          singleUse?: boolean;
          workflowId?: string;
        },
        {
          expiresAt?: number;
          singleUse?: boolean;
          token: string;
          url: string;
          workflowId?: string;
        },
        Name
      >;
      getAndValidateToken: FunctionReference<
        "mutation",
        "internal",
        { path: string; token: string },
        any,
        Name
      >;
      helloWorld: FunctionReference<"query", "internal", {}, string, Name>;
    };
  };
