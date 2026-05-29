import { FastifyReply, FastifyRequest } from "fastify";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { s3Client } from "../../shared/helpers";
import { BAD_REQUEST_EXCEPTION, UNEXPECTED_EXCEPTION } from "../../shared/constants";
import { BUCKET_KEY_NOT_FOUND_ERROR } from "../constants";

interface PresignedUrlRequestBody {
  bucketName: string;
  key: string;
  expirySeconds?: number;
  contentType?: string;
}

const handler = async (
  request: FastifyRequest<{ Body: PresignedUrlRequestBody }>,
  reply: FastifyReply
) => {
  const { bucketName, key, expirySeconds = 120, contentType = "application/octet-stream" } = request.body;

  try {
    if (!bucketName || !key) {
      reply.statusCode = 400;
      return reply.send({ __type: BAD_REQUEST_EXCEPTION, message: BUCKET_KEY_NOT_FOUND_ERROR });
    }

    // Generate the presigned PUT URL
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      ContentType: contentType,
    });

    const presignedUrl = await getSignedUrl(s3Client, command, { expiresIn: expirySeconds });

    reply.statusCode = 201;
    return reply.send({ presignedUrl });
  } catch (error) {
    console.error('Error generating presigned PUT URL:', error);
    reply.statusCode = 500;
    return reply.send({ __type: UNEXPECTED_EXCEPTION, error: error });
  }
};

export default handler;