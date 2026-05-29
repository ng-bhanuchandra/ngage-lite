import fastifyRequestContext from '@fastify/request-context';
import { FastifyPluginAsync } from 'fastify';
import authorizer from '../channel/authorizer';
import { createHandler } from './createHandler';
import { deleteHandler } from './deleteHandler';
import { listHandler } from './listHandler';
import { stageJoinHandler } from './stageJoinHandler';
import { stageDisconnectHandler } from './stageDisconnectHandler';
import { getParticipantLogsHandler } from './getParticipantLogsHandler';
import { getStageParticipantsHandler } from './getStageParticipantsHandler';
import { getParticipantStatusHandler } from './getParticipantStatusHandler';
import { createParticipantTokenHandler } from "./createParticipantTokenHandler";

export const stageRouter: FastifyPluginAsync = async (resource) => {
  resource.register(fastifyRequestContext, { hook: 'preHandler' });
  resource.addHook('preHandler', authorizer);

  resource.post('/createStage', createHandler);
  resource.post('/deleteStage', deleteHandler);
  resource.get('/listStage', listHandler);
  resource.post('/joinStage', stageJoinHandler);
  resource.post('/disconnectStage', stageDisconnectHandler);
  resource.post('/getParticipantLogs', getParticipantLogsHandler);
  resource.post("/getStageParticipants", getStageParticipantsHandler);
  resource.post("/getParticipantStatus", getParticipantStatusHandler);
  resource.post("/createParticipantToken", createParticipantTokenHandler);
};
