import { httpActionGeneric } from "convex/server";
import type {
  GenericActionCtx,
  GenericDataModel,
  HttpRouter,
} from "convex/server";
import type { ComponentApi } from "../component/_generated/component.js";
import { type Duration, durationToMs } from "../component/lib.js";

export type { Duration };

export interface WebhookOptions {
  duration?: Duration;
  singleUse?: boolean;
}

export interface GenerateTokenOptions {
  duration?: Duration;
  singleUse?: boolean;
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
        const isValid = await ctx.runMutation(
          this.component.lib.validateToken,
          {
            path: this.path,
            token,
          },
        );
        if (!isValid) {
          throw new Error("Invalid token");
        }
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

type ActionCtx = Pick<
  GenericActionCtx<GenericDataModel>,
  "runQuery" | "runMutation" | "runAction"
>;
