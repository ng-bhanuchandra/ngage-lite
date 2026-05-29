import { FastifyPluginAsync } from 'fastify';
import { fastifyRequestContextPlugin } from '@fastify/request-context';

import authorizer, { UserContext } from '../../channel/authorizer';
import generatePresignedUrl from './generatePresignedUrl';
import getDashboardContent from './getDashboardContent';
import putPresignedUrl from './putPresignedUrl';

declare module '@fastify/request-context' {
  interface RequestContextData {
    user: UserContext;
  }
}

const router: FastifyPluginAsync = async (resource) => {
  resource.register(fastifyRequestContextPlugin, { hook: 'preHandler' });
  resource.addHook('preHandler', authorizer);
  resource.post('/generate-presigned-url', generatePresignedUrl);
  resource.get('/dashboard-content', getDashboardContent);
  resource.post('/presigned-url', putPresignedUrl);
};

export default router;
