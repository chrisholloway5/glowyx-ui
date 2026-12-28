/**
 * Leaves React's data out of the pages. Next.js writes it twice: into the HTML of a page, where React finds it as
 * the page wakes up, and into the index.txt beside it, which a click on a link asks for. Both say the same letter
 * by letter, and the copy in the HTML was a sixth of the site. After this, each page fetches its own index.txt as
 * soon as its head is read, long before its scripts are there, and React begins once it has come. What a visitor
 * reads stands in the HTML as before, and all of it together is no heavier on its way.
 *
 * Next.js has no setting for it. The page tells it to wait in the way that next/script does for a script that has
 * to come before everything else: `self.__next_s`, which its app-bootstrap.js goes through. data-once.test.ts
 * lets that file have it, so a Next.js that does it in another way stops there and not on the site.
 */
import { existsSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

/** One part of the data in a page: `self.__next_f.push([1,"…"])`. Next.js writes no `<` into it. */
const part =
  /<script>(?:self\.__next_f|\(self\.__next_f=self\.__next_f\|\|\[\]\))\.push\((\[[^<]*\])\)<\/script>/g;

/** The sum that a page knows its data by: it is of the same build as the page, or it isn't the page's. */
export function sumOf(text: string): number {
  let sum = 0;
  for (let at = 0; at < text.length; at += 1) sum = (sum * 31 + text.charCodeAt(at)) | 0;
  return sum;
}

const BEGIN = "<script>(function(w,n){function g(c)";

/**
 * Fetches the data and hands it to Next.js. The sum stands in the address as well, so what the browser has kept
 * under it is the right one however old it is. Data of another build comes when the site was put online between
 * the page and its data: the page is loaded anew, once. Without its data a page stays as its HTML has it, to read
 * and with links that work, and says no more than the browser does about the file it couldn't have.
 */
const wake = (sum: number) =>
  `${BEGIN}{return fetch("index.txt?"+n,{cache:c}).then(function(r){return r.ok?r.text():Promise.reject()}).then(function(t){for(var s=0,i=0;i<t.length;)s=s*31+t.charCodeAt(i++)|0;if(s!==n)throw n;return t})}var d=g("force-cache").catch(function(){return g("reload")});d.catch(function(){});w.__next_s={length:1,reduce:function(){return d.then(function(t){w.__next_f=[[0],[1,t]]},function(e){if(e===n&&(performance.getEntriesByType("navigation")[0]||{}).type!=="reload")location.reload();return new Promise(function(){})})}}})(self,${sum})</script>`;

/** Whether a page fetches its data, which then belongs to its weight. */
export const fetchesData = (html: string): boolean => html.includes(BEGIN);

/** The data that stands in a page, or `undefined` when it has none or some that isn't text. */
export function dataIn(html: string): string | undefined {
  let data: string | undefined;
  for (const [, json = ""] of html.matchAll(part)) {
    const [kind, text] = JSON.parse(json) as [number, string?];
    if (kind === 0) data ??= "";
    else if (kind === 1 && data !== undefined) data += text;
    else return undefined;
  }
  return data;
}

/** The page without its data, which it fetches. Last in the head: React takes the first script there for its own. */
export const withoutData = (html: string, data: string): string =>
  html.replace(part, "").replace("</head>", () => `${wake(sumOf(data))}</head>`);

/**
 * Takes the data out of every page below `out` that has an index.txt with the same. Gives how many pages that
 * were, their bytes, and those whose index.txt says something else, which stay as they are.
 */
export async function dataOnce(
  out: string,
): Promise<{ pages: number; bytes: number; apart: string[] }> {
  const all = (await readdir(out, { recursive: true }))
    .map((path) => path.replaceAll("\\", "/"))
    .filter((path) => /(?:^|\/)index\.html$/.test(path))
    .sort();
  const apart: string[] = [];
  let pages = 0;
  let bytes = 0;
  const queue = all.values();
  const work = async () => {
    for (const path of queue) {
      const file = join(out, path);
      const beside = file.replace(/\.html$/, ".txt");
      if (!existsSync(beside)) continue;
      const html = await readFile(file, "utf8");
      // It has been here, or a script of its own waits in the same place.
      if (html.includes("__next_s")) continue;
      const data = dataIn(html);
      if (data !== (await readFile(beside, "utf8"))) {
        apart.push(path);
        continue;
      }
      const lighter = withoutData(html, data);
      await writeFile(file, lighter);
      pages += 1;
      bytes += Buffer.byteLength(html) - Buffer.byteLength(lighter);
    }
  };
  await Promise.all(Array.from({ length: 8 }, work));
  return { pages, bytes, apart: apart.sort() };
}
