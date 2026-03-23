import { captureError } from "../capture";

export function withVybesec(
  handler: (req: Request) => Promise<Response>
): (req: Request) => Promise<Response> {
  return async (req: Request) => {
    const url = new URL(req.url);
    const route = url.pathname;
    const method = req.method;

    try {
      return await handler(req);
    } catch (error) {
      captureError(error, {
        route,
        method,
        statusCode: 500
      });
      throw error;
    }
  };
}

export function withVybesecApi(
  handler: (req: any, res: any) => Promise<unknown> | unknown
): (req: any, res: any) => Promise<unknown> {
  return async (req, res) => {
    try {
      return await handler(req, res);
    } catch (error) {
      captureError(error, {
        route: req?.url ?? req?.route?.path,
        method: req?.method,
        statusCode: res?.statusCode ?? 500
      });
      throw error;
    }
  };
}
