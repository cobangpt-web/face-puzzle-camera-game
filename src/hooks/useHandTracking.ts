import { useEffect, useState } from "react";
import type { HandLandmarker } from "@mediapipe/tasks-vision";

import {
  hasTrackingJump,
  resolvePinchState,
  smoothLandmarks,
  type HandLandmarkPoint,
} from "../game/gesture";

export interface HandFrame {
  landmarks: readonly HandLandmarkPoint[];
  pinching: boolean;
}

export type HandTrackingStatus = "idle" | "loading" | "ready" | "error";

interface HandTrackingState {
  errorMessage: string | null;
  frame: HandFrame | null;
  status: HandTrackingStatus;
}

const WASM_ROOT = "/mediapipe/wasm";
const MODEL_PATH = "/mediapipe/models/hand_landmarker.task";
const DETECTION_INTERVAL_MS = 50;
const MAX_CONSECUTIVE_FAILURES = 3;

export function useHandTracking(
  video: HTMLVideoElement | null,
  enabled: boolean,
): HandTrackingState {
  const [frame, setFrame] = useState<HandFrame | null>(null);
  const [status, setStatus] = useState<HandTrackingStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !video) {
      setFrame(null);
      setStatus("idle");
      return;
    }

    let cancelled = false;
    let landmarker: HandLandmarker | null = null;
    let stopDetection: () => void = () => undefined;
    let previousLandmarks: readonly HandLandmarkPoint[] | null = null;
    let wasPinching = false;
    setStatus("loading");
    setErrorMessage(null);

    void createHandLandmarker().then((createdLandmarker) => {
      if (cancelled) return createdLandmarker.close();
      landmarker = createdLandmarker;
      setStatus("ready");
      stopDetection = startDetectionLoop(video, createdLandmarker, {
        onError: () => {
          setStatus("error");
          setFrame(null);
          setErrorMessage("손 추적이 중단됐습니다. 제스처를 껐다가 다시 켜주세요.");
        },
        onLandmarks: (landmarks) => {
          if (!landmarks) {
            previousLandmarks = null;
            wasPinching = false;
            setFrame(null);
            return;
          }
          if (hasTrackingJump(previousLandmarks, landmarks)) wasPinching = false;
          const smoothed = smoothLandmarks(previousLandmarks, landmarks);
          wasPinching = resolvePinchState(wasPinching, smoothed);
          previousLandmarks = smoothed;
          setFrame({ landmarks: smoothed, pinching: wasPinching });
        },
      });
    }).catch((error: unknown) => {
      console.error("Hand tracking startup failed", error);
      if (!cancelled) showStartupError(setStatus, setErrorMessage);
    });

    return () => {
      cancelled = true;
      stopDetection();
      landmarker?.close();
    };
  }, [enabled, video]);

  return { errorMessage, frame, status };
}

interface DetectionCallbacks {
  onError: (error: unknown) => void;
  onLandmarks: (landmarks: readonly HandLandmarkPoint[] | null) => void;
}

function startDetectionLoop(
  video: HTMLVideoElement,
  landmarker: HandLandmarker,
  callbacks: DetectionCallbacks,
): () => void {
  let animationFrame = 0;
  let consecutiveFailures = 0;
  let lastDetectionTime = 0;
  let lastVideoTime = -1;
  let stopped = false;

  const detect = () => {
    if (stopped) return;
    const now = performance.now();
    if (shouldDetect(video, now, lastDetectionTime, lastVideoTime)) {
      try {
        const result = landmarker.detectForVideo(video, now);
        callbacks.onLandmarks(result.landmarks[0] ?? null);
        consecutiveFailures = 0;
        lastDetectionTime = now;
        lastVideoTime = video.currentTime;
      } catch (error) {
        consecutiveFailures += 1;
        console.error("Hand tracking frame failed", error);
        if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
          stopped = true;
          callbacks.onError(error);
          return;
        }
      }
    }
    animationFrame = requestAnimationFrame(detect);
  };

  animationFrame = requestAnimationFrame(detect);
  return () => {
    stopped = true;
    cancelAnimationFrame(animationFrame);
  };
}

function shouldDetect(
  video: HTMLVideoElement,
  now: number,
  lastDetectionTime: number,
  lastVideoTime: number,
): boolean {
  return video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
    && video.currentTime !== lastVideoTime
    && now - lastDetectionTime >= DETECTION_INTERVAL_MS;
}

async function createHandLandmarker(): Promise<HandLandmarker> {
  const { FilesetResolver, HandLandmarker } = await import("@mediapipe/tasks-vision");
  const vision = await FilesetResolver.forVisionTasks(WASM_ROOT);

  try {
    return await HandLandmarker.createFromOptions(vision, createOptions("GPU"));
  } catch {
    return HandLandmarker.createFromOptions(vision, createOptions("CPU"));
  }
}

function createOptions(delegate: "CPU" | "GPU") {
  return {
    baseOptions: { modelAssetPath: MODEL_PATH, delegate },
    minHandDetectionConfidence: 0.55,
    minHandPresenceConfidence: 0.55,
    minTrackingConfidence: 0.5,
    numHands: 1,
    runningMode: "VIDEO" as const,
  };
}

function showStartupError(
  setStatus: (status: HandTrackingStatus) => void,
  setErrorMessage: (message: string) => void,
) {
  setStatus("error");
  setErrorMessage("손 추적을 불러오지 못했습니다. 터치나 마우스로 계속 플레이할 수 있어요.");
}
