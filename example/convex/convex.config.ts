import { defineApp } from "convex/server";
import ephemeralWebhooks from "convex-ephemeral-webhooks/convex.config.js";
import workflow from "@convex-dev/workflow/convex.config";

const app = defineApp();
app.use(ephemeralWebhooks);
app.use(workflow);

export default app;
