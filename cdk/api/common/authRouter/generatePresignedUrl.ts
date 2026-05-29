import { FastifyReply, FastifyRequest } from "fastify";

import { generatePresignedGetUrl } from "../../channel/helpers";
import { BAD_REQUEST_EXCEPTION, UNEXPECTED_EXCEPTION } from "../../shared/constants";
import { BUCKET_KEY_NOT_FOUND_ERROR, URL_NOT_FOUND_ERROR } from "../constants";

interface PresignedUrlRequestBody {
   bucketName:string;
   key:string;
   expirySeconds?:number
}

const handler = async (
  request: FastifyRequest<{ Body: PresignedUrlRequestBody }>,
  reply: FastifyReply
) => {
  const {bucketName,key,expirySeconds } = request.body;

    try {
    
      if (!bucketName || !key) {
         reply.statusCode = 400;
         return reply.send({ __type: BAD_REQUEST_EXCEPTION, message: BUCKET_KEY_NOT_FOUND_ERROR });
      }

      // Generate the presigned URL
      const presignedUrl = await generatePresignedGetUrl({ bucketName, key, expirySeconds });

      // Respond with the URL
      reply.statusCode = 201;
      return reply.send({ presignedUrl });
    } catch (error) {
      console.error('Error generating presigned URL:', error);
      reply.statusCode = 500;
      return reply.send({ __type: UNEXPECTED_EXCEPTION, error: error });
    }
};

export default handler;
