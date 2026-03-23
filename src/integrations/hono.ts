import type { MiddlewareHandler } from "hono";
import { captureError } from "../capture";

export function vybesecMiddleware(): MiddlewareHandler {
  return async (c, next) => {
    try {
      await next();
    } catch (error) {
      captureError(error instanceof Error ? error : new Error(String(error)), {
        route: c.req.path,
        method: c.req.method
      });
      throw error;
    }
  };
}
