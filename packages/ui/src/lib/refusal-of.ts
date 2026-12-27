/** Where servers write a sentence for people: RFC 9457 first, then what is usual. */
const PLACES = ["detail", "message", "error", "title"];

async function wordsOf(response: Response): Promise<string> {
  const type = response.headers.get("content-type") ?? "";
  try {
    if (/[/+]json\b/.test(type)) {
      const said = (await response.json()) as Record<string, unknown> | null;
      const words = PLACES.map((place) => said?.[place]);
      return words.find((one): one is string => typeof one === "string") ?? "";
    }
    // The first line: a stack, and the headers of the request with it, come after that.
    if (type.startsWith("text/plain"))
      return (await response.text()).trim().split(/[\r\n]/, 1)[0] ?? "";
  } catch {
    // Cut off, or not the JSON that it says it is.
  }
  return "";
}

/**
 * What a server said when it refused, as an error with its `status`. Only words that were meant for
 * people: a page, an XML or the rest of a JSON may hold keys and signatures.
 */
export async function refusalOf(response: Response): Promise<Error & { status: number }> {
  const words = (await wordsOf(response)).trim().slice(0, 500);
  const error = new Error(words || `${response.status} ${response.statusText}`.trim());
  return Object.assign(error, { status: response.status });
}
