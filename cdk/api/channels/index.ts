import { FastifyPluginAsync } from 'fastify';

import getChannelData from './getChannelData';
import getLiveChannels from './getLiveChannels';

const router: FastifyPluginAsync = async (resource) => {
  resource.get('/:channelOwnerUsername', getChannelData);
  resource.get('/getLiveChannels', getLiveChannels);
};

export default router;
