import type { ThemeChainPresentationModel } from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";

export type ThemeChainPresentationViewState =
  | { readonly kind: "ready"; readonly model: ThemeChainPresentationModel }
  | { readonly kind: "loading"; readonly message?: string }
  | { readonly kind: "empty"; readonly message: string }
  | { readonly kind: "unavailable"; readonly message: string }
  | { readonly kind: "error"; readonly message: string };

function redactLocalPaths(message: string): string {
  return message
    .replace(/(?:[A-Za-z]:\\|\\\\)[^\s"'<>|?*]+/g, "[local path]")
    .replace(/(^|[\s("'=])\/(?:[^/\s"'<>|?*]+\/)*[^/\s"'<>|?*]*/g, "$1[local path]");
}

export function ThemeChainPresentationState({
  state,
}: {
  readonly state: Exclude<ThemeChainPresentationViewState, { readonly kind: "ready" }>;
}) {
  const message = state.kind === "loading"
    ? state.message ?? "Loading Theme Chain presentation…"
    : state.message;
  const visibleMessage = state.kind === "error" ? redactLocalPaths(message) : message;
  return (
    <p
      className="theme-chain-presentation-state"
      role={state.kind === "error" ? "alert" : "status"}
      data-state={state.kind}
    >
      {visibleMessage}
    </p>
  );
}

