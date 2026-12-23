import type { ThemeChainPresentationModel } from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";

export type ThemeChainPresentationViewState =
  | { readonly kind: "ready"; readonly model: ThemeChainPresentationModel }
  | { readonly kind: "loading"; readonly message?: string }
  | { readonly kind: "empty"; readonly message: string }
  | { readonly kind: "unavailable"; readonly message: string }
  | { readonly kind: "error"; readonly message: string };

export function ThemeChainPresentationState({
  state,
  onRetry,
}: {
  readonly state: Exclude<ThemeChainPresentationViewState, { readonly kind: "ready" }>;
  readonly onRetry?: () => void;
}) {
  const message = state.kind === "loading"
    ? state.message ?? "Loading Theme Chain presentation…"
    : state.message;
  return (
    <>
      <p
        className="theme-chain-presentation-state"
        role={state.kind === "error" ? "alert" : "status"}
        data-state={state.kind}
      >
        {message}
      </p>
      {state.kind === "error" && onRetry && (
        <button type="button" onClick={onRetry}>Retry</button>
      )}
    </>
  );
}

