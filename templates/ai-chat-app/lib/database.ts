/*
 * The browser's own database. Everything that somebody asks and is told stays in there, on their device. Put your
 * server in the place of these five functions if people should find their conversations on every device.
 */

import { site } from "@/content/site";

const NAME = site.keptAs;
const PARTS = ["heads", "chats", "files"] as const;
type Part = (typeof PARTS)[number];

let opening: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise((done, fail) => {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => {
      for (const part of PARTS) request.result.createObjectStore(part, { keyPath: "id" });
    };
    request.onsuccess = () => {
      const database = request.result;
      // Another tab wants to change it: let it.
      database.onversionchange = () => {
        database.close();
        opening = undefined;
      };
      done(database);
    };
    request.onerror = () => fail(request.error);
    request.onblocked = () => fail(new Error("The database is in use"));
  });
  opening.catch(() => {
    opening = undefined;
  });
  return opening;
}

const answerOf = <T>(request: IDBRequest<T>) =>
  new Promise<T>((done, fail) => {
    request.onsuccess = () => done(request.result);
    request.onerror = () => fail(request.error);
  });

const stored = (work: IDBTransaction) =>
  new Promise<void>((done, fail) => {
    work.oncomplete = () => done();
    work.onerror = () => fail(work.error);
    work.onabort = () => fail(work.error);
  });

export async function readAll<T>(part: Part): Promise<T[]> {
  return answerOf<T[]>((await open()).transaction(part).objectStore(part).getAll());
}

export async function readOne<T>(part: Part, id: string): Promise<T | undefined> {
  return answerOf<T | undefined>((await open()).transaction(part).objectStore(part).get(id));
}

/** Writes all of them or none. */
export async function write(values: Partial<Record<Part, readonly { id: string }[]>>) {
  const parts = Object.keys(values) as Part[];
  const work = (await open()).transaction(parts, "readwrite");
  for (const part of parts)
    for (const value of values[part] ?? []) work.objectStore(part).put(value);
  await stored(work);
}

export async function remove(parts: readonly Part[], ids: readonly string[]) {
  const work = (await open()).transaction(parts, "readwrite");
  for (const part of parts) for (const id of ids) work.objectStore(part).delete(id);
  await stored(work);
}

export async function removeAll() {
  const work = (await open()).transaction(PARTS, "readwrite");
  for (const part of PARTS) work.objectStore(part).clear();
  await stored(work);
}
