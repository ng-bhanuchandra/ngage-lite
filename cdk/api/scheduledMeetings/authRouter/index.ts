import { FastifyPluginAsync } from "fastify";
import { fastifyRequestContextPlugin } from "@fastify/request-context";

import authorizer, { UserContext } from "../../channel/authorizer";
import createScheduledMeeting from "./createScheduledMeeting";
import getScheduledMeetingsByHost from "./getScheduledMeetingsByHost";
import getScheduledMeeting from "./getScheduledMeeting";
import updateScheduledMeeting from "./updateScheduledMeeting";
import deleteScheduledMeeting from "./deleteScheduledMeeting";
import getScheduledMeetingsByParticipant from "./getScheduledMeetingsByParticipant";
import getScheduledMeetingsBySessionId from "./getScheduledMeetingBySessionId";

declare module "@fastify/request-context" {
  interface RequestContextData {
    user: UserContext;
  }
}

const router: FastifyPluginAsync = async (resource) => {
  resource.register(fastifyRequestContextPlugin, { hook: "preHandler" });
  resource.addHook("preHandler", authorizer);

  resource.post("/createScheduledMeeting", createScheduledMeeting);
  resource.get("/getScheduledMeetingsByHost", getScheduledMeetingsByHost);
  resource.post("/getScheduledMeeting", getScheduledMeeting);
  resource.post("/getScheduledMeetingBySessionId", getScheduledMeetingsBySessionId);
  resource.post("/updateScheduledMeeting", updateScheduledMeeting);
  resource.post("/deleteScheduledMeeting", deleteScheduledMeeting);
  resource.get("/getScheduledMeetingsByParticipant", getScheduledMeetingsByParticipant);
};

export default router;
