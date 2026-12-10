export function isSharedThemeChainPresentationPreviewEnabled(
  isDevelopment: boolean,
  search: string,
): boolean {
  return isDevelopment && search === "?themeChainPresentation=shared-reviewed";
}
