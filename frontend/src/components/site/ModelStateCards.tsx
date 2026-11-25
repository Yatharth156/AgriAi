import { PlugZap, Sprout, TriangleAlert } from "lucide-react";

export function EmptyResultState({ message }: { message: string }) {
  return (
    <div className="surface-card flex flex-col items-center justify-center gap-3 p-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <Sprout className="size-6" aria-hidden />
      </span>
      <h2 className="text-lg font-semibold">No results yet</h2>
      <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

export function ModelConnectionState({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="surface-card flex flex-col items-center justify-center gap-3 border-wheat/50 bg-wheat/10 p-10 text-center"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-wheat/25 text-soil">
        <PlugZap className="size-6" aria-hidden />
      </span>
      <h2 className="text-lg font-semibold">Model connection required</h2>
      <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      <p className="max-w-md text-xs text-muted-foreground">
        Results will appear here once the prediction service is connected. Nothing is estimated or
        guessed in the meantime.
      </p>
    </div>
  );
}

export function FriendlyError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="surface-card flex flex-col items-center gap-3 border-destructive/30 bg-destructive/5 p-10 text-center"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <TriangleAlert className="size-6" aria-hidden />
      </span>
      <h2 className="text-lg font-semibold">Something didn't work</h2>
      <p className="max-w-md text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
