import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  tokens: defineTable({
    path: v.string(),
    token: v.string(),
    expiresAt: v.optional(v.number()),
    singleUse: v.optional(v.boolean()),
    workflowId: v.optional(v.string()),
  }).index("by_path_and_token", ["path", "token"]),
});
