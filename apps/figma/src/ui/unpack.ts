/** Unpacks a part of the kit: JSON, deflated, as base64. scripts/figma/plugin.ts packs it. */
export async function unpack(packed: string): Promise<unknown> {
  const letters = atob(packed);
  const bytes = Uint8Array.from(letters, (letter) => letter.charCodeAt(0));
  const plain = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(plain).json();
}
