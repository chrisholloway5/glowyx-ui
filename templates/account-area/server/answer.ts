import type { Caller, CookieName } from "./caller";

/** A request with more than this is none of ours. A picture that somebody has chosen was made small before. */
const MOST = 250_000;

const answer = (status: number, body: unknown, cookies: readonly string[] = []) => {
  // Nothing of this may be kept on the way, or found with the Back button by the next person.
  const headers = new Headers({ "cache-control": "no-store", "content-type": "application/json" });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(JSON.stringify(body), { status, headers });
};

/** What was sent, or `null` if it is too much. Its length isn't always said, so it counts while it reads. */
async function textOf({ body }: Request): Promise<string | null> {
  const reader = body?.getReader();
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const part = await reader?.read();
    if (!part || part.done) return text + decoder.decode();
    text += decoder.decode(part.value, { stream: true });
    if (text.length > MOST) {
      await reader?.cancel();
      return null;
    }
  }
}

/**
 * Hands one request to one of `acts`, which `?act=` names. It lets in what comes from our own pages alone: another
 * site can neither send this type of request nor read the answer, and the cookies stay away from its requests besides.
 */
export async function serve(request: Request, acts: object): Promise<Response> {
  const act = new URL(request.url).searchParams.get("act") ?? "";
  if (!Object.hasOwn(acts, act)) return answer(404, { ok: false });

  const { headers } = request;
  const origin = headers.get("origin");
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  const isOurs = origin !== null && URL.canParse(origin) && new URL(origin).host === host;
  if (!isOurs || !headers.get("content-type")?.startsWith("application/json")) {
    return answer(403, { ok: false });
  }

  if (Number(headers.get("content-length")) > MOST) return answer(413, { ok: false });
  const text = await textOf(request);
  if (text === null) return answer(413, { ok: false, message: "That is too much at once." });
  let input: unknown;
  try {
    input = JSON.parse(text);
  } catch {
    return answer(400, { ok: false });
  }
  if (input !== null && (typeof input !== "object" || Array.isArray(input))) {
    return answer(400, { ok: false });
  }

  const isSafe = new URL(origin).protocol === "https:";
  const path = process.env.NEXT_PUBLIC_BASE_PATH || "/";
  const brought = new Map(
    (headers.get("cookie") ?? "").split(/;\s*/).map((pair) => {
      const at = pair.indexOf("=");
      return [pair.slice(0, at), pair.slice(at + 1)] as const;
    }),
  );
  // By "__Host-" a browser takes a cookie from this very host alone, and not from "blog." of the same name. It wants
  // the path "/" for that. Below another path "__Secure-" says at least that it came by https.
  const safe = path === "/" ? "__Host-" : "__Secure-";
  const nameOf = (name: CookieName) => `${isSafe ? safe : ""}${name}`;
  const set = new Map<CookieName, string>();
  const caller: Caller = {
    cookie: (name) => brought.get(nameOf(name)) || undefined,
    setCookie: (name, value, days) => {
      brought.set(nameOf(name), value ?? "");
      const age = value === null ? 0 : days === undefined ? undefined : days * 86_400;
      set.set(
        name,
        [
          `${nameOf(name)}=${value ?? ""}`,
          `Path=${path}`,
          "HttpOnly",
          "SameSite=Lax",
          isSafe && "Secure",
          age !== undefined && `Max-Age=${age}`,
        ]
          .filter(Boolean)
          .join("; "),
      );
    },
    browser: (headers.get("user-agent") ?? "").slice(0, 300),
    // The last one was written by the machine in front of this one. Those before it can be made up.
    address: headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "127.0.0.1",
    as: headers.get("x-as"),
  };

  try {
    const run = (acts as Record<string, (input: unknown, caller: Caller) => Promise<unknown>>)[act];
    return answer(200, await run?.(input, caller), [...set.values()]);
  } catch (error) {
    // For you, without what was sent: a password may be in it.
    console.error(`${act} failed:`, error instanceof Error ? error.message : "no reason given");
    return answer(500, { ok: false });
  }
}
