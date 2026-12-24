import { describe, expect, it } from "vitest";
import { type FileKind, fileKind } from "./file-kind.js";

describe("fileKind", () => {
  it.each<[string, FileKind]>([
    ["holiday.jpg", "image"],
    ["logo.svg", "image"],
    ["clip.mov", "video"],
    ["song.mp3", "audio"],
    ["Report.final.PDF", "pdf"],
    ["notes.md", "text"],
    ["budget.xlsx", "sheet"],
    ["export.csv", "sheet"],
    ["talk.key", "slides"],
    ["letter.docx", "document"],
    ["archive.tar.gz", "archive"],
    ["index.ts", "code"],
    ["orders.json", "data"],
    ["Inter.woff2", "font"],
    ["chair.glb", "model"],
    // Names without an ending, or with nothing but one.
    [".gitignore", "text"],
    [".env.local", "text"],
    ["README", "text"],
    ["Dockerfile", "code"],
    ["photo.", "other"],
    ["photo", "other"],
    ["backup.xyz", "other"],
    // Addresses, and names that look like one.
    ["a.png?v=2", "image"],
    ["a.png?next=/files/b.pdf", "image"],
    ["https://example.com/files/README?raw=1", "text"],
    ["https://example.com", "other"],
    ["my.zip/readme", "text"],
    ["C:\\My.Files\\plan.odt", "document"],
    ["Song #1.mp3", "audio"],
    ["v1.2#3.pdf", "pdf"],
    // Spaces neither hide an ending nor make one out of two.
    ["scan.pdf ", "pdf"],
    ["a.js jsx", "other"],
    ["constructor", "other"],
  ])("%s is %s", (name, kind) => {
    expect(fileKind(name)).toBe(kind);
  });

  it("believes the type before the name", () => {
    expect(fileKind("photo.png", "application/pdf")).toBe("pdf");
    expect(fileKind("index.ts", "video/mp2t")).toBe("video");
    expect(fileKind("photo", "IMAGE/JPEG")).toBe("image");
    expect(fileKind(undefined, "text/html; charset=utf-8")).toBe("code");
  });

  it.each<[string, FileKind]>([
    ["image/svg+xml", "image"],
    ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "sheet"],
    ["application/vnd.openxmlformats-officedocument.presentationml.presentation", "slides"],
    ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "document"],
    ["application/vnd.oasis.opendocument.text", "document"],
    ["application/vnd.ms-excel", "sheet"],
    ["application/msword", "document"],
    ["application/epub+zip", "document"],
    ["application/rtf", "document"],
    ["text/csv", "sheet"],
    ["text/markdown", "text"],
    ["text/javascript", "code"],
    ["text/x-python", "code"],
    ["application/xhtml+xml", "code"],
    ["application/ld+json", "data"],
    ["application/yaml", "data"],
    ["application/x-7z-compressed", "archive"],
    ["application/x-gzip", "archive"],
    ["application/font-woff", "font"],
    ["model/gltf-binary", "model"],
    ["application/vnd.android.package-archive", "archive"],
    // Older names of types, which some systems still give.
    ["text/x-csv", "sheet"],
    ["text/x-vcard", "data"],
    ["text/x-yaml", "data"],
    ["text/x-sql", "data"],
    ["text/x-tex", "text"],
    ["text/x-rst", "text"],
    ["application/x-ipynb+json", "code"],
    ["inode/directory", "folder"],
  ])("the type %s is %s", (type, kind) => {
    expect(fileKind("", type)).toBe(kind);
  });

  it("asks the name when the type says nothing", () => {
    for (const type of ["", " ", "application/octet-stream", "application/x-unheard-of"]) {
      expect(fileKind("budget.xlsx", type), type).toBe("sheet");
      expect(fileKind("budget", type), type).toBe("other");
    }
  });

  it("asks the name when the type only says how the file is written", () => {
    expect(fileKind("main.py", "text/plain")).toBe("code");
    expect(fileKind("export.csv", "text/plain;charset=UTF-8")).toBe("sheet");
    expect(fileKind("letter.docx", "application/zip")).toBe("document");
    expect(fileKind("logo.svg", "text/xml")).toBe("image");
    expect(fileKind("thing.xyz", "text/plain")).toBe("text");
    expect(fileKind("thing", "application/zip")).toBe("archive");
  });

  it("never takes a name for a folder", () => {
    expect(fileKind("Documents")).toBe("other");
    expect(fileKind("Documents/")).toBe("other");
  });

  it("is other without a name and a type", () => {
    expect(fileKind()).toBe("other");
    expect(fileKind("", "")).toBe("other");
  });
});
