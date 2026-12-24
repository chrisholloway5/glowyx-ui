/** What a file is, in one word. */
export type FileKind =
  | "image"
  | "video"
  | "audio"
  | "pdf"
  | "text"
  | "sheet"
  | "slides"
  | "document"
  | "archive"
  | "code"
  | "data"
  | "font"
  | "model"
  | "folder"
  | "other";

/** The endings of each kind, with a space on both sides of each, so that " c " isn't found in " cs ". */
const endings: readonly (readonly [FileKind, string])[] = [
  [
    "image",
    " jpg jpeg jfif png gif webp avif svg heic heif jxl bmp ico tif tiff psd ai eps dng cr2 nef arw ",
  ],
  ["video", " mp4 m4v mov webm mkv avi wmv flv mpg mpeg ogv 3gp m2ts m3u8 "],
  ["audio", " mp3 wav m4a aac flac ogg oga opus aif aiff wma mid midi amr "],
  ["pdf", " pdf "],
  [
    "text",
    " txt text md markdown log rst adoc tex srt vtt ini cfg conf env gitignore gitattributes editorconfig npmrc ",
  ],
  ["sheet", " xls xlsx xlsm xlsb csv tsv ods numbers "],
  ["slides", " ppt pptx pptm pps ppsx odp key "],
  ["document", " doc docx docm dot dotx odt rtf pages epub "],
  ["archive", " zip rar 7z tar gz tgz bz2 xz zst jar dmg iso deb rpm apk "],
  [
    "code",
    " js mjs cjs jsx ts mts cts tsx html htm css scss sass less vue svelte astro mdx py ipynb rb php java kt swift go rs c h cc cpp hpp cs dart lua r pl sh bash zsh ps1 bat graphql wasm ",
  ],
  [
    "data",
    " json jsonl ndjson json5 geojson xml yaml yml toml plist sql sqlite db parquet avro ics vcf ",
  ],
  ["font", " ttf otf woff woff2 eot ttc "],
  ["model", " glb gltf obj stl fbx usd usdz ply 3mf dae blend step stp "],
];

/** Files that are known by their whole name. */
const names: readonly (readonly [FileKind, RegExp])[] = [
  ["text", /^(readme|licen[cs]e|copying|notice|authors|contributors|changelog|todo|\.env\..+)$/],
  ["code", /^(makefile|dockerfile|jenkinsfile|gemfile|rakefile)$/],
];

/** MIME types. The first that fits counts: a spreadsheet's type has the word "document" in it too. */
const types: readonly (readonly [FileKind, RegExp])[] = [
  ["folder", /^inode\/directory$/],
  ["image", /(?:^image\/|\/postscript$)/],
  ["video", /(?:^video\/|mpegurl$)/],
  ["audio", /^audio\//],
  ["font", /(?:^font\/|\/(x-)?font-|fontobject$)/],
  ["model", /^model\//],
  ["pdf", /\/(x-)?pdf$/],
  ["sheet", /ms-excel|spreadsheet|\/((x-)?csv|tab-separated-values)$|iwork-numbers|apple\.numbers/],
  ["slides", /powerpoint|presentation|iwork-keynote|apple\.keynote/],
  [
    "document",
    /msword|ms-word|wordprocessing|opendocument\.text|google-apps\.document|\/rtf$|\/epub|iwork-pages|apple\.pages/,
  ],
  ["code", /\/(html|css|xhtml\+xml|wasm|x-sh|x-httpd-php|x-ipynb\+json)$|(java|type|ecma)script/],
  [
    "data",
    /[/+-](json|xml|yaml|toml|sql|sqlite3|ndjson|jsonlines)$|\/(calendar|(x-)?vcard|x-vcalendar)$|parquet/,
  ],
  // After the data, for text/x-yaml and text/x-sql: the rest of text/x-… are languages to program in.
  ["code", /^text\/x-(?!log|markdown|rst|tex)/],
  [
    "archive",
    /\/(x-)?(zip|gzip|tar|bzip2?|xz|zstd|7z|rar|zip-compressed)\b|\.rar$|(java|package)-archive|diskimage|iso9660/,
  ],
  ["text", /^text\//],
];

/** Types that say how a file is written and not what it is: a Word file is a zip too. */
const vague = /^(text\/plain|(application|text)\/xml|application\/(x-)?zip(-compressed)?)$/;

function kindOfName(name: string): FileKind | undefined {
  // An ending stands before the end or before a query. "Song #1.mp3" has something that looks like
  // the start of a query and isn't, so every candidate is tried.
  for (const [, ending] of name.trim().matchAll(/\.([^./\\?#\s]+)(?=[?#]|$)/g)) {
    const known = endings.find(([, list]) => list.includes(` ${ending} `));
    if (known) return known[0];
  }
  const [path = ""] = name.split(/[?#]/, 1);
  const whole = path.slice(Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")) + 1);
  return names.find(([, known]) => known.test(whole))?.[0];
}

/**
 * What kind of file something is, from its name and its MIME type, such as a File's `name` and
 * `type`. The type counts more than the name's ending, unless it is empty, unknown or says only how
 * the file is written, as `application/octet-stream`, `text/plain` and `application/zip` do. The name
 * may be a path or an address with a query. A folder is known by its type alone, `inode/directory`.
 */
export function fileKind(name = "", type = ""): FileKind {
  const [plain = ""] = type.toLowerCase().split(";", 1);
  const mime = plain.trim();
  const byType = types.find(([, known]) => known.test(mime))?.[0];
  if (byType && !vague.test(mime)) return byType;
  return kindOfName(name.toLowerCase()) ?? byType ?? "other";
}
