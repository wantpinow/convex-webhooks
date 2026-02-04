import { action } from "./_generated/server.js";
import { Webhook } from "convex-ephemeral-webhooks";
import { components } from "./_generated/api.js";

export const webhook = new Webhook(
  components.ephemeralWebhooks,
  "/webhook/example",
  async (ctx, request) => {
    // called once the token has been validated
    console.log("webhook example test called with request url", request.url);
    return new Response(null, { status: 200 });
  },
);

export const exampleAction = action({
  args: {},
  handler: async (ctx) => {
    // generate a short lived token
    const token = await webhook.generateToken(ctx, {
      duration: "1m",
      singleUse: true,
    });

    // call api that requires the token
    await fetch(`${process.env.CONVEX_SITE_URL}/consumer`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        callbackUrl: token.url,
      }),
    });
  },
});
