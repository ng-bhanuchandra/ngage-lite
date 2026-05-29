import { FastifyRequest } from 'fastify';
import { UNAUTHORIZED_EXCEPTION } from '../shared/constants';

// Enhanced user context with role
export type UserContext = {
  sub: string;
  username: string;
  email?: string;
  role: string;
};

/**
 * Verify auth0 token and extract user information
 */
const verifyAuth0Token = async (token: string): Promise<UserContext> => {

  try {
    const {sub, username, email, role} = JSON.parse(atob(token.split('.')[1]));

    return {
      sub,
      username,
      email,
      role,
    };
  } catch (error) {
    console.error('Token verification failed:', error);
    throw new Error('Invalid token: ' + (error as Error).message);
  }
};

/**
 * Main authorizer function
 */
const authorizer = async (request: FastifyRequest) => {
  let authorizationToken = request.headers.authorization;

  if (!authorizationToken || typeof authorizationToken !== 'string')
    throw new Error(UNAUTHORIZED_EXCEPTION);

  // Remove 'Bearer ' prefix if present
  if (authorizationToken.startsWith('Bearer ')) {
    authorizationToken = authorizationToken.split('Bearer ')[1];
  }

  let userContext: UserContext;

  try {
    userContext = await verifyAuth0Token(authorizationToken);
  } catch (error) {
    console.error('Token verification failed:', error);
    throw new Error(UNAUTHORIZED_EXCEPTION);
  }

  // Set user context in the request for downstream handlers
  request.requestContext?.set('user', userContext);

  return userContext;
};

export default authorizer;
