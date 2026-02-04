import { v } from "convex/values";
import { mutation, query } from "./_generated/server.js";

// Duration can be a number (seconds) or a string literal
export const durationValidator = v.union(
  v.literal("30s"),
  v.literal("1m"),
  v.literal("5m"),
  v.literal("30m"),
  v.literal("1h"),
  v.literal("6h"),
  v.literal("12h"),
  v.literal("1d"),
  v.literal("7d"),
  v.number(),
);

export type Duration =
  | "30s"
  | "1m"
  | "5m"
  | "30m"
  | "1h"
  | "6h"
  | "12h"
  | "1d"
  | "7d"
  | number;

// Convert duration to milliseconds
export function durationToMs(duration: Duration): number {
  if (typeof duration === "number") {
    return duration * 1000;
  }
  const durationMap: Record<string, number> = {
    "30s": 30 * 1000,
    "1m": 60 * 1000,
    "5m": 5 * 60 * 1000,
    "30m": 30 * 60 * 1000,
    "1h": 60 * 60 * 1000,
    "6h": 6 * 60 * 60 * 1000,
    "12h": 12 * 60 * 60 * 1000,
    "1d": 24 * 60 * 60 * 1000,
    "7d": 7 * 24 * 60 * 60 * 1000,
  };
  return durationMap[duration];
}

export const randomToken = () =>
  Math.random().toString(36).substring(2, 15) +
  Math.random().toString(36).substring(2, 15);

export const generateToken = mutation({
  args: {
    baseUrl: v.string(),
    path: v.string(),
    expiresAt: v.optional(v.number()),
    singleUse: v.optional(v.boolean()),
    workflowId: v.optional(v.string()),
  },
  returns: v.object({
    token: v.string(),
    url: v.string(),
    expiresAt: v.optional(v.number()),
    singleUse: v.optional(v.boolean()),
    workflowId: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    const token = randomToken();
    const url = `${args.baseUrl}${args.path}?token=${token}`;
    await ctx.db.insert("tokens", {
      path: args.path,
      token,
      expiresAt: args.expiresAt,
      singleUse: args.singleUse,
      workflowId: args.workflowId,
    });
    return { token, url, expiresAt: args.expiresAt, singleUse: args.singleUse };
  },
});

// Use mutation instead of query so we can delete single-use tokens
export const getAndValidateToken = mutation({
  args: {
    path: v.string(),
    token: v.string(),
  },
  handler: async (ctx, args) => {
    const tokenDoc = await ctx.db
      .query("tokens")
      .withIndex("by_path_and_token", (q) =>
        q.eq("path", args.path).eq("token", args.token),
      )
      .unique();
    if (!tokenDoc) {
      throw new Error("Token not found");
    }
    // Check if token has expired (if expiresAt is set)
    if (tokenDoc.expiresAt !== undefined && Date.now() > tokenDoc.expiresAt) {
      throw new Error("Token has expired");
    }
    // Delete single-use tokens after validation
    if (tokenDoc.singleUse) {
      await ctx.db.delete(tokenDoc._id);
    }
    return tokenDoc;
  },
});

export const helloWorld = query({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    return "hello world";
  },
});
