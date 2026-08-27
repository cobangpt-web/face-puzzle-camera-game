import { useCallback, useEffect, useRef, useState } from "react";

export type CameraStatus = "idle" | "requesting" | "ready" | "error";

interface CameraState {
  errorMessage: string | null;
  startCamera: () => Promise<boolean>;
  status: CameraStatus;
  stopCamera: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
}

export function useCamera(): CameraState {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const releaseCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const stopCamera = useCallback(() => {
    releaseCamera();
    setErrorMessage(null);
    setStatus("idle");
  }, [releaseCamera]);

  const startCamera = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !navigator.mediaDevices?.getUserMedia) {
      setErrorMessage("이 브라우저에서는 카메라를 사용할 수 없습니다.");
      setStatus("error");
      return false;
    }

    setStatus("requesting");
    setErrorMessage(null);

    try {
      releaseCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
      });
      streamRef.current = stream;
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (streamRef.current !== stream) return;
        streamRef.current = null;
        video.srcObject = null;
        setErrorMessage("카메라 연결이 중단됐습니다. 카메라를 다시 켜주세요.");
        setStatus("error");
      }, { once: true });
      video.srcObject = stream;
      await video.play();
      setStatus("ready");
      return true;
    } catch (error) {
      console.error("Camera startup failed", error);
      releaseCamera();
      setErrorMessage(getCameraErrorMessage(error));
      setStatus("error");
      return false;
    }
  }, [releaseCamera]);

  useEffect(() => releaseCamera, [releaseCamera]);

  return { errorMessage, startCamera, status, stopCamera, videoRef };
}

function getCameraErrorMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "카메라 권한이 꺼져 있습니다. 주소창의 카메라 권한을 허용해 주세요.";
  }

  if (error instanceof DOMException && error.name === "NotFoundError") {
    return "연결된 카메라를 찾지 못했습니다.";
  }

  return "카메라를 시작하지 못했습니다. 다른 앱이 카메라를 사용 중인지 확인해 주세요.";
}
