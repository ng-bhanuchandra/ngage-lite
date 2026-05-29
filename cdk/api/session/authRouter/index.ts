import { FastifyPluginAsync } from 'fastify';
import { fastifyRequestContextPlugin } from '@fastify/request-context';

import authorizer, { UserContext } from '../../channel/authorizer';

import startSession from './startSession';
import endSession from './endSession';
import getSessionsByUser from './getSessionsByUser';
import toggleStageBroadcast from './toggleStageBroadcast';
import addParticipant from './addParticipant';
import removeParticipant from './removeParticipant';
import getSessionByParticipant from './getSessionsByParticipant';
import searchRecordingSessions from './searchRecordingSessions';
import uploadVideo from './uploadVideo';
declare module '@fastify/request-context' {
  interface RequestContextData {
    user: UserContext;
  }
}

const router: FastifyPluginAsync = async (resource) => {
  resource.register(fastifyRequestContextPlugin, { hook: 'preHandler' });
  resource.addHook('preHandler', authorizer);

  resource.post('/startSession', startSession);
  resource.post('/endSession', endSession);
  resource.post('/getSessionsByUser', getSessionsByUser);
  resource.post('/uploadVideo', uploadVideo);
  resource.post("/getSessionsByParticipant", getSessionByParticipant);
  resource.post('/toggleStageBroadcast', toggleStageBroadcast);
  resource.post("/addParticipant", addParticipant);
  resource.post("/removeParticipant", removeParticipant);
  resource.post("/searchRecordingSessions", searchRecordingSessions);
};

export default router;
