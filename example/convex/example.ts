import { action, internalAction, mutation } from "./_generated/server.js";
import { v } from "convex/values";
import { Webhook, WorkflowWebhook } from "convex-webhooks";
import { api, components, internal } from "./_generated/api.js";
import { WorkflowManager } from "@convex-dev/workflow";

// using the webhook in an action
export const webhook = new Webhook(
  components.webhooks,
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

// using the webhook in a workflow
export const workflow = new WorkflowManager(components.workflow);

export const workflowWebhook = new WorkflowWebhook(
  components.webhooks,
  workflow,
  "/workflow/example",
  async (ctx, request) => {
    const body = await request.json();
    return body;
  },
  {
    duration: "1m",
    singleUse: true,
  },
);

export const exampleWorkflow = workflow.define({
  args: { baseUrl: v.string() },
  handler: async (ctx, args) => {
    // generate a short lived token
    const token = await workflowWebhook.generateToken(ctx, {
      baseUrl: args.baseUrl, // passed through workflow args since workflow contexts don't have access to process.env
    });

    // call api that requires the token
    await ctx.runAction(internal.example.callConsumerApi, {
      callbackUrl: token.url,
    });

    // wait for the webhook to complete
    const completed = await token.wait();

    console.log("workflow completed", completed);
  },
});

export const callConsumerApi = internalAction({
  args: { callbackUrl: v.string() },
  handler: async (ctx, args) => {
    await fetch(`${process.env.CONVEX_SITE_URL}/consumer`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        callbackUrl: args.callbackUrl,
      }),
    });
  },
});
export const runExampleWorkflow = mutation({
  args: {},
  handler: async (ctx) => {
    await workflow.start(ctx, internal.example.exampleWorkflow, {
      baseUrl: process.env.CONVEX_SITE_URL!,
    });
  },
});
