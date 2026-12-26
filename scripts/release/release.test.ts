import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  changelogEntry,
  explainFailure,
  npmProvenance,
  releaseProblems,
  stagedSummary,
  supportsStaging,
  TRUSTED_PUBLISHER,
} from "./release.ts";

const changelog = `# glowyx-ui

## 0.2.0

### Minor Changes

- Add Marquee.

## 0.1.10

- Fix Tabs.

## 0.1.0
`;

describe("changelogEntry", () => {
  it("returns the text under a version, up to the next one", () => {
    expect(changelogEntry(changelog, "0.2.0")).toBe("### Minor Changes\n\n- Add Marquee.");
  });

  it("does not take one version for another that starts the same", () => {
    expect(changelogEntry(changelog, "0.1.1")).toBeUndefined();
  });

  it("does not count a heading with nothing under it", () => {
    expect(changelogEntry(changelog, "0.1.0")).toBeUndefined();
  });
});

describe("releaseProblems", () => {
  const good = { tag: "v0.2.0", version: "0.2.0", changelog, notes: [], onMain: true };

  it("finds nothing wrong when the tag, the version, the changelog and main agree", () => {
    expect(releaseProblems(good)).toEqual([]);
  });

  it("needs no tag in a rehearsal", () => {
    expect(releaseProblems({ ...good, tag: undefined })).toEqual([]);
  });

  it.each(["v0.3.0", "0.2.0", "glowyx-ui@0.2.0"])("refuses the tag %s for 0.2.0", (tag) => {
    const [problem, ...others] = releaseProblems({ ...good, tag });
    expect(problem).toContain(`The tag is ${tag}, but packages/ui/package.json says 0.2.0`);
    expect(others).toEqual([]);
  });

  it("refuses a version the changelog does not describe", () => {
    const [problem] = releaseProblems({ ...good, tag: "v0.3.0", version: "0.3.0" });
    expect(problem).toContain("packages/ui/CHANGELOG.md says nothing about 0.3.0");
  });

  it("gives both ways out when main has another version, the likelier first", () => {
    const problems = releaseProblems({ ...good, tag: "v0.3.0", version: "0.0.0", notes: ["a.md"] });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/If you meant 0\.3\.0, merge its .+ If you meant 0\.0\.0, the tag/);
  });

  it("refuses to leave notes out of the changelog", () => {
    const [problem] = releaseProblems({ ...good, notes: ["new-thing.md", "other.md"] });
    expect(problem).toContain("new-thing.md, other.md");
  });

  // The fix for a bad release has a note too, and tagging the older commit would leave the fix out.
  it("gives both ways out for a note: release without it, or put it in this version", () => {
    const [problem] = releaseProblems({ ...good, notes: ["the-fix.md"] });
    expect(problem).toMatch(/can do without them, tag the merge commit/);
    expect(problem).toMatch(/needs them.+ into the 0\.2\.0 section .+ tag main/);
    expect(problem).toMatch(/public already.+release:version/);
  });

  it("leaves the notes to release:version when it hasn't run yet", () => {
    const problems = releaseProblems({ ...good, tag: "v0.3.0", version: "0.3.0", notes: ["a.md"] });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("release:version");
  });

  it("refuses a commit that is not on main", () => {
    const [problem] = releaseProblems({ ...good, onMain: false });
    expect(problem).toContain("isn't on main");
  });

  it("refuses a pre-release, which npm would need a dist-tag for", () => {
    const version = "0.2.0-beta.1";
    const problems = releaseProblems({ ...good, tag: `v${version}`, version });
    expect(problems.join()).toContain("isn't a plain version");
  });
});

describe("npmProvenance", () => {
  const signed = (predicateType: string, sha512: string) => {
    const payload = JSON.stringify({ subject: [{ digest: { sha512 } }] });
    const bundle = { dsseEnvelope: { payload: Buffer.from(payload).toString("base64") } };
    return { predicateType, bundle };
  };
  const slsa = "https://slsa.dev/provenance/v1";
  const publish = "https://github.com/npm/attestation/tree/main/specs/publish/v0.1";

  it("takes the record of the build, not the one of the publishing, as one line", () => {
    const built = signed(slsa, "abc");
    const text = npmProvenance({ attestations: [signed(publish, "abc"), built] }, "abc");
    expect(text).toBe(`${JSON.stringify(built.bundle)}\n`);
    expect(text?.split("\n")).toHaveLength(2);
  });

  it("takes none that is for another file", () => {
    expect(npmProvenance({ attestations: [signed(slsa, "def")] }, "abc")).toBeUndefined();
    expect(npmProvenance({ attestations: [] }, "abc")).toBeUndefined();
  });
});

