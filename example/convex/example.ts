import { query } from "./_generated/server.js";
import { components } from "./_generated/api.js";
import { createApi } from "convex-ephemeral-webhooks";

// Example: call component function directly
export const helloFromComponent = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.runQuery(components.convexEphemeralWebhooks.lib.hello, {});
  },
});

// Example: use the client wrapper
export const { hello } = createApi(components.convexEphemeralWebhooks);
