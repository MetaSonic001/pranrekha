"use client";

import { VOICE_URL } from "@/lib/api";

export type CallState = "idle" | "connecting" | "connected" | "failed" | "ended";

export interface CallHandle {
  end: () => Promise<void>;
  setMic: (on: boolean) => void;
}

/**
 * Real-time call to the Pipecat voice agent over SmallWebRTC.
 * incident_id + language travel both as requestData and on the query string (the bot accepts either).
 */
export async function startCall(opts: {
  incidentId: string;
  language: "hi" | "en";
  audioEl: HTMLAudioElement;
  onState: (s: CallState) => void;
  onLocalLevel: (l: number) => void;
  onRemoteLevel: (l: number) => void;
}): Promise<CallHandle> {
  const [{ PipecatClient }, { SmallWebRTCTransport }] = await Promise.all([import("@pipecat-ai/client-js"), import("@pipecat-ai/small-webrtc-transport")]);
  const endpoint = `${VOICE_URL}/api/offer?incident_id=${opts.incidentId}&language=${opts.language}`;
  const transport = new SmallWebRTCTransport({ waitForICEGathering: true });
  const client = new PipecatClient({
    transport,
    enableMic: true,
    enableCam: false,
    callbacks: {
      onConnected: () => opts.onState("connected"),
      onDisconnected: () => opts.onState("ended"),
      onLocalAudioLevel: opts.onLocalLevel,
      onRemoteAudioLevel: (l) => opts.onRemoteLevel(l),
      onTrackStarted: (track, participant) => {
        if (track.kind === "audio" && !participant?.local) {
          opts.audioEl.srcObject = new MediaStream([track]);
          void opts.audioEl.play().catch(() => {});
        }
      },
    },
  });
  opts.onState("connecting");
  try {
    await client.connect({
      webrtcRequestParams: { endpoint, requestData: { incident_id: opts.incidentId, language: opts.language }, timeout: 20000 },
    } as never);
  } catch (e) {
    opts.onState("failed");
    await client.disconnect().catch(() => {});
    throw e;
  }
  return {
    end: async () => {
      await client.disconnect().catch(() => {});
      opts.onState("ended");
    },
    setMic: (on) => client.enableMic(on),
  };
}
