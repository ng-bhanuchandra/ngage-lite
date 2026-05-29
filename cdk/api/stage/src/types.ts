import { IVS, IVSRealTime } from "aws-sdk";

type UserAttributes = {
  // avatarUrl: string;
  username: string;
  "featured-channel-slot": string;
};

type ChannelResponse = {
  id: IVS.Types.ChannelArn;
  playbackUrl: IVS.Types.PlaybackURL;
  ingestEndpoint: IVS.Types.IngestEndpoint;
  streamKey: IVS.Types.StreamKeyValue;
};

type ChannelData = {
  channelId: IVS.Types.ChannelArn;
  playbackUrl: IVS.Types.PlaybackURL;
  ingestEndpoint: IVS.Types.IngestEndpoint;
  streamKey: IVS.Types.StreamKeyValue;
};

type StageResponse = {
  id: IVSRealTime.Types.StageArn;
  token: IVSRealTime.Types.ParticipantToken;
};

type Headers = {
  "Content-Type": string;
  "Access-Control-Allow-Headers": string;
  "Access-Control-Allow-Origin": string;
  "Access-Control-Allow-Methods": string;
};

type MultiHostGroup = {
  groupId: string;
  // channelId: IVS.Types.ChannelArn;
  stageAttributes: UserAttributes;
  stageId: IVSRealTime.Types.StageArn;
};

export {
  ChannelResponse,
  Headers,
  MultiHostGroup,
  StageResponse,
  UserAttributes,
  ChannelData,
};
