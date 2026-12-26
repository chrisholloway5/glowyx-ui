export type CodeTokenKind =
  | "plain"
  | "comment"
  | "keyword"
  | "string"
  | "number"
  | "function"
  | "type"
  | "property"
  | "tag"
  | "punctuation"
  | "inserted"
  | "deleted";

export interface CodeToken {
  text: string;
  kind: CodeTokenKind;
}

/** Each language with its usual short names. `"tsx"` reads JavaScript, TypeScript and JSX alike. */
const aliases = {
  tsx: "js",
  ts: "js",
  typescript: "js",
  jsx: "js",
  js: "js",
  javascript: "js",
  json: "json",
  jsonc: "json",
  css: "css",
  html: "html",
  xml: "html",
  svg: "html",
  bash: "bash",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  python: "python",
  py: "python",
  sql: "sql",
  yaml: "yaml",
  yml: "yaml",
  markdown: "markdown",
  md: "markdown",
  diff: "diff",
  patch: "diff",
} as const;

export type CodeLanguage = keyof typeof aliases;

/** Longer text comes back plain: nobody reads that much, and it would hold the page up. */
const longest = 200_000;

/** Where the reader is: what it has just read, and what the language does next with it. */
interface Reader {
  code: string;
  at: number;
  /** The last piece that is neither space nor comment. */
  last: string;
  /** The states around this place, the present one last. */
  states: string[];
  emit(text: string, kind: CodeTokenKind): void;
  /** Reads a piece at this place, if it is there. The pattern has to be sticky. */
  take(pattern: RegExp, kind: CodeTokenKind): string;
  /** What comes next, without reading it. */
  peek(pattern: RegExp): string;
  /** The word that ends the text a shell command is given in the lines below it. */
  heredoc?: string | undefined;
}

/**
 * A pattern, what it is, and the state it leads to: a name goes in, `"<"` goes out, and `"=name"` is
 * instead of this one. A function answers with the kind, or with nothing when it has emitted the text
 * itself. A pattern may match nothing only if it leads to another state.
 *
 * The patterns of a state are joined to one, with the flags `m`, `u` and `y`. None may have a group that
 * captures. And none may read the rest of a line, fail, and leave it to the next place to read it
 * again: a long line would take forever. So a string without an end runs to the end of its line, and
 * isn't a failed string.
 */
type Rule = [
  RegExp,
  CodeTokenKind | ((text: string, reader: Reader) => CodeTokenKind | undefined),
  string?,
];

const nothing = () => undefined;

const setOf = (words: string) => new Set(words.split(" "));

