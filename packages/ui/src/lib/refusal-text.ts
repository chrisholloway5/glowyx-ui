/**
 * Runs what the app was given to do. A refusal without a reason stays without one: `useAsyncAction`
 * would put an English sentence of its own there.
 */
export async function runOrRefuse(run: () => unknown): Promise<void> {
  try {
    await run();
  } catch (reason) {
    throw reason ?? "";
  }
}

/** What to say of a refusal: the message of an error, or a text, and else the piece's own words. */
export const refusalText = (reason: unknown, otherwise: string): string =>
  (reason instanceof Error ? reason.message : typeof reason === "string" ? reason : "") ||
  otherwise;
