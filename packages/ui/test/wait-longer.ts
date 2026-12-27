// What a test waits for may take longer than the usual second when other work shares the machine.
// A test without a page waits for none of it, and is spared the loading.
if (globalThis.document) {
  const { configure } = await import("@testing-library/dom");
  configure({ asyncUtilTimeout: 5_000 });
}

export {};
