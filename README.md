# convex-webhooks

A Convex component for secure, token-based webhook callbacks. Generate
short-lived, optionally single-use tokens that validate incoming webhook
requests before executing your handler.

## Why?

When integrating with external services that support callbacks (payment
processors, transcription services, etc.), you need a way to:

1. Generate a secure callback URL to give to the external service
2. Validate that incoming requests actually came from a legitimate callback
3. Optionally ensure tokens can only be used once
4. Optionally block workflow execution until the callback arrives

This component handles all of that with a simple API.

## Installation

```bash
npm install convex-webhooks
```

Register the component in your `convex/convex.config.ts`:

```typescript
import { defineApp } from "convex/server";
import webhooks from "convex-webhooks/convex.config";

const app = defineApp();
app.use(webhooks);

export default app;
```

If using `WorkflowWebhook`, also install and register `@convex-dev/workflow`:

```bash
npm install @convex-dev/workflow
```

```typescript
import { defineApp } from "convex/server";
import webhooks from "convex-webhooks/convex.config";
import workflow from "@convex-dev/workflow/convex.config";

const app = defineApp();
app.use(webhooks);
app.use(workflow);

export default app;
```

## Usage

This component provides two classes:

- **`Webhook`** — For use in actions. Generate tokens and handle callbacks
  independently.
- **`WorkflowWebhook`** — For use with `@convex-dev/workflow`. Generate tokens
  and `await` the callback within a workflow.

### `Webhook` — Standalone Callbacks

Use `Webhook` when you need to generate a callback URL from an action and handle
the callback independently.

#### 1. Define the webhook

```typescript
// convex/example.ts
import { action } from "./_generated/server";
import { Webhook } from "convex-webhooks";
import { components } from "./_generated/api";

export const webhook = new Webhook(
  components.webhooks,
  "/webhook/transcription", // HTTP route path
  async (ctx, request) => {
    // Called after token validation succeeds
    const body = await request.json();
    console.log("Transcription complete:", body);
    return new Response(null, { status: 200 });
  },
  {
    duration: "30m", // Default token lifetime
    singleUse: true, // Default: tokens invalidate after first use
  },
);
```

#### 2. Register the HTTP route

```typescript
// convex/http.ts
import { httpRouter } from "convex/server";
import { webhook } from "./example";

const http = httpRouter();
webhook.registerWebhook(http);

export default http;
```

#### 3. Generate tokens and use them

```typescript
// convex/example.ts
export const startTranscription = action({
  args: { audioUrl: v.string() },
  handler: async (ctx, args) => {
    // Generate a short-lived, single-use token
    const token = await webhook.generateToken(ctx, {
      duration: "5m",
      singleUse: true,
    });

    // Pass the callback URL to the external service
    await fetch("https://api.transcription-service.com/transcribe", {
      method: "POST",
      body: JSON.stringify({
        audioUrl: args.audioUrl,
        callbackUrl: token.url, // e.g., https://your-app.convex.site/webhook/transcription?token=abc123
      }),
    });
  },
});
```

### `WorkflowWebhook` — Await Callbacks in Workflows

Use `WorkflowWebhook` when you need to pause a workflow until the callback
arrives. This is useful for orchestrating multi-step processes where you need
the callback result to continue.

#### 1. Define the workflow webhook

```typescript
// convex/example.ts
import { internalAction, mutation } from "./_generated/server";
import { v } from "convex/values";
import { WorkflowWebhook } from "convex-webhooks";
import { WorkflowManager } from "@convex-dev/workflow";
import { components, internal } from "./_generated/api";

export const workflow = new WorkflowManager(components.workflow);

export const transcriptionWebhook = new WorkflowWebhook(
  components.webhooks,
  workflow,
  "/workflow/transcription",
  async (ctx, request) => {
    // Parse and return the callback payload
    // This value will be returned by `token.wait()`
    const body = await request.json();
    return body;
  },
  {
    duration: "1h",
    singleUse: true,
  },
);
```

#### 2. Register the HTTP route

```typescript
// convex/http.ts
import { httpRouter } from "convex/server";
import { transcriptionWebhook } from "./example";

const http = httpRouter();
transcriptionWebhook.registerWebhook(http);

export default http;
```

#### 3. Use in a workflow

