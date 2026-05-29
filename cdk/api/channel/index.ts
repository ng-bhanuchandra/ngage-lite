import { FastifyPluginAsync } from 'fastify';

import channelAuthRouter from './authRouter';

const router: FastifyPluginAsync = async (channelResource) => {
  // Create /channel authenticated resource
  channelResource.register(channelAuthRouter);

};

export default router;
