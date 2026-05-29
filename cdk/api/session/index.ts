import { FastifyPluginAsync } from 'fastify';
import sessionAuthRouter from './authRouter';
import sessionUnauthRouter from './unauthRouter';


const router: FastifyPluginAsync = async (sessionResource) => {
  // Create /session authenticated resource
  sessionResource.register(sessionAuthRouter);

  // Create /session unauthenticated resource
  sessionResource.register(sessionUnauthRouter);
};

export default router;
