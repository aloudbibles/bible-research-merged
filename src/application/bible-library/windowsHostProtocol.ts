export const WINDOWS_HOST_PROTOCOL = "BRMBibleLibraryHost";
export const WINDOWS_HOST_VERSION = 1;
export const WINDOWS_HOST_TOKEN_HEADER = "X-BRM-Session-Token";
export const WINDOWS_HOST_REQUEST_ID_HEADER = "X-BRM-Request-Id";

export type WindowsHostOperation = "inspectLibrary" | "verifyLibrary";
export type WindowsHostErrorCode =
  | "INVALID_ORIGIN" | "UNAUTHORIZED" | "METHOD_NOT_ALLOWED"
  | "UNSUPPORTED_MEDIA_TYPE" | "INVALID_ENVELOPE" | "REQUEST_TOO_LARGE"
  | "UNKNOWN_ENDPOINT" | "HOST_READ_FAILED" | "UNSUPPORTED_VERSION"
  | "OPERATION_NOT_IMPLEMENTED";

export interface WindowsHostRequest {
  readonly protocol: typeof WINDOWS_HOST_PROTOCOL;
  readonly version: typeof WINDOWS_HOST_VERSION;
  readonly requestId: string;
  readonly operation: WindowsHostOperation;
}

export interface WindowsHostState {
  readonly status: "healthy" | "locked" | "reconciliation-required" | "error";
  readonly works: readonly {
    readonly code: string;
    readonly name: string;
    readonly locale: string;
    readonly bookCount: number;
    readonly chapterCount: number;
    readonly verseCount: number;
  }[];
  readonly reason?: "DATABASE_INTEGRITY_FAILURE" | "INSTALLED_SOURCE_MISSING"
    | "INSTALLED_SOURCE_IDENTITY_MISMATCH" | "LIBRARY_MUTATION_LOCKED";
}

export type WindowsHostResponse =
  | { readonly protocol: typeof WINDOWS_HOST_PROTOCOL; readonly version: typeof WINDOWS_HOST_VERSION;
      readonly requestId: string | null; readonly kind: "success" | "domain-result";
      readonly state: WindowsHostState }
  | { readonly protocol: typeof WINDOWS_HOST_PROTOCOL; readonly version: typeof WINDOWS_HOST_VERSION;
      readonly requestId: string | null; readonly kind: "protocol-error" | "host-failure";
      readonly error: { readonly code: WindowsHostErrorCode } };
