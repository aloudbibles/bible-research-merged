export type ThemeChainPresentationErrorCode =
  | "THEME_CHAIN_PRESENTATION_MAPPING_FAILED"
  | "THEME_CHAIN_SOURCE_UNSUPPORTED"
  | "THEME_CHAIN_IDENTITY_CONFLICT"
  | "THEME_CHAIN_REVISION_CONFLICT"
  | "THEME_CHAIN_SCRIPTURE_RANGE_INVALID"
  | "THEME_CHAIN_BRANCH_KIND_UNSUPPORTED";

export class ThemeChainPresentationError extends Error {
  readonly code: ThemeChainPresentationErrorCode;
  readonly path: string;

  constructor(
    code: ThemeChainPresentationErrorCode,
    message: string,
    path = "$",
  ) {
    super(message);
    this.name = "ThemeChainPresentationError";
    this.code = code;
    this.path = path;
  }
}
