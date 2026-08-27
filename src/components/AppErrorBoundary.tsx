import { Component, type ErrorInfo, type ReactNode } from "react";

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  public state: AppErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Face Shift render failed", error, errorInfo);
  }

  public render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="grid min-h-dvh place-items-center bg-background p-4 text-foreground">
        <section className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 text-center shadow-2xl">
          <span aria-hidden="true" className="mx-auto grid size-12 place-items-center rounded-xl bg-danger text-xl font-black text-danger-foreground">!</span>
          <h1 className="mt-4 text-2xl font-black">게임 화면을 복구해야 합니다.</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            일시적인 화면 오류가 발생했습니다. 새로고침하면 카메라 권한부터 안전하게 다시 시작합니다.
          </p>
          <button
            className="mt-6 min-h-12 w-full rounded-xl bg-accent px-5 font-black text-accent-foreground transition hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            onClick={() => window.location.reload()}
            type="button"
          >
            게임 다시 불러오기
          </button>
        </section>
      </main>
    );
  }
}
