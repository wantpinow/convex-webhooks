import { defineApp } from "convex/server";
import ephemeralWebhooks from "convex-ephemeral-webhooks/convex.config.js";

const app = defineApp();
app.use(ephemeralWebhooks);

export default app;
