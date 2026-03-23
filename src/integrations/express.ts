import type { Request, Response, NextFunction, ErrorRequestHandler } from "express";
import { captureError } from "../capture";

export function vybesecErrorHandler(): ErrorRequestHandler {
  return (err: Error, req: Request, res: Response, next: NextFunction) => {
    captureError(err, {
      route: req.route?.path ?? req.path,
      method: req.method,
      statusCode: res.statusCode,
      requestBody: req.body ? JSON.stringify(req.body).slice(0, 500) : undefined
    });
    next(err);
  };
}
