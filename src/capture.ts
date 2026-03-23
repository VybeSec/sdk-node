import { createHash } from "crypto";
import type { Platform } from "@vybesec/types";
import { scrubSensitiveData } from "./scrub";

export interface VybesecNodeConfig {
  key: string;
  platform?: Platform | string;
  runtime?: string;
  serverPlatform?: string;
  environment?: string;
  release?: string;
  ingestUrl?: string;
  debug?: boolean;
  ignoreErrors?: (string | RegExp)[];
}

type CaptureContext = {
  route?: string;
  method?: string;
  statusCode?: number;
  requestBody?: string;
  fatal?: boolean;
  tags?: Record<string, string>;
};

let config: VybesecNodeConfig | null = null;
let handlersRegistered = false;

export function init(userConfig: VybesecNodeConfig): void {
  config = {
    ingestUrl: "https://vybesec-ingest.hexeldigitalstudio.workers.dev",
    environment: process.env.NODE_ENV ?? "production",
    runtime: detectRuntime(),
    serverPlatform: detectServerPlatform(),
    ...userConfig
  };

  if (!handlersRegistered) {
    handlersRegistered = true;
    process.on("uncaughtException", (error: Error) => {
      captureError(error, { fatal: true });
    });

    process.on("unhandledRejection", (reason: unknown) => {
      captureError(reason instanceof Error ? reason : new Error(String(reason)));
    });
  }
}

export function captureError(error: Error | unknown, context: CaptureContext = {}): void {
  if (!config) {
    console.warn("[Vybesec] captureError called before init()");
    return;
  }

  const err = error instanceof Error ? error : new Error(String(error));

  if (config.ignoreErrors?.some((pattern) =>
    typeof pattern === "string"
      ? err.message.includes(pattern)
      : pattern.test(err.message)
  )) {
    return;
  }

  const requestBody = context.requestBody
    ? scrubSensitiveData(context.requestBody).slice(0, 500)
    : undefined;

  const payload = {
    type: "error",
    message: scrubSensitiveData(err.message),
    stackTrace: scrubSensitiveData(err.stack ?? ""),
    errorType: err.name || err.constructor.name,
    source: "server",
    serverRuntime: config.runtime,
    serverPlatform: config.serverPlatform,
    serverRoute: context.route,
    serverMethod: context.method,
    serverStatusCode: context.statusCode,
    requestBody,
    platform: config.platform ?? "other",
    environment: config.environment,
    release: config.release ?? "",
    sdkVersion: SDK_VERSION,
    timestamp: Date.now(),
    tags: context.tags ?? {},
    sessionId: generateSessionId()
  };

  sendToIngest(payload);
}

function sendToIngest(payload: object): void {
  if (!config) return;
  const url = `${config.ingestUrl}/v1/server-events/${config.key}`;
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify([payload])
  }).catch((err) => {
    if (config?.debug) {
      console.error("[Vybesec] Send failed:", err.message ?? err);
    }
  });
}

function detectRuntime(): string {
  if (typeof (globalThis as { Deno?: unknown }).Deno !== "undefined") return "deno";
  if (typeof (globalThis as { EdgeRuntime?: unknown }).EdgeRuntime !== "undefined") return "cloudflare-worker";
  if (typeof process !== "undefined" && process.versions?.node) return "node";
  return "unknown";
}

function detectServerPlatform(): string {
  if (process.env.VERCEL) return "vercel";
  if (process.env.RAILWAY_ENVIRONMENT) return "railway";
  if (process.env.RENDER) return "render";
  if (process.env.FLY_APP_NAME) return "fly";
  if (process.env.REPL_ID) return "replit";
  if (process.env.SUPABASE_URL && typeof (globalThis as { Deno?: unknown }).Deno !== "undefined") {
    return "supabase";
  }
  if (typeof (globalThis as { EdgeRuntime?: unknown }).EdgeRuntime !== "undefined") return "cloudflare";
  return "unknown";
}

function generateSessionId(): string {
  return createHash("sha256")
    .update(`${Date.now()}-${Math.random()}`)
    .digest("hex")
    .slice(0, 16);
}

const SDK_VERSION = "0.1.0";
