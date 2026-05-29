import { FastifyPluginAsync } from "fastify";
import { fastifyRequestContextPlugin } from "@fastify/request-context";

import authorizer, { UserContext } from "../../channel/authorizer";

import getChatLogs from "./getChatLogs";

declare module "@fastify/request-context" {
  interface RequestContextData {
    user: UserContext;
  }
}

const router: FastifyPluginAsync = async (resource) => {
  resource.register(fastifyRequestContextPlugin, { hook: "preHandler" });
  resource.addHook("preHandler", authorizer);
  resource.post("/getChatLogs", getChatLogs);
};

export default router;
