import { queryGeneric } from "convex/server";
import type { ComponentApi } from "../component/_generated/component.js";

// See the example/convex/example.ts file for how to use this component.

/**
 * Example function wrapper that calls the component's hello function.
 * You can add your own wrapper functions here.
 */
export function createApi(component: ComponentApi) {
  return {
    hello: queryGeneric({
      args: {},
      handler: async (ctx) => {
        return await ctx.runQuery(component.lib.hello, {});
      },
    }),
  };
}
