import { httpRouter } from "convex/server";
import { webhook, workflowWebhook } from "./example";
import { httpAction } from "./_generated/server";

const http = httpRouter();

webhook.registerWebhook(http);
workflowWebhook.registerWebhook(http);

// dummy consumer endpoint for testing
http.route({
  path: "/consumer",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const { callbackUrl } = await request.json();

    // call the callback url with the token
    await fetch(callbackUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: "Hello, world!",
      }),
    });

    return new Response(null, { status: 200 });
  }),
});

export default http;