const space: Rule = [/\s+/u, "plain"];
const mark: Rule = [/[^\s\p{L}\p{N}_$]/u, "punctuation"];
const rest: Rule = [/[\s\S]/u, "plain"];
const slashComment: Rule = [/\/\*[\s\S]*?(?:\*\/|(?![\s\S]))/u, "comment"];
const hashComment: Rule = [/(?<!\S)#.*/u, "comment"];
const quoted: Rule = [
  /"[^"\\\n]*(?:\\[\s\S][^"\\\n]*)*"?|'[^'\\\n]*(?:\\[\s\S][^'\\\n]*)*'?/u,
  "string",
];
const number: Rule = [
  /0[xX][\da-fA-F_]+n?|0[bBoO][\d_]+n?|(?:\d[\d_]*(?:\.\d[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d+)?n?/u,
  "number",
];
const word = /[\p{L}_$][\p{L}\p{N}_$]*/u;
const constants = setOf("true false null undefined NaN Infinity None True False");

const jsKeywords = setOf(
  "await break case catch class const continue debugger default delete do else enum export extends finally for function if implements import in instanceof interface let new return static super switch this throw try typeof var void while with yield private protected public readonly",
);
/** Words that are names as well: keywords only right before another word. */
const jsMaybe = setOf(
  "abstract accessor as asserts async declare from get global infer is keyof module namespace of override satisfies set type unique",
);
const jsTypes = setOf("any bigint boolean never number object string symbol unknown");

/** Whether a value has just ended. After one, `/` divides and `<` compares. */
const afterValue = ({ last }: Reader) =>
  /[\p{L}\p{N}_$)\]}"'`]$/u.test(last) &&
  (!jsKeywords.has(last) || last === "this" || last === "super");

const isTypeName = (text: string) => /^\p{Lu}(?:$|.*\p{Ll})/u.test(text);

function jsWord(text: string, { last, states, peek }: Reader): CodeTokenKind {
  const after = peek(/\s*(?:\(|\??:)/uy).trimStart();
  // useState<string>(…), but not Promise<string>
  const called = after === "(" || (!isTypeName(text) && peek(/<[\p{L}{[]/uy) !== "");
  if (/(?:^|[^.])\.$/.test(last)) return called ? "function" : "property";
  // Between parentheses it is the name of a parameter.
  if (after.endsWith(":") && (text === "default" ? /,$/ : /^$|[{},;]$/).test(last)) {
    return states[states.length - 1] === "js" ? "property" : "plain";
  }
  if (constants.has(text)) return "number";
  if (jsKeywords.has(text)) return "keyword";
  if (jsMaybe.has(text) && peek(/\s+[\p{L}_$"'{*]/uy)) return "keyword";
  if (text === "async" && (called || peek(/ </uy))) return "keyword";
  if (called) return last === "new" ? "type" : "function";
  return jsTypes.has(text) || isTypeName(text) ? "type" : "plain";
}

/** `<name`, up to its attributes. */
function openElement(_: string, reader: Reader): undefined {
  reader.emit("<", "punctuation");
  reader.take(htmlName, "tag");
  reader.states.push("element");
}

const htmlName = /[\p{L}_][\p{L}\p{N}_$:.-]*/uy;

/** `</name>`, whole. */
function closingTag(text: string, { emit }: Reader): undefined {
  emit("</", "punctuation");
  emit(text.slice(2).replace(/>$/, ""), "tag");
  if (text.endsWith(">")) emit(">", "punctuation");
}

const pythonWords = setOf(
  "and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case",
);
const pythonTypes = setOf("bool bytes dict float frozenset int list object set str tuple type");
const pythonWord: Rule = [
  word,
  (text, { last, peek }) => {
    const called = peek(/\s*\(?/uy).endsWith("(");
    if (last === ".") return called ? "function" : "property";
    if (constants.has(text)) return "number";
    if (/^(?:match|case)$/.test(text) && !peek(/[ \t]+[^\s=.,:)]/uy)) return "plain";
    if (pythonWords.has(text)) return "keyword";
    if (last === "class" || pythonTypes.has(text)) return "type";
    if (called) return "function";
    return isTypeName(text) ? "type" : "plain";
  },
];

const bashWords = setOf(
  "if then else elif fi for while until do done case esac in function select return exit break continue local export readonly declare unset shift source set trap",
);
const startsCommand = ({ last }: Reader) =>
  /^$|[|&;({`!]$|^(?:then|do|else|if|while|until|elif|sudo|exec|time|xargs)$/.test(last);
const bashVariable: Rule = [/\$(?:[\p{L}_][\p{L}\p{N}_]*|\{[^}\n]*\}?|[\d#?@*!$-])/u, "property"];

const sqlWords = setOf(
  "add all alter analyze and any as asc begin between by cascade case check column commit conflict constraint create cross current database default delete desc distinct do drop else end except exists explain foreign from full function grant group having if ilike in index inner insert intersect into is join key left like limit materialized natural not nothing null offset on or order outer over partition primary procedure references replace returning revoke right rollback row rows schema select set table then to transaction trigger truncate union unique update using values view when where window with",
);
const sqlTypes = setOf(
  "bigint bigserial blob boolean bool bytea char date datetime decimal double float int integer interval json jsonb money numeric precision real serial smallint text time timestamp timestamptz tinyint uuid varchar",
);

function yamlValue(text: string): CodeTokenKind {
  const value = text.trim();
  if (/^(?:true|false|null|yes|no|on|off|~)$/i.test(value)) return "number";
  return /^[-+]?(?:\d[\d_]*(?:\.\d+)?(?:e[-+]?\d+)?|0x[\da-f]+|\.inf|\.nan)$/i.test(value)
    ? "number"
    : "string";
}

/** `key:` as YAML has it. A colon inside a key has no space after it, and a dash with one is a list's. */
const yamlKey =
  /(?:[^\s:#,[\]{}&*!|>'"%@`-]|-(?!\s))(?:[^\n:#,[\]{}]|:(?!\s)|(?<=\S)#)*(?=:(?:\s|(?![\s\S])))/u;

/** Three dashes at the start of a file, or three backticks or more, and all up to as many again. */
function fence(open: string, reader: Reader): undefined {
  const { emit, peek, take } = reader;
  const [, marks = "", char = "", name = ""] = /((.)\2+)[ \t]*([\w-]*)/.exec(open.trim()) ?? [];
  const inside = char === "-" ? "yaml" : stateOf(name);
  const close = `\\n[ \\t]*${char}{${marks.length},}[ \\t]*$`;
  const body = peek(new RegExp(`[\\s\\S]*?(?=${close}|(?![\\s\\S]))`, "muy"));
  emit(open, "punctuation");
  reader.at += body.length;
  // Not Markdown in Markdown: a thousand of them could stand in each other.
  if (inside && inside !== "markdown") read(body, inside, emit);
  else emit(body, "string");
  take(new RegExp(close, "muy"), "punctuation");
}

/** `<script>` and `<style>` hold another language up to their end. */
function openingTag(_: string, reader: Reader): undefined {
  reader.emit("<", "punctuation");
  const name = reader.take(htmlName, "tag").toLowerCase();
  reader.states.push(name === "script" || name === "style" ? `${name} tag` : "html tag");
}

/** Up to what ends a statement. A brace in a string or a comment doesn't. */
const cssStatement = new RegExp(
  `(?:[^;{}"'/]+|${quoted[0].source}|${slashComment[0].source}|/)*\\{?`,
  "uy",
);
const cssUrl: Rule = [/url\((?!\s*["'])[^)\n]*\)?/u, "string"];

const cssWord = (after: string): CodeTokenKind =>
  after === "(" ? "function" : after ? "property" : "plain";

const attributes = (then: string): Rule[] => [
  space,
  [/\/?>/u, "punctuation", then],
  [/[^\s"'<>/=]+/u, "property"],
  [/=\s*/u, "punctuation", "attribute"],
  mark,
  rest,
];

function embedded(name: string, language: string): Rule[] {
  const body = new RegExp(`[\\s\\S]*?(?=</${name}|(?![\\s\\S]))`, "uy");
  return [
    [
      /(?=[\s\S])/u,
      (_, reader) => {
        const code = reader.peek(body);
        reader.at += code.length;
        read(code, language, reader.emit);
        reader.states.pop();
        return undefined;
      },
    ],
  ];
}

/** The states of all languages. A language begins in the state of its name. */
const grammars: Record<string, Rule[]> = {
  js: [
    space,
    [/\/\/.*/u, "comment"],
    slashComment,
    quoted,
    number,
    [word, jsWord],
    [/`/u, "string", "template"],
    [/\{/u, "punctuation", "js"],
    [/\(/u, "punctuation", "js("],
    [/[})]/u, "punctuation", "<"],
    [/@[\p{L}_$][\p{L}\p{N}_$.]*/u, "function"],
    [
      /\//u,
      (_, reader) => {
        if (afterValue(reader)) return "punctuation";
        reader.emit("/", "string");
        reader.take(/(?:[^\\/[\n]+|\\.|\[(?:[^\]\\\n]+|\\.)*\]?)*(?:\/[a-z]*)?/uy, "string");
        reader.last = '"';
        return undefined;
      },
    ],
    [
      /</u,
      (text, reader) => {
        // `<T,>`, `<T extends …>` and `<T>(` begin a function with a type of its own, not an element.
        const opens = /(?:>|[\p{L}_$][\p{L}\p{N}_$:.-]*(?=[\s/<>])(?!\s*(?:extends\b|[,=])|>\())/uy;
        if (afterValue(reader) || !reader.peek(opens)) return "punctuation";
        return openElement(text, reader);
      },
    ],
    [/\?\.(?!\d)/u, "punctuation"],
    [/\.\.\./u, "punctuation"],
    [
      /[=!&|+*%^~?:>[\]-]+/u,
      (text, reader) => {
        // After `a!`, `a[0]!` and `a++` the value is still the last thing, so `/` divides.
        const end = /^(\]*)(?:!|\+\+|--)$/.exec(text);
        if (!end || !(end[1] || afterValue(reader))) return "punctuation";
        reader.emit(text, "punctuation");
        reader.last = end[1] || reader.last;
        return undefined;
      },
    ],
    mark,
    rest,
  ],
  template: [
    [/`/u, "string", "<"],
    [/\$\{/u, "punctuation", "js"],
    [/[^`\\$]+|\\[\s\S]|[\s\S]/u, "string"],
  ],
  element: [
    space,
    slashComment,
    [/\/>/u, "punctuation", "<"],
    [/>/u, "punctuation", "=children"],
    [/[\p{L}_$][\p{L}\p{N}_$:.-]*/u, "property"],
    [/"[^"]*"?|'[^']*'?/u, "string"],
    [/\{/u, "punctuation", "js"],
    [/</u, "punctuation", "type arguments"],
    mark,
    rest,
  ],
  /** `<Select<string> …>` */
  "type arguments": [
    space,
    [/=>/u, "punctuation"],
    [/>/u, "punctuation", "<"],
    [/</u, "punctuation", "type arguments"],
    quoted,
    number,
    [word, jsWord],
    mark,
    rest,
  ],
  children: [
    [/[^<{]+/u, "plain"],
    [/\{/u, "punctuation", "js"],
    [/<\/[^<>]*>?/u, closingTag, "<"],
    [/</u, openElement],
  ],

  json: [
    space,
    [/\/\/.*/u, "comment"],
    slashComment,
    [quoted[0], (_, { peek }) => (peek(/\s*:?/uy).endsWith(":") ? "property" : "string")],
    [/-?\d[\d.]*(?:[eE][+-]?\d+)?/u, "number"],
    [word, (text) => (constants.has(text) ? "number" : "plain")],
    [/[^\s\p{L}\p{N}_$"']/u, "punctuation"],
    rest,
  ],

  // A statement is a selector when a brace opens after it, else a declaration.
  css: [
    space,
    slashComment,
    [/\}/u, "punctuation"],
    [/@[\w-]+/u, "keyword", "at"],
    [
      /(?=[\s\S])/u,
      (_, { peek, states }) => {
        states.push(peek(cssStatement).endsWith("{") ? "selector" : "declaration");
        return undefined;
      },
    ],
  ],
  selector: [
    space,
    slashComment,
    [/\{/u, "punctuation", "<"],
    quoted,
    [/[.#](?:[\p{L}\p{N}_-]|\\.)+/u, "type"],
    [/::?[\w-]+/u, "function"],
    [/\[[\w-]*/u, "property"],
    [/[\p{L}_][\p{L}\p{N}_-]*|&/u, "tag"],
    [/[\d.]+%?/u, "number"],
    mark,
    rest,
  ],
  at: [
    space,
    slashComment,
    [/[;{]/u, "punctuation", "<"],
    [/(?=\})/u, nothing, "<"],
    quoted,
    cssUrl,
    [/[\p{L}_-][\p{L}\p{N}_-]*/u, (_, { peek }) => cssWord(peek(/\s*:|\(/uy))],
    [/[+-]?(?:\d+\.?\d*|\.\d+)(?:%|[a-zA-Z]+)?/u, "number"],
    mark,
    rest,
  ],
  declaration: [
    space,
    slashComment,
    [/;/u, "punctuation", "<"],
    [/(?=[{}])/u, nothing, "<"],
    quoted,
    [/--[\p{L}\p{N}_-]+/u, "property"],
    [/#[\da-fA-F]{3,8}\b|[+-]?(?:\d+\.?\d*|\.\d+)(?:%|[a-zA-Z]+)?/u, "number"],
    cssUrl,
    [/[\p{L}_-][\p{L}\p{N}_-]*/u, (_, { peek }) => cssWord(peek(/\s*:|\(/uy))],
    [/![a-z]+/u, "keyword"],
    mark,
    rest,
  ],

  html: [
    [/[^<&]+/u, "plain"],
    [/<!--[\s\S]*?(?:-->|(?![\s\S]))|<[!?][^>]*>?/u, "comment"],
    [/&[#\w]+;/u, "number"],
    [/<\/[^<>]*>?/u, closingTag],
    [/<(?=\p{L})/u, openingTag],
    rest,
  ],
  "html tag": attributes("<"),
  "script tag": attributes("=script"),
  "style tag": attributes("=style"),
  attribute: [
    [/"[^"]*"?|'[^']*'?|[^\s"'>]+/u, "string", "<"],
    [/(?=[\s\S])/u, nothing, "<"],
  ],
  script: embedded("script", "js"),
  style: embedded("style", "css"),

  bash: [
    [
      /\n/u,
      (text, reader) => {
        reader.emit(text, "plain");
        reader.last = ""; // A new command.
        const { heredoc } = reader;
        reader.heredoc = undefined;
        if (heredoc) {
          reader.take(new RegExp(`[\\s\\S]*?(?:^\\t*${heredoc}$|(?![\\s\\S]))`, "muy"), "string");
        }
        return undefined;
      },
    ],
    space,
    [
      /^\$(?=[ \t])/u,
      (text, reader) => {
        reader.emit(text, "punctuation");
        reader.last = ""; // A prompt, as documents show it.
        return undefined;
      },
    ],
    [/(?<![^\s;(])#.*/u, "comment"],
    [
      /<<-?[ \t]*(?:\w{1,99}|'\w{1,99}'|"\w{1,99}")/u,
      (text, reader) => {
        reader.heredoc = /\w+/.exec(text)?.[0];
        return "string";
      },
    ],
    [/'[^']*'?/u, "string"],
    [/"/u, "string", "bash string"],
    bashVariable,
    [/\$?\(/u, "punctuation", "bash"],
    [/\)/u, "punctuation", "<"],
    [/--?[\p{L}\d][\p{L}\p{N}_-]*/u, "property"],
    [/\d+(?![^\s;)|&<>])/u, "number"],
    [
      /[\p{L}_]\w*(?=\+?=)/u,
      (text, reader) => {
        reader.emit(text, "property");
        // `PORT=3000 node a.js`: the command is still to come. The value is read whatever stands
        // after it: in a long row of `a=` each would read all the rest, and leave it to the next.
        if (startsCommand(reader)) {
          reader.take(/\+?=/uy, "punctuation");
          reader.take(/\d+(?![^\s;)|&<>])/uy, "number");
          reader.take(/[^\s"'`$()|&;<>\\]+/uy, "plain");
        } else reader.last = text;
        return undefined;
      },
    ],
    [
      /[^\s"'$()|&;<>=\\`#]+(?:#+[^\s"'$()|&;<>=\\`#]*)*/u,
      (text, reader) => {
        if (startsCommand(reader)) {
          return bashWords.has(text) ? "keyword" : /[\p{L}]/u.test(text) ? "function" : "plain";
        }
        return /^(?:in|do|then)$/.test(text) ? "keyword" : "plain";
      },
    ],
    [/\\[\s\S]/u, "plain"],
    mark,
    rest,
  ],
  "bash string": [
    [/"/u, "string", "<"],
    bashVariable,
    [/\$\(/u, "punctuation", "bash"],
    [/[^"\\$]+|\\[\s\S]|[\s\S]/u, "string"],
  ],

  python: [
    space,
    [/#.*/u, "comment"],
    [/[fF][rR]?"""|[rR][fF]"""/u, "string", 'f"""'],
    [/[fF][rR]?'''|[rR][fF]'''/u, "string", "f'''"],
    [/[fF][rR]?"|[rR][fF]"/u, "string", 'f"'],
    [/[fF][rR]?'|[rR][fF]'/u, "string", "f'"],
    [
      /[bBrRuU]{0,2}(?:"""(?:[^\\"]+|\\[\s\S]|"(?!""))*(?:""")?|'''(?:[^\\']+|\\[\s\S]|'(?!''))*(?:''')?)/u,
      "string",
    ],
    [new RegExp(`[bBrRuU]{0,2}(?:${quoted[0].source})`, "u"), "string"],
    number,
    pythonWord,
    [/@[\p{L}_][\p{L}\p{N}_.]*/u, "function"],
    [/[{[(]/u, "punctuation", "python"],
    [/[}\])]/u, "punctuation", "<"],
    mark,
    rest,
  ],
  ...Object.fromEntries(
    ['"""', "'''", '"', "'"].map((quote): [string, Rule[]] => {
      const own = quote.charAt(0);
      return [
        `f${quote}`,
        [
          [new RegExp(quote.length > 1 ? quote : `${quote}|(?=\\n)`, "u"), "string", "<"],
          [/\{\{/u, "string"],
          [/\{/u, "punctuation", "python"],
          [new RegExp(`[^\\\\{\\n${own}]+|\\\\[\\s\\S]|[\\s\\S]`, "u"), "string"],
        ],
      ];
    }),
  ),

  sql: [
    space,
    [/--.*/u, "comment"],
    slashComment,
    [/'[^']*'?/u, "string"],
    [/"[^"\n]*"?|`[^`\n]*`?/u, "property"],
    number,
    [/::/u, "punctuation"],
    [/[$:@]\w+/u, "property"],
    [
      word,
      (text, { last, peek }) => {
        const name = text.toLowerCase();
        if (last === ".") return "property";
        if (sqlWords.has(name)) return "keyword";
        if (sqlTypes.has(name)) return "type";
        return peek(/\(/uy) ? "function" : "plain";
      },
    ],
    mark,
    rest,
  ],

  yaml: [
    space,
    hashComment,
    [/^(?:---|\.\.\.)(?=\s|(?![\s\S]))/u, "punctuation"],
    // A text of several lines: everything that stands further in than its key.
    [
      /[|>][-+\d]*[ \t]*(?:#.*)?(?=\n|(?![\s\S]))/u,
      (text, reader) => {
        reader.emit(text, "punctuation");
        const start = reader.code.lastIndexOf("\n", reader.at - 1 - text.length) + 1;
        const indent = /^[ ]*/.exec(reader.code.slice(start, reader.at))?.[0].length ?? 0;
        reader.take(new RegExp(`(?:\\n(?:[ ]{${indent + 1}}.*|[ \\t]*(?=\\n)))*`, "uy"), "string");
        return undefined;
      },
    ],
    [
      new RegExp(`(?:${quoted[0].source})`, "u"),
      (_, { peek }) => (peek(/:(?:\s|(?![\s\S]))/uy) ? "property" : "string"),
    ],
    [yamlKey, "property"],
    [/[&*][^\s,[\]{}]+/u, "type"],
    [/![^\s,[\]{}]*/u, "type"],
    [/[[{]/u, "punctuation", "yaml flow"],
    [/-(?=\s)|[?:,\]}]/u, "punctuation"],
    [/(?:[^\s#]|(?<=\S)#|[ \t]+(?![\s#]))+/u, yamlValue],
    rest,
  ],
  "yaml flow": [
    space,
    hashComment,
    [
      new RegExp(`(?:${quoted[0].source})`, "u"),
      (_, { peek }) => (peek(/\s*:/uy) ? "property" : "string"),
    ],
    [yamlKey, "property"],
    [/[[{]/u, "punctuation", "yaml flow"],
    [/[\]}]/u, "punctuation", "<"],
    [/[,:]/u, "punctuation"],
    [/(?:[^\n,[\]{}#]|(?<=\S)#)+/u, yamlValue],
    rest,
  ],

  markdown: [
    [/(?<![\s\S])---[ \t]*$|^[ \t]*(?:`{3,}[^`\n]*$|~{3}.*)/u, fence],
    [/^#{1,6}[ \t].*/u, "keyword"],
    [/^[ \t]*(?:[-+*]|\d{1,9}[.)])(?=[ \t])/u, "punctuation"],
    [/^[ \t]*>.*/u, "comment"],
    [/`[^`\n]*`?/u, "string"],
    [/\*\*[^*\n]+\*\*|(?<![\p{L}\p{N}_])__[^_\n]+__/u, "type"],
    [/\*[^*\s][^*\n]*\*|(?<![\p{L}\p{N}_])_[^_\n]+_(?![\p{L}\p{N}_])/u, "type"],
    [
      /\[[^[\]\n]*\]\([^()\n]*\)/u,
      (text, { emit }) => {
        const cut = text.indexOf("](");
        emit("[", "punctuation");
        emit(text.slice(1, cut), "function");
        emit("](", "punctuation");
        emit(text.slice(cut + 2, -1), "string");
        emit(")", "punctuation");
        return undefined;
      },
    ],
    [/<!--[\s\S]*?(?:-->|(?![\s\S]))/u, "comment"],
    [/\n|[^\n*_`[<]+|[\s\S]/u, "plain"],
  ],

  diff: [
    [
      /^(?:---.*\n\+\+\+|diff |index |new file |deleted file |similarity |rename |\\).*/u,
      "comment",
    ],
    [/^@@.*/u, "keyword"],
    [/^\+.*/u, "inserted"],
    [/^-.*/u, "deleted"],
    [/.+|\n/u, "plain"],
  ],
};
grammars["js("] = grammars.js as Rule[];

const stateOf = (language: string): string | undefined =>
  Object.hasOwn(aliases, language.toLowerCase())
    ? aliases[language.toLowerCase() as CodeLanguage]
    : undefined;

const joined = new Map<string, RegExp>();

/** The patterns of a state as one, with a group for each. Made when the first text needs it. */
function patternOf(state: string, rules: Rule[]): RegExp {
  let pattern = joined.get(state);
  if (!pattern) {
    pattern = new RegExp(rules.map(([{ source }]) => `(${source})`).join("|"), "muy");
    joined.set(state, pattern);
  }
  return pattern;
}

/** Reads all of a text in one language, and hands over every piece in order. */
function read(code: string, language: string, emit: Reader["emit"]): void {
  const matchAt = (pattern: RegExp) => {
    pattern.lastIndex = reader.at;
    return pattern.exec(code);
  };
  const reader: Reader = {
    code,
    at: 0,
    last: "",
    states: [language],
    emit,
    take(pattern, kind) {
      const text = reader.peek(pattern);
      reader.at += text.length;
      emit(text, kind);
      return text;
    },
    peek: (pattern) => matchAt(pattern)?.[0] ?? "",
  };
  const { states } = reader;
  while (reader.at < code.length) {
    const state = states[states.length - 1] ?? language;
    const rules = grammars[state] ?? [];
    const match = matchAt(patternOf(state, rules));
    const rule = match && rules[match.findIndex((group, i) => i > 0 && group !== undefined) - 1];
    if (!rule) {
      // No state should come here. If one does, the text is still whole.
      reader.take(/[\s\S]/uy, "plain");
      continue;
    }
    const [text] = match;
    const [, kind, then] = rule;
    reader.at += text.length;
    const is = typeof kind === "string" ? kind : kind(text, reader);
    if (is) {
      emit(text, is);
      if (is !== "comment" && /\S/.test(text)) reader.last = text;
    }
    if (then === "<") {
      if (states.length > 1) states.pop();
    } else if (then?.startsWith("=")) states[states.length - 1] = then.slice(1);
    else if (then) states.push(then);
  }
}

/**
 * Splits code into lines, and each line into pieces that say what they are. It aims for the colours
 * a reader expects and is no parser, but it never loses a character: joined together, the pieces are
 * the code again, with every line end as `\n`. A language it doesn't know, or none, gives plain lines.
 */
export function highlightCode(code: string, language?: CodeLanguage): CodeToken[][] {
  const text = code.replace(/\r\n?/g, "\n");
  let line: CodeToken[] = [];
  const lines = [line];
  const emit = (piece: string, kind: CodeTokenKind) => {
    piece.split("\n").forEach((part, i) => {
      if (i > 0) {
        line = [];
        lines.push(line);
      }
      const before = line[line.length - 1];
      if (before?.kind === kind) before.text += part;
      else if (part) line.push({ text: part, kind });
    });
  };
  // From JavaScript, or from a file's ending, any text may come as the language.
  const state = language && text.length <= longest ? stateOf(language) : undefined;
  if (state) read(text, state, emit);
  else emit(text, "plain");
  return lines;
}

/**
 * The class for each kind of piece. `glowyx` lets styles.css reach a span that has no data-slot.
 * `--code-keyword` and its siblings set the colours. Without them they are mixed from the theme's, with
 * as much of the text's colour as 4.5:1 on the page, a card and a muted surface takes, and in the main
 * colour on a line marked as removed as well, whichever brand preset there is.
 */
export const codeTokenClasses: Readonly<Record<CodeTokenKind, string>> = {
  plain: "",
  comment: "glowyx text-[color:var(--code-comment,--theme(--color-muted-foreground))]",
  keyword:
    "glowyx text-[color:var(--code-keyword,color-mix(in_oklab,--theme(--color-primary)_70%,--theme(--color-foreground)))]",
  string:
    "glowyx text-[color:var(--code-string,color-mix(in_oklab,--theme(--color-chart-2)_70%,--theme(--color-foreground)))]",
  number:
    "glowyx text-[color:var(--code-number,color-mix(in_oklab,--theme(--color-chart-3)_70%,--theme(--color-foreground)))]",
  function:
    "glowyx text-[color:var(--code-function,color-mix(in_oklab,--theme(--color-info)_90%,--theme(--color-foreground)))]",
  type: "glowyx text-[color:var(--code-type,color-mix(in_oklab,--theme(--color-chart-4)_75%,--theme(--color-foreground)))]",
  property:
    "glowyx text-[color:var(--code-property,color-mix(in_oklab,--theme(--color-chart-5)_80%,--theme(--color-foreground)))]",
  tag: "glowyx text-[color:var(--code-tag,color-mix(in_oklab,--theme(--color-primary)_70%,--theme(--color-foreground)))]",
  punctuation: "glowyx text-[color:var(--code-punctuation,--theme(--color-muted-foreground))]",
  inserted:
    "glowyx text-[color:var(--code-inserted,color-mix(in_oklab,--theme(--color-success)_90%,--theme(--color-foreground)))]",
  deleted:
    "glowyx text-[color:var(--code-deleted,color-mix(in_oklab,--theme(--color-destructive)_90%,--theme(--color-foreground)))]",
};
