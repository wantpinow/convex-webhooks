import { defineApp } from "convex/server";
import webhooks from "convex-webhooks/convex.config.js";
import workflow from "@convex-dev/workflow/convex.config";

const app = defineApp();
app.use(webhooks);
app.use(workflow);

export default app;
