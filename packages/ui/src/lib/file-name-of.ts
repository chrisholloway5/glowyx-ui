/** What a downloaded file is called. Kept free of "use client" so a server can ask too. */

/** A name without folders and without signs that hide what it is. */
export function plain(name: string): string | null {
  const last = name.split(/[/\\]/).pop() ?? "";
  const clean = last
    // biome-ignore lint/suspicious/noControlCharactersInRegex: these are what is taken out
    .replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "") // eslint-disable-line -- as said above
    .trim();
  return clean === "" || clean === "." || clean === ".." ? null : clean;
}

/** A header is read as Latin-1, though many servers write UTF-8 into it. */
function written(text: string): string {
  try {
    const bytes = Uint8Array.from(text, (sign) => sign.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return text;
  }
}

/** The name in `Content-Disposition`, `filename*` before `filename`, or `null`. */
export function fileNameOf(response: Response): string | null {
  const header = response.headers.get("content-disposition") ?? "";
  const extended = /;\s*filename\*\s*=\s*([\w-]+)'[^']*'([^;\s]+)/i.exec(header);
  if (extended) {
    const [, charset = "", encoded = ""] = extended;
    try {
      const name = plain(
        charset.toLowerCase() === "iso-8859-1"
          ? encoded.replace(/%([\da-f]{2})/gi, (_, hex) => String.fromCharCode(Number(`0x${hex}`)))
          : decodeURIComponent(encoded),
      );
      if (name) return name;
    } catch {
      // Not what it says it is: the plain one is left.
    }
  }
  const given = /;\s*filename\s*=\s*(?:"((?:\\.|[^"\\])*)"|([^;]*))/i.exec(header);
  return plain(written(given?.[1]?.replace(/\\(.)/g, "$1") ?? given?.[2] ?? ""));
}

export function fromAddress(address: string): string | null {
  try {
    const { pathname } = new URL(address, location.href);
    return plain(decodeURIComponent(pathname));
  } catch {
    return null;
  }
}
