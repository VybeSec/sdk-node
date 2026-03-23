import fp from "fastify-plugin";
import { captureError } from "../capture";

export const vybesecPlugin = fp(async (fastify) => {
  fastify.setErrorHandler((error, request, reply) => {
    captureError(error, {
      route: request.routeOptions?.url ?? request.url,
      method: request.method,
      statusCode: reply.statusCode,
      requestBody: request.body
        ? JSON.stringify(request.body).slice(0, 500)
        : undefined
    });
    reply.send(error);
  });
});
