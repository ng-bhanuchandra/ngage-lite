import { FastifyPluginAsync } from 'fastify';

import getSession from './getSession';
import getToken from './getToken';
import getLiveStages from './getLiveStages';


const router: FastifyPluginAsync = async (resource) => {
  resource.post('/getSession', getSession);
  resource.post('/getToken', getToken);
  resource.get('/getLiveStages', getLiveStages);

};

export default router;