describe("supportsStaging", () => {
  it.each([
    ["10.9.9", false],
    ["11.14.9", false],
    ["11.15.0", true],
    ["11.21.3", true],
    ["12.0.0", true],
  ])("npm %s: %s", (version, expected) => {
    expect(supportsStaging(version)).toBe(expected);
  });
});

describe("explainFailure", () => {
  it.each([
    "npm error code ENEEDAUTH\nnpm error need auth This command requires you to be logged in",
    "npm error code E404\nnpm error 404 Not Found - POST https://registry.npmjs.org/-/stage/package/glowyx-ui",
    "npm error code E401\nnpm error 401 Unauthorized",
    "npm error code E403\nnpm error 403 Forbidden",
  ])("names the four fields and the two-day limit for %j", (output) => {
    const text = explainFailure(output, "0.1.0");
    for (const [field, value] of Object.entries(TRUSTED_PUBLISHER)) {
      expect(text).toContain(`| ${field} | \`${value}\` |`);
    }
    expect(text).toContain("two days");
  });

  it("repeats the reason npm gave for refusing the workflow", () => {
    const text = explainFailure(
      "npm verbose oidc Failed token exchange request with body message: no match\nnpm error code ENEEDAUTH",
      "0.1.0",
    );
    expect(text).toContain("body message: no match");
  });

  it.each([
    "npm error code E403\nnpm error 403 You cannot publish over the previously published versions: 0.1.0.",
    "npm error You cannot publish over the previously published versions: 0.1.0.",
    "npm error code E409\nnpm error 409 Conflict",
    "npm error code E403\nnpm error 403 403 Forbidden - POST https://registry.npmjs.org/-/stage/package/glowyx-ui - Version 0.1.0 has already been staged.",
  ])("says that npm may have the version already for %j", (output) => {
    const text = explainFailure(output, "0.1.0");
    expect(text).toContain("npm already has a glowyx-ui 0.1.0");
    expect(text).toContain("Staged Packages");
    expect(text).not.toContain("two days");
  });

  it.each([
    "npm error code E403\nnpm error 403 403 Forbidden",
    "npm error code E401\nnpm error 401 Unauthorized",
    "npm error code E404\nnpm error 404 Not Found",
  ])("does not blame the trusted publisher once npm accepted it, for %j", (output) => {
    const token = "npm verbose oidc Successfully retrieved and set token";
    const text = explainFailure(`${token}\n${output}`, "0.1.0");
    expect(text).toContain("npm accepted this workflow but refused the file");
    expect(text).toContain("Staged Packages");
    expect(text).toContain(output);
    expect(text).not.toContain("two days");
  });

  it("gives npm's own words for anything else", () => {
    const text = explainFailure(
      "npm http fetch\nnpm error code ETIMEDOUT\nnpm error slow",
      "0.1.0",
    );
    expect(text).toContain("npm error code ETIMEDOUT\nnpm error slow");
    expect(text).not.toContain("npm http fetch");
    expect(text).not.toContain("two days");
  });
});

describe("stagedSummary", () => {
  const packed = {
    name: "glowyx-ui",
    version: "0.1.0",
    filename: "glowyx-ui-0.1.0.tgz",
    size: 64777,
    unpackedSize: 285294,
    shasum: "abc123",
    integrity: "sha512-xyz",
    files: [{ path: "a" }, { path: "b" }],
  };

  it("says what was staged and where to approve it", () => {
    const text = stagedSummary(packed, "1234-5678");
    for (const part of ["0.1.0", "| 2 |", "64.8 kB", "285.3 kB", "abc123", "sha512-xyz"]) {
      expect(text).toContain(part);
    }
    expect(text).toContain("Staged Packages");
    expect(text).toContain("npm stage approve 1234-5678");
  });

  // The GitHub Release has the file as soon as it is staged. Whoever rejects it has to know that.
  it("doesn't say that the file is nowhere yet, only that it isn't on npm", () => {
    const text = stagedSummary(packed);
    expect(text).toContain("Nobody can install it from there yet.");
    expect(text).toMatch(/click \*\*Reject\*\* instead, and delete the GitHub Release/);
  });

  it("leaves out the command when npm gave no id", () => {
    expect(stagedSummary(packed)).not.toContain("npm stage approve");
  });
});

