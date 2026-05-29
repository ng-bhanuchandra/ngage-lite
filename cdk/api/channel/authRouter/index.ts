import { FastifyPluginAsync } from 'fastify';
import { fastifyRequestContextPlugin } from '@fastify/request-context';

import authorizer, { UserContext } from '../authorizer';

import createChannel from './createChannel';
import addToFollowingList from './addToFollowingList';
import resetStreamKey from './resetStreamKey';
import sendStreamAction from './sendStreamAction';
import removeFromFollowingList from './removeFromFollowingList';
import getFollowingChannels from './getFollowingChannels';
import getUser from './getUser';
import sendEvent from './sendEvent';
import createChatToken from './createChatToken';

declare module '@fastify/request-context' {
  interface RequestContextData {
    user: UserContext;
  }
}

const router: FastifyPluginAsync = async (resource) => {
  resource.register(fastifyRequestContextPlugin, { hook: 'preHandler' });
  resource.addHook('preHandler', authorizer);
  resource.get('/streamKey/reset', resetStreamKey);
  resource.get('/followingList', getFollowingChannels);
  resource.get('/getUser', getUser);

  resource.post('/actions/send', sendStreamAction);
 
  resource.post('/resources/createChannel', createChannel);

  resource.put('/followingList/add', addToFollowingList);
  resource.put('/followingList/remove', removeFromFollowingList);
  resource.post('/event/send', sendEvent);
  resource.post('/chatToken/create', createChatToken);

};

export default router;
