/** What a page hands to Bulk Change for all that match a search. The spec answers in place of the server. */
async function post<Answer>(path: string, body: object, signal?: AbortSignal): Promise<Answer> {
  const init = { method: "POST", body: JSON.stringify(body), ...(signal && { signal }) };
  const answer = await fetch(`/api/${path}`, init);
  if (!answer.ok) throw new Error(await answer.text());
  return answer.json();
}

export const props = {
  title: "Change all 9,140 articles that match",
  matching: {
    count: 9_140,
    onCount: (changes: unknown, { signal }: { signal: AbortSignal }) =>
      post("count", { changes }, signal),
    async onChange(changes: unknown, { count, signal }: { count: number; signal: AbortSignal }) {
      signal.addEventListener("abort", () => void post("stop", {}));
      const answer = await post<{ done: number; failed: [] }>("change", { changes, count });
      return { ...answer, undo: () => post("undo", {}) };
    },
  },
};
