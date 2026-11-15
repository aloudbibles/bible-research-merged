import { createWindowsHostBibleLibraryManagementClient } from "../platform/browser/WindowsHostBibleLibraryManagementClient.js";

const origin = document.querySelector<HTMLInputElement>("#host-origin");
const token = document.querySelector<HTMLInputElement>("#session-token");
const output = document.querySelector<HTMLElement>("#output");
if (!origin || !token || !output) throw new Error("Development host probe controls are missing.");

for (const operation of ["health", "inspect", "verify"] as const) {
  const button = document.querySelector<HTMLButtonElement>(`#${operation}`);
  if (!button) throw new Error(`Development host probe ${operation} control is missing.`);
  button.addEventListener("click", async () => {
    try {
      const client = createWindowsHostBibleLibraryManagementClient(origin.value, token.value);
      output.textContent = `${operation}: pending`;
      const result = await client[operation]();
      output.textContent = JSON.stringify({ operation, result }, null, 2);
    } catch (error) {
      output.textContent = error instanceof Error ? error.message : "Invalid development host configuration.";
    }
  });
}
