import { v } from "convex/values";
import { query } from "./_generated/server.js";

// Example placeholder query - replace with your component's functionality
export const hello = query({
  args: {},
  returns: v.string(),
  handler: async () => {
    return "Hello from component!";
  },
});
