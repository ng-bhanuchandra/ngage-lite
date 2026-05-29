import { FastifyPluginAsync } from "fastify";
import scheduledMeetingsAuthRouter from "./authRouter";

const router: FastifyPluginAsync = async (scheduledMeetingsResource) => {
  // Create /scheduledMeetings authenticated resource
  scheduledMeetingsResource.register(scheduledMeetingsAuthRouter);
};

export default router;
