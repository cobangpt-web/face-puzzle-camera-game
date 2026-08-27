import { useEffect, useMemo, useState } from "react";

import { GameCanvas } from "./components/GameCanvas";
import { KeyboardControls } from "./components/KeyboardControls";
import {
  createSolvedOrder,
  isSolved,
  shuffleTiles,
  swapTiles,
  type TileOrder,
} from "./game/puzzle";
import { useCamera } from "./hooks/useCamera";
import { useHandTracking } from "./hooks/useHandTracking";

type GamePhase = "intro" | "preview" | "playing" | "won";

export function App() {
  const camera = useCamera();
  const [phase, setPhase] = useState<GamePhase>("intro");
  const [order, setOrder] = useState<TileOrder>(createSolvedOrder);
  const [moves, setMoves] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [gestureEnabled, setGestureEnabled] = useState(true);
  const handTracking = useHandTracking(
    camera.status === "ready" ? camera.videoRef.current : null,
    camera.status === "ready" && gestureEnabled,
  );

  useEffect(() => {
    if (phase !== "playing" || startedAt === null) return;
    const updateTimer = () => setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    updateTimer();
    const timer = window.setInterval(updateTimer, 250);
    return () => window.clearInterval(timer);
  }, [phase, startedAt]);

  useEffect(() => {
    if (camera.status !== "error" || phase === "intro") return;
    setOrder(createSolvedOrder());
    setMoves(0);
    setElapsedSeconds(0);
    setStartedAt(null);
    setPhase("intro");
  }, [camera.status, phase]);

  const formattedTime = useMemo(() => formatTime(elapsedSeconds), [elapsedSeconds]);

  const handleCameraStart = async () => {
    const started = await camera.startCamera();
    if (started) setPhase("preview");
  };

  const startPuzzle = () => {
    setOrder(shuffleTiles());
    setMoves(0);
    setElapsedSeconds(0);
    setStartedAt(Date.now());
    setPhase("playing");
  };

  const handleSwap = (firstIndex: number, secondIndex: number) => {
    if (phase !== "playing") return;
    const nextOrder = swapTiles(order, firstIndex, secondIndex);
    if (nextOrder === order) return;

    setOrder(nextOrder);
    setMoves((currentMoves) => currentMoves + 1);
    if (isSolved(nextOrder)) setPhase("won");
  };

  const resetToPreview = () => {
    setOrder(createSolvedOrder());
    setMoves(0);
    setElapsedSeconds(0);
    setStartedAt(null);
    setPhase("preview");
  };

  return (
    <div className="min-h-dvh overflow-x-hidden bg-background text-foreground">
      <video ref={camera.videoRef} aria-hidden="true" className="hidden" muted playsInline />

      <header className="border-b border-border bg-background/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8 [@media(max-height:620px)_and_(orientation:landscape)]:py-2">
          <a className="group flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#game">
            <span aria-hidden="true" className="grid size-10 rotate-3 place-items-center rounded-xl bg-accent text-xl font-black text-accent-foreground transition group-hover:-rotate-3">F</span>
            <span>
              <span className="block text-sm font-black tracking-[0.18em]">FACE SHIFT</span>
              <span className="block text-xs text-muted-foreground">손끝으로 맞추는 나</span>
            </span>
          </a>
          <div className="flex max-w-28 items-center justify-end gap-2 text-right text-[0.68rem] font-bold leading-tight text-muted-foreground sm:max-w-none sm:text-xs">
            <span aria-hidden="true" className="size-2 rounded-full bg-success" />
            <span className="sm:hidden">로컬 처리</span>
            <span className="hidden sm:inline">카메라 영상은 저장되지 않아요</span>
          </div>
        </div>
      </header>

      <main id="game" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 [@media(max-height:620px)_and_(orientation:landscape)]:py-3">
        <section className="mb-6 max-w-3xl sm:mb-8 [@media(max-height:620px)_and_(orientation:landscape)]:hidden">
          <p className="mb-3 text-xs font-black uppercase tracking-[0.22em] text-accent">Live camera puzzle</p>
          <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-5xl">
            흩어진 얼굴을<br className="sm:hidden" /> 손끝으로 되돌려 보세요.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            엄지와 검지를 집어 조각을 들고, 원하는 칸에서 놓으세요. 마우스와 터치도 똑같이 작동합니다.
          </p>
        </section>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-6">
          <section aria-label="게임 화면" className="relative mx-auto min-w-0 w-full overflow-hidden rounded-[1.5rem] border border-border bg-surface p-2 shadow-2xl sm:p-3 [@media(max-height:620px)_and_(orientation:landscape)]:max-w-[calc(133.333dvh-7.333rem)]">
            <GameCanvas
              active={phase === "playing"}
              handFrame={handTracking.frame}
              onSwap={handleSwap}
              order={order}
              videoRef={camera.videoRef}
            />
            <GameOverlay
              cameraError={camera.errorMessage}
              cameraStatus={camera.status}
              elapsedTime={formattedTime}
              moves={moves}
              onCameraStart={handleCameraStart}
              onPlayAgain={startPuzzle}
              onStartPuzzle={startPuzzle}
              phase={phase}
            />
          </section>

          <aside className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <section className="rounded-2xl border border-border bg-surface p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-black tracking-wide">GAME STATUS</h2>
                <StatusBadge phase={phase} />
              </div>
              <dl className="grid grid-cols-2 gap-3">
                <Stat label="이동" value={`${moves}`} />
                <Stat label="시간" value={formattedTime} />
              </dl>
              <button
                className="mt-4 min-h-11 w-full rounded-xl border border-border bg-background px-4 text-sm font-bold transition hover:border-accent hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
                disabled={phase === "intro" || camera.status !== "ready"}
                onClick={phase === "playing" ? resetToPreview : startPuzzle}
                type="button"
              >
                {phase === "playing" ? "퍼즐 그만하기" : "새로 섞기"}
              </button>
            </section>

            <section className="rounded-2xl border border-border bg-surface p-5">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-black tracking-wide">HAND CONTROL</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">카메라 앞에서 엄지와 검지를 붙여 집으세요.</p>
                </div>
                <button
                  aria-label={`손 제스처 ${gestureEnabled ? "끄기" : "켜기"}`}
                  aria-pressed={gestureEnabled}
                  className="relative h-7 w-12 shrink-0 rounded-full border border-border bg-background transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-accent"
                  onClick={() => setGestureEnabled((enabled) => !enabled)}
                  type="button"
                >
                  <span aria-hidden="true" className={`absolute left-1 top-1 size-5 rounded-full bg-foreground transition-transform ${gestureEnabled ? "translate-x-5" : "translate-x-0"}`} />
                </button>
              </div>
              <TrackingStatus
                enabled={gestureEnabled}
                errorMessage={handTracking.errorMessage}
                handDetected={handTracking.frame !== null}
                pinching={handTracking.frame?.pinching ?? false}
                status={handTracking.status}
              />
            </section>

            <section className="rounded-2xl border border-border bg-surface p-5 sm:col-span-2 lg:col-span-1">
              <h2 className="mb-1 text-sm font-black tracking-wide">KEYBOARD MODE</h2>
              <p className="mb-4 text-xs leading-relaxed text-muted-foreground">조각을 고른 뒤 옮길 칸을 선택하세요.</p>
              <KeyboardControls active={phase === "playing"} onSwap={handleSwap} order={order} />
            </section>
          </aside>
        </div>
      </main>

      <footer className="mx-auto max-w-7xl px-4 pb-8 pt-2 text-center text-xs leading-relaxed text-muted-foreground sm:px-6 lg:px-8">
        카메라와 손 인식은 브라우저 안에서만 처리됩니다. 원본 영상과 사진은 업로드하거나 저장하지 않습니다.
      </footer>
    </div>
  );
}