// The trusted publisher on npmjs.com names these. If one changes here, npm refuses the release.
describe("release.yml", () => {
  const root = join(import.meta.dirname, "..", "..");
  const workflow = readFileSync(join(root, ".github/workflows/release.yml"), "utf8");
  const jobs = workflow.split(/^ {2}(?=[\w-]+:$)/m);
  const job = (name: string) => jobs.find((text) => text.startsWith(`${name}:`)) ?? "";

  it("is the workflow and the environment that npm trusts", () => {
    expect(TRUSTED_PUBLISHER["Workflow filename"]).toBe("release.yml");
    expect(workflow).toContain(`environment: ${TRUSTED_PUBLISHER["Environment name"]}\n`);
  });

  // OpenSSF Scorecard finds the packaging by these very words, in a job that names npm's address. And
  // whoever reads the file sees that nothing is published here. stage.test.ts runs the job's commands.
  it("stages with a command that everybody can see, and never publishes by itself", () => {
    const publishing = workflow.replace(/ *#.*$/gm, "").match(/^.*\bpublish\b.*$/gm);
    expect(publishing).toEqual([expect.stringMatching(/^ {8}run: npm stage publish "/)]);
    expect(job("stage")).toContain(`${publishing?.[0]}\n`);
    expect(job("stage")).toMatch(
      /uses: actions\/setup-node@.+\n {8}with:\n(?: {10}.+\n)* {10}registry-url: https:\/\/registry\.npmjs\.org\n/,
    );
  });

  it("hands the checksum of the checked file to the stage job", () => {
    expect(workflow).toMatch(/integrity: \$\{\{ steps\.package\.outputs\.integrity \}\}/);
    expect(workflow).toMatch(/INTEGRITY: \$\{\{ needs\.pack\.outputs\.integrity \}\}/);
  });

  // A piece can be on main while the lists that export it aren't written.
  it("packs only a commit whose lists are up to date", () => {
    const [before, after] = job("pack").split("      - run: npm run sync -- --check\n");
    expect(before).toContain("npm ci");
    expect(after).toContain("npm run build");
  });

  // The limit is six hours otherwise, and no other release can start in that time.
  it("stops a job that hangs", () => {
    const own = jobs.filter((text) => text.includes("    runs-on: "));
    expect(own.length).toBe(5);
    for (const text of own) expect(text).toMatch(/^ {4}timeout-minutes: \d\d$/m);
  });

  it("stages only for a published release, once the check, all of CI and the packing have passed", () => {
    expect(job("gate")).toContain("\n    uses: ./.github/workflows/ci.yml\n");
    expect(job("stage")).toContain("\n    needs: [check, gate, pack]\n");
    expect(job("stage")).toContain(
      "\n    if: github.event_name == 'release' && needs.check.outputs.stage == 'true'\n",
    );
  });

  // attach.test.ts runs the commands of the last one.
  it("signs the packed file once npm has it, and then adds both files to the release", () => {
    expect(job("sign")).toContain("\n    needs: [pack, stage]\n");
    expect(job("sign")).toMatch(
      /uses: actions\/attest@[0-9a-f]{40} # v.+\n {8}with:\n {10}subject-name: \$\{\{ needs\.pack\.outputs\.file \}\}\n {10}subject-digest: \$\{\{ needs\.pack\.outputs\.digest \}\}\n/,
    );
    expect(job("attach")).toContain("\n    needs: [pack, sign]\n");
    // GitHub leaves out a job when one that it needs failed or was left out, unless it has an if.
    for (const name of ["sign", "attach"])
      expect(job(name)).not.toMatch(/^ +(if|continue-on-error):/m);
  });

  it("gives each job only the rights it needs, and npm's environment only to the job that npm trusts", () => {
    const rights = jobs.flatMap((text) => {
      const [, list = ""] = /^ {4}permissions:\n((?: {6}.+\n)+)/m.exec(text) ?? [];
      return list ? [[text.slice(0, text.indexOf(":")), list.replace(/ *#.*$/gm, "").trim()]] : [];
    });
    expect(workflow).toContain("\npermissions:\n  contents: read\n\n");
    expect(Object.fromEntries(rights)).toEqual({
      stage: "contents: read\n      id-token: write",
      sign: "id-token: write\n      attestations: write",
      attach: "contents: write",
    });
    expect(jobs.filter((text) => text.includes("environment:"))).toEqual([job("stage")]);
    // What lies in the repository isn't there to be run.
    for (const name of ["sign", "attach"]) expect(job(name)).not.toContain("actions/checkout");
  });
});
