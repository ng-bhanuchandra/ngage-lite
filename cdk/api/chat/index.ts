import { FastifyPluginAsync } from "fastify";

import chatAuthRouter from "./authRouter";

const router: FastifyPluginAsync = async (chatResource) => {
  // Create /channel authenticated resource
  chatResource.register(chatAuthRouter);
};

export default router;
