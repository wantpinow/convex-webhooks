import { httpActionGeneric } from "convex/server";
import type {
  GenericActionCtx,
  GenericDataModel,
  HttpRouter,
} from "convex/server";
import type { ComponentApi } from "../component/_generated/component.js";
import { type Duration, durationToMs } from "../component/lib.js";
import {
  defineEvent,
  type WorkflowCtx,
  type WorkflowId,
  type WorkflowManager,
} from "@convex-dev/workflow";
import type { Doc, Id } from "../component/_generated/dataModel.js";
import { v, type Infer } from "convex/values";

export type { Duration };

export interface WebhookOptions {
  duration?: Duration;
  singleUse?: boolean;
}

export interface GenerateTokenOptions {
  duration?: Duration;
  singleUse?: boolean;
}

export interface WorkflowGenerateTokenOptions extends GenerateTokenOptions {
  baseUrl: string;
}

export class Webhook {
  private duration?: Duration;
  private singleUse: boolean;

  constructor(
    public component: ComponentApi,
    public path: string,
    public handler: (ctx: ActionCtx, request: Request) => Promise<Response>,
    options?: WebhookOptions,
  ) {
    this.duration = options?.duration ?? "30m";
    this.singleUse = options?.singleUse ?? false;
  }

  registerWebhook(http: HttpRouter) {
    http.route({
      path: this.path,
      method: "POST",
      handler: httpActionGeneric(async (ctx, request) => {
        const url = new URL(request.url);
        const token = url.searchParams.get("token");
        if (!token) {
          throw new Error("Missing token");
        }
        const tokenDoc: Doc<"tokens"> = await ctx.runMutation(
          this.component.lib.getAndValidateToken,
          {
            path: this.path,
            token,
          },
        );
        return await this.handler(ctx, request);
      }),
    });
  }

  async generateToken(ctx: ActionCtx, options?: GenerateTokenOptions) {
    if (!process.env.CONVEX_SITE_URL) {
      throw new Error("CONVEX_SITE_URL is not set");
    }
    const duration = options?.duration ?? this.duration;
    const singleUse = options?.singleUse ?? this.singleUse;
    const expiresAt = duration
      ? Date.now() + durationToMs(duration)
      : undefined;
    const token = await ctx.runMutation(this.component.lib.generateToken, {
      baseUrl: process.env.CONVEX_SITE_URL,
      path: this.path,
      expiresAt,
      singleUse: singleUse || undefined,
    });
    return token;
  }
}

export const WEBHOOK_COMPLETE_EVENT = "webhook-complete";
export const podcastTranscriptionCompletedEvent = defineEvent({
  name: WEBHOOK_COMPLETE_EVENT,
  validator: v.any(),
});

export class WorkflowWebhook {
  private duration?: Duration;
  private singleUse: boolean;

  constructor(
    public component: ComponentApi,
    public workflow: WorkflowManager,
    public path: string,
    public handler: (ctx: ActionCtx, request: Request) => Promise<any>,
    options?: WebhookOptions,
  ) {
    this.duration = options?.duration ?? "30m";
    this.singleUse = options?.singleUse ?? false;
  }

  registerWebhook(http: HttpRouter) {
    http.route({
      path: this.path,
      method: "POST",
      handler: httpActionGeneric(async (ctx, request) => {
        const url = new URL(request.url);
        const token = url.searchParams.get("token");
        if (!token) {
          throw new Error("Missing token");
        }
        const tokenDoc: Doc<"tokens"> = await ctx.runMutation(
          this.component.lib.getAndValidateToken,
          {
            path: this.path,
            token,
          },
        );
        if (!tokenDoc.workflowId) {
          throw new Error("Token is not associated with a workflow");
        }
        const result = await this.handler(ctx, request);
        await this.workflow.sendEvent(ctx, {
          name: WEBHOOK_COMPLETE_EVENT,
          workflowId: tokenDoc.workflowId as WorkflowId,
          value: result,
        });
        return new Response(null, { status: 200 });
      }),
    });
  }

  async generateToken(ctx: WorkflowCtx, options: WorkflowGenerateTokenOptions) {
    const { baseUrl, duration, singleUse } = options;
    const effectiveDuration = duration ?? this.duration;
    const effectiveSingleUse = singleUse ?? this.singleUse;
    const expiresAt = effectiveDuration
      ? Date.now() + durationToMs(effectiveDuration)
      : undefined;
    const token = await ctx.runMutation(this.component.lib.generateToken, {
      baseUrl,
      path: this.path,
      expiresAt,
      singleUse: effectiveSingleUse || undefined,
      workflowId: ctx.workflowId,
    });

    return {
      ...token,
      wait: async () =>
        await ctx.awaitEvent(podcastTranscriptionCompletedEvent),
    };
  }
}

type ActionCtx = Pick<
  GenericActionCtx<GenericDataModel>,
  "runQuery" | "runMutation" | "runAction"
>;
