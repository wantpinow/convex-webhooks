import { defineApp } from "convex/server";
import convexEphemeralWebhooks from "convex-ephemeral-webhooks/convex.config.js";

const app = defineApp();
app.use(convexEphemeralWebhooks);

export default app;