interface GameOverlayProps {
  cameraError: string | null;
  cameraStatus: "idle" | "requesting" | "ready" | "error";
  elapsedTime: string;
  moves: number;
  onCameraStart: () => void;
  onPlayAgain: () => void;
  onStartPuzzle: () => void;
  phase: GamePhase;
}

function GameOverlay({
  cameraError,
  cameraStatus,
  elapsedTime,
  moves,
  onCameraStart,
  onPlayAgain,
  onStartPuzzle,
  phase,
}: GameOverlayProps) {
  if (phase === "playing") {
    return (
      <div className="pointer-events-none absolute left-5 top-5 flex gap-2 sm:left-7 sm:top-7">
        <span className="rounded-lg bg-background/90 px-3 py-2 text-xs font-black shadow-lg">{moves} MOVES</span>
        <span className="rounded-lg bg-background/90 px-3 py-2 text-xs font-black shadow-lg">{elapsedTime}</span>
      </div>
    );
  }

  const isRequesting = cameraStatus === "requesting";
  return (
    <div aria-live="polite" className="absolute inset-2 grid place-items-center rounded-[1.25rem] bg-overlay p-2 text-center sm:inset-3 sm:p-5 [@media(max-height:620px)_and_(orientation:landscape)]:p-2">
      <div className="max-h-full w-full max-w-md overflow-y-auto rounded-xl border border-border bg-background/95 p-3 shadow-2xl sm:rounded-2xl sm:p-7 [@media(max-height:620px)_and_(orientation:landscape)]:p-3">
        {phase === "won" ? (
          <>
            <span aria-hidden="true" className="mx-auto mb-2 grid size-10 place-items-center rounded-xl bg-success text-xl text-success-foreground sm:mb-4 sm:size-14 sm:rounded-2xl sm:text-2xl [@media(max-height:620px)_and_(orientation:landscape)]:mb-2 [@media(max-height:620px)_and_(orientation:landscape)]:size-10 [@media(max-height:620px)_and_(orientation:landscape)]:rounded-xl [@media(max-height:620px)_and_(orientation:landscape)]:text-xl">✓</span>
            <p className="text-[0.62rem] font-black tracking-[0.18em] text-success sm:text-xs sm:tracking-[0.2em]">PUZZLE COMPLETE</p>
            <h2 className="mt-1 text-xl font-black sm:mt-2 sm:text-3xl [@media(max-height:620px)_and_(orientation:landscape)]:mt-1 [@media(max-height:620px)_and_(orientation:landscape)]:text-xl">얼굴 복구 완료!</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:mt-3 sm:text-sm [@media(max-height:620px)_and_(orientation:landscape)]:mt-1 [@media(max-height:620px)_and_(orientation:landscape)]:text-xs">{moves}번 이동 · {elapsedTime} 만에 완성했어요.</p>
            <button className="mt-3 min-h-11 w-full rounded-xl bg-accent px-5 text-sm font-black text-accent-foreground transition hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:mt-6 sm:min-h-12 sm:text-base [@media(max-height:620px)_and_(orientation:landscape)]:mt-3 [@media(max-height:620px)_and_(orientation:landscape)]:min-h-11 [@media(max-height:620px)_and_(orientation:landscape)]:text-sm" onClick={onPlayAgain} type="button">한 번 더 섞기</button>
          </>
        ) : phase === "preview" ? (
          <>
            <span aria-hidden="true" className="mx-auto mb-2 grid size-10 place-items-center rounded-xl bg-accent text-xl font-black text-accent-foreground sm:mb-4 sm:size-14 sm:rounded-2xl sm:text-2xl [@media(max-height:620px)_and_(orientation:landscape)]:mb-2 [@media(max-height:620px)_and_(orientation:landscape)]:size-10 [@media(max-height:620px)_and_(orientation:landscape)]:rounded-xl [@media(max-height:620px)_and_(orientation:landscape)]:text-xl">9</span>
            <p className="text-[0.62rem] font-black tracking-[0.18em] text-accent sm:text-xs sm:tracking-[0.2em]">CAMERA READY</p>
            <h2 className="mt-1 text-lg font-black sm:mt-2 sm:text-3xl [@media(max-height:620px)_and_(orientation:landscape)]:mt-1 [@media(max-height:620px)_and_(orientation:landscape)]:text-xl">화면 중앙에 얼굴을 맞춰주세요.</h2>
            <p className="mt-3 hidden text-sm leading-relaxed text-muted-foreground sm:block [@media(max-height:620px)_and_(orientation:landscape)]:hidden">시작하면 화면이 9조각으로 섞입니다.</p>
            <button className="mt-3 min-h-11 w-full rounded-xl bg-accent px-5 text-sm font-black text-accent-foreground transition hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:mt-6 sm:min-h-12 sm:text-base [@media(max-height:620px)_and_(orientation:landscape)]:mt-3 [@media(max-height:620px)_and_(orientation:landscape)]:min-h-11 [@media(max-height:620px)_and_(orientation:landscape)]:text-sm" onClick={onStartPuzzle} type="button">퍼즐 시작</button>
          </>
        ) : (
          <>
            <span aria-hidden="true" className="mx-auto mb-2 grid size-10 place-items-center rounded-xl bg-accent text-xl text-accent-foreground sm:mb-4 sm:size-14 sm:rounded-2xl sm:text-2xl [@media(max-height:620px)_and_(orientation:landscape)]:mb-2 [@media(max-height:620px)_and_(orientation:landscape)]:size-10 [@media(max-height:620px)_and_(orientation:landscape)]:rounded-xl [@media(max-height:620px)_and_(orientation:landscape)]:text-xl">◉</span>
            <p className="text-[0.62rem] font-black tracking-[0.18em] text-accent sm:text-xs sm:tracking-[0.2em]">YOUR FACE. YOUR PUZZLE.</p>
            <h2 className="mt-1 text-xl font-black sm:mt-2 sm:text-3xl [@media(max-height:620px)_and_(orientation:landscape)]:mt-1 [@media(max-height:620px)_and_(orientation:landscape)]:text-xl">카메라를 켜고 시작하세요.</h2>
            <p className="mt-3 hidden text-sm leading-relaxed text-muted-foreground sm:block [@media(max-height:620px)_and_(orientation:landscape)]:hidden">영상은 기기 밖으로 전송되지 않으며 언제든 권한을 끌 수 있습니다.</p>
            {cameraError && <p className="mt-4 rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm font-semibold text-danger [@media(max-height:620px)_and_(orientation:landscape)]:mt-2 [@media(max-height:620px)_and_(orientation:landscape)]:p-2 [@media(max-height:620px)_and_(orientation:landscape)]:text-xs" role="alert">{cameraError}</p>}
            <button
              className="mt-3 min-h-11 w-full rounded-xl bg-accent px-5 text-sm font-black text-accent-foreground transition hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 sm:mt-6 sm:min-h-12 sm:text-base [@media(max-height:620px)_and_(orientation:landscape)]:mt-3 [@media(max-height:620px)_and_(orientation:landscape)]:min-h-11 [@media(max-height:620px)_and_(orientation:landscape)]:text-sm"
              disabled={isRequesting}
              onClick={onCameraStart}
              type="button"
            >
              {isRequesting ? "카메라 연결 중…" : cameraStatus === "error" ? "다시 시도" : "카메라 켜기"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ phase }: { phase: GamePhase }) {
  const labels: Record<GamePhase, string> = {
    intro: "준비 전",
    preview: "카메라 준비",
    playing: "플레이 중",
    won: "완성",
  };

  return <span className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-bold text-muted-foreground">{labels[phase]}</span>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-background p-3">
      <dt className="text-xs font-bold text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-xl font-black tabular-nums">{value}</dd>
    </div>
  );
}

interface TrackingStatusProps {
  enabled: boolean;
  errorMessage: string | null;
  handDetected: boolean;
  pinching: boolean;
  status: "idle" | "loading" | "ready" | "error";
}

function TrackingStatus(props: TrackingStatusProps) {
  const text = getTrackingStatusText(props);
  const dotClass = getTrackingDotClass(props);

  return (
    <div className="flex items-start gap-2 rounded-xl bg-background p-3 text-xs font-semibold leading-relaxed text-muted-foreground" role="status">
      <span aria-hidden="true" className={`mt-1 size-2 shrink-0 rounded-full ${dotClass}`} />
      {text}
    </div>
  );
}

function getTrackingStatusText({
  enabled,
  errorMessage,
  handDetected,
  pinching,
  status,
}: TrackingStatusProps): string | null {
  if (!enabled) return "손 제스처 꺼짐";
  if (status === "loading") return "손 인식 모델 준비 중…";
  if (status === "error") return errorMessage;
  if (status !== "ready") return "카메라를 켜면 자동으로 준비됩니다.";
  if (pinching) return "집기 중 · 손을 움직여 조각을 옮기세요.";
  if (handDetected) return "손을 찾았어요 · 엄지와 검지를 붙여 집으세요.";
  return "손을 화면 안에 보여주세요.";
}

function getTrackingDotClass({
  enabled,
  handDetected,
  pinching,
  status,
}: TrackingStatusProps): string {
  if (!enabled || status === "idle" || status === "loading") return "bg-muted-foreground";
  if (status === "error") return "bg-danger";
  if (pinching) return "bg-accent";
  return handDetected ? "bg-success" : "bg-muted-foreground";
}

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}
