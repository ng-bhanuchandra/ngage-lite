  import * as jwt from 'jsonwebtoken'
  import { FastifyReply, FastifyRequest } from 'fastify';
  import { UNEXPECTED_EXCEPTION } from '../../shared/constants';
  import { DateTime } from 'luxon'

  type GetTokenRequestBody = { 
    username: string;
    sub: string;
    role?: string | string[];
    givenName?: string;
    surname?: string;
    email?: string;

 };
  interface GetTokenResponseBody{
    token: string
}
interface AuthPayload {
	username: string
	sub: string
}

const authSignKey =  '123456789'

  const handler = async (
    request: FastifyRequest<{ Body: GetTokenRequestBody }>,
    reply: FastifyReply
  ) => {
    const { sub, username, role, email, givenName, surname } = request.body;
    let responseBody: GetTokenResponseBody = {
     token: ''
    };
    try {        
        const token = jwt.sign({
            iss: "IVS JWT Token Issuer",
            iat: DateTime.now().toUnixInteger(),
            exp: DateTime.now().plus({ year: 1}).toUnixInteger(),
            aud: "https://ngenux.com",
            sub: sub,
            givenName: givenName ?? 'Student',
            surname: surname ?? 'Student',
            email: email ?? 'student@example.com',
            role: role ?? 'STUDENT',
            username: username
        }, authSignKey);

        responseBody.token = token
      } catch (error) {
      console.error(error);
  
      reply.statusCode = 500;
  
      return reply.send({ __type: UNEXPECTED_EXCEPTION });
    }
  
    reply.statusCode = 201;
  
    return reply.send(responseBody);
  };
  
  export default handler;
  