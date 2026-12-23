export function isSharedThemeChainPresentationPreviewEnabled(
  isDevelopment: boolean,
  search: string,
): boolean {
  if (!isDevelopment) return false;

  const values = new URLSearchParams(search).getAll("themeChainPresentation");
  return values.length === 1 && values[0] === "shared-reviewed";
}