```typescript
// convex/example.ts
export const processAudio = workflow.define({
  args: {
    audioUrl: v.string(),
    baseUrl: v.string(), // Required: pass CONVEX_SITE_URL through args
  },
  handler: async (ctx, args) => {
    // Generate token (baseUrl required since workflows can't access process.env)
    const token = await transcriptionWebhook.generateToken(ctx, {
      baseUrl: args.baseUrl,
    });

    // Call external service with callback URL
    await ctx.runAction(internal.example.callTranscriptionApi, {
      audioUrl: args.audioUrl,
      callbackUrl: token.url,
    });

    // Block until the webhook callback arrives
    const result = await token.wait();

    // Continue workflow with the callback result
    console.log("Transcription result:", result);
    return result;
  },
});

export const callTranscriptionApi = internalAction({
  args: { audioUrl: v.string(), callbackUrl: v.string() },
  handler: async (ctx, args) => {
    await fetch("https://api.transcription-service.com/transcribe", {
      method: "POST",
      body: JSON.stringify({
        audioUrl: args.audioUrl,
        callbackUrl: args.callbackUrl,
      }),
    });
  },
});

// Start the workflow from a mutation
export const startProcessing = mutation({
  args: { audioUrl: v.string() },
  handler: async (ctx, args) => {
    await workflow.start(ctx, internal.example.processAudio, {
      audioUrl: args.audioUrl,
      baseUrl: process.env.CONVEX_SITE_URL!, // Available in mutations
    });
  },
});
```

## API Reference

### `Webhook`

```typescript
new Webhook(component, path, handler, options?)
```

| Parameter   | Type                                                      | Description                                    |
| ----------- | --------------------------------------------------------- | ---------------------------------------------- |
| `component` | `ComponentApi`                                            | The webhooks component (`components.webhooks`) |
| `path`      | `string`                                                  | HTTP route path (e.g., `/webhook/example`)     |
| `handler`   | `(ctx: ActionCtx, request: Request) => Promise<Response>` | Called after token validation                  |
| `options`   | `WebhookOptions`                                          | Default token options                          |

#### `webhook.generateToken(ctx, options?)`

Generate a new token from an action context.

| Option      | Type       | Default | Description                  |
| ----------- | ---------- | ------- | ---------------------------- |
| `duration`  | `Duration` | `"30m"` | Token lifetime               |
| `singleUse` | `boolean`  | `false` | Delete token after first use |

Returns:

```typescript
{
  token: string;      // The raw token
  url: string;        // Full callback URL with token
  expiresAt?: number; // Expiration timestamp (ms)
  singleUse?: boolean;
}
```

### `WorkflowWebhook`

```typescript
new WorkflowWebhook(component, workflow, path, handler, options?)
```

| Parameter   | Type                                                 | Description                                  |
| ----------- | ---------------------------------------------------- | -------------------------------------------- |
| `component` | `ComponentApi`                                       | The webhooks component                       |
| `workflow`  | `WorkflowManager`                                    | Your workflow manager instance               |
| `path`      | `string`                                             | HTTP route path                              |
| `handler`   | `(ctx: ActionCtx, request: Request) => Promise<any>` | Parse callback and return value for `wait()` |
| `options`   | `WebhookOptions`                                     | Default token options                        |

#### `workflowWebhook.generateToken(ctx, options)`

Generate a token from a workflow context.

| Option      | Type       | Required | Description                                    |
| ----------- | ---------- | -------- | ---------------------------------------------- |
| `baseUrl`   | `string`   | **Yes**  | `CONVEX_SITE_URL` (pass through workflow args) |
| `duration`  | `Duration` | No       | Token lifetime                                 |
| `singleUse` | `boolean`  | No       | Delete token after first use                   |

Returns:

```typescript
{
  token: string;
  url: string;
  expiresAt?: number;
  singleUse?: boolean;
  wait: () => Promise<any>; // Blocks until callback arrives
}
```

### `Duration`

Token lifetime can be specified as:

- `"30s"`, `"1m"`, `"5m"`, `"30m"`, `"1h"`, `"6h"`, `"12h"`, `"1d"`, `"7d"`
- A number (seconds)

## How It Works

### Architecture

The component maintains an isolated `tokens` table with the following schema:

```typescript
tokens: defineTable({
  path: v.string(), // Webhook route path
  token: v.string(), // Random token string
  expiresAt: v.optional(v.number()), // Expiration timestamp
  singleUse: v.optional(v.boolean()), // Delete after validation
  workflowId: v.optional(v.string()), // Associated workflow (WorkflowWebhook only)
}).index("by_path_and_token", ["path", "token"]);
```

### Token Lifecycle

1. **Generation**: `generateToken()` creates a random token, stores it in the
   component's database, and returns a full URL.

2. **Validation**: When a request hits the webhook route, the component:
   - Extracts the token from `?token=` query parameter
   - Looks up the token by path + token value
   - Checks expiration
   - Deletes the token if `singleUse: true`
   - Calls your handler if validation passes

3. **Workflow Integration** (WorkflowWebhook only):
   - Tokens are associated with a `workflowId`
   - When the callback arrives, the handler's return value is sent as an event
     to the workflow
   - `token.wait()` blocks the workflow until this event arrives

### Environment Variables in Workflows

Workflow contexts don't have access to `process.env`. The recommended pattern
is:

1. Accept `baseUrl` as a workflow argument
2. Pass `process.env.CONVEX_SITE_URL` when starting the workflow (from a
   mutation/action where it's available)
3. Pass it to `generateToken()` within the workflow

This follows the
[Convex pattern for environment variables in components](https://docs.convex.dev/components/authoring#environment-variables).

## License

Apache-2.0
