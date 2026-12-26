/** What the release workflow decides and says. check.ts and stage.ts do the reading and running. */

/** The trusted publisher as the owner enters it on npmjs.com. Every field must match exactly. */
export const TRUSTED_PUBLISHER = {
  "Organization or user": "chrisholloway5",
  Repository: "glowyx-ui",
  "Workflow filename": "release.yml",
  "Environment name": "npm",
};

/** npm's description of a packed file, from `npm pack --json`. */
export interface Packed {
  name: string;
  version: string;
  filename: string;
  size: number;
  unpackedSize: number;
  shasum: string;
  integrity: string;
  files: { path: string }[];
}

/** What npm has signed for a version, from its address /-/npm/v1/attestations. */
export interface Signed {
  attestations: { predicateType: string; bundle: { dsseEnvelope: { payload: string } } }[];
}

/** npm's record of where a file was built, as the one line that gh reads. Undefined if it has none. */
export function npmProvenance({ attestations }: Signed, sha512: string): string | undefined {
  const found = attestations.find(({ predicateType, bundle }) => {
    if (predicateType !== "https://slsa.dev/provenance/v1") return false;
    const { subject } = JSON.parse(Buffer.from(bundle.dsseEnvelope.payload, "base64").toString());
    return subject.some(({ digest }: { digest: { sha512?: string } }) => digest.sha512 === sha512);
  });
  return found && `${JSON.stringify(found.bundle)}\n`;
}

/** The changelog's text for a version, or undefined if it says nothing about it. */
export function changelogEntry(changelog: string, version: string): string | undefined {
  const [, ...sections] = changelog.split(/^## /m);
  const section = sections.find((text) => text.split("\n", 1)[0]?.trim() === version);
  return section?.slice(section.indexOf("\n")).trim() || undefined;
}

export interface Release {
  /** The GitHub Release's tag. Undefined in a rehearsal. */
  tag: string | undefined;
  version: string;
  changelog: string;
  /** The changesets still in .changeset/, which no changelog has yet. */
  notes: string[];
  onMain: boolean;
}

export function releaseProblems({ tag, version, changelog, notes, onMain }: Release): string[] {
  const problems: string[] = [];
  if (!/^\d+\.\d+\.\d+$/.test(version)) {
    problems.push(`${version} isn't a plain version such as 0.1.0, and only those are released.`);
  }
  if (tag !== undefined && tag !== `v${version}`) {
    // The rest is about the version, so it would only mislead when that is the wrong one.
    const fix = /^v\d+\.\d+\.\d+$/.test(tag)
      ? `If you meant ${tag.slice(1)}, merge its release pull request first. If you meant ${version}, the tag is v${version}.`
      : `The tag should be v${version}.`;
    problems.push(`The tag is ${tag}, but packages/ui/package.json says ${version}. ${fix}`);
  } else {
    if (!changelogEntry(changelog, version)) {
      problems.push(
        `packages/ui/CHANGELOG.md says nothing about ${version}. Run "npm run release:version" in a release pull request.`,
      );
    } else if (notes.length > 0) {
      problems.push(
        `These notes in .changeset/ aren't in the changelog: ${notes.join(", ")}. If ${version} can do without them, tag the merge commit of its release pull request instead. If it needs them, such as for a fix, move their text into the ${version} section of packages/ui/CHANGELOG.md, delete their files, merge that, and tag main. If ${version} is public already, they are for the next version: run "npm run release:version" in a release pull request.`,
      );
    }
  }
  if (!onMain) {
    problems.push("The tagged commit isn't on main. Tag a commit that has been merged.");
  }
  return problems;
}

/** `npm stage publish` came with npm 11.15.0. */
export function supportsStaging(npmVersion: string): boolean {
  const [major = 0, minor = 0] = npmVersion.split(".").map(Number);
  return major > 11 || (major === 11 && minor >= 15);
}

function table(rows: Record<string, string>): string {
  const lines = Object.entries(rows).map(([name, value]) => `| ${name} | ${value} |`);
  return ["| | |", "|---|---|", ...lines].join("\n");
}

/** Puts npm's error into plain words, as Markdown. `output` is everything npm printed. */
export function explainFailure(output: string, version: string): string {
  const npmSaid = output
    .split("\n")
    .filter((line) => /^npm (error|ERR!|verbose oidc)/.test(line))
    .join("\n");
  const quote = `npm's own words:\n\n\`\`\`text\n${npmSaid || output.trim()}\n\`\`\``;

  if (
    /cannot publish over|already (been )?(exists|staged|published)|E409|EPUBLISHCONFLICT/i.test(
      npmSaid,
    )
  ) {
    return `## npm already has a glowyx-ui ${version}

It is either public or waiting for approval. A second one can't be staged beside it.

- To use the one that is waiting, approve it: sign in to npmjs.com, open your account settings, then **Staged Packages**.
- To replace it, reject it there, then run this job again.

${quote}
`;
  }

  if (/code (ENEEDAUTH|E401|E403|E404)\b/.test(npmSaid)) {
    // npm prints this once it has accepted the trusted publisher, so that isn't what is wrong.
    if (npmSaid.includes("oidc Successfully retrieved and set token")) {
      return `## npm accepted this workflow but refused the file

The usual reason is that glowyx-ui ${version} is waiting for approval already. Sign in to npmjs.com, open your account settings, then **Staged Packages**.

- If it is there, approve it. To replace it, reject it and run this job again.
- If it isn't, npm may still be scanning a version you approved. Look again in 15 minutes.

The trusted publisher is fine: leave it as it is.

${quote}
`;
    }
    const fields = Object.entries(TRUSTED_PUBLISHER).map(([name, value]) => [name, `\`${value}\``]);
    return `## npm did not accept this workflow

Nothing was staged. The trusted publisher for glowyx-ui is missing, has expired or has a typing mistake; npm doesn't say which.

On npmjs.com, open the package, then **Settings**, then **Trusted publishing**. The entry must say exactly this, capitals included:

${table(Object.fromEntries(fields))}

A new entry stops working after two days unless it has been used by then. An entry can't be changed: if it is older than that, or a field is wrong, delete it and add it again. Then come back here and choose **Re-run failed jobs**.

${quote}
`;
  }

  return `## Staging failed

Try **Re-run failed jobs** once. If it fails again, docs/releasing.md says how to publish by hand.

${quote}
`;
}

function kilobytes(bytes: number): string {
  return `${(bytes / 1000).toFixed(1)} kB`;
}

export function packedTable({ version, files, size, unpackedSize, ...sums }: Packed): string {
  return table({
    Version: version,
    Files: String(files.length),
    Size: `${kilobytes(size)} packed, ${kilobytes(unpackedSize)} unpacked`,
    "SHASUM (SHA-1)": `\`${sums.shasum}\``,
    "Integrity (SHA-512)": `\`${sums.integrity}\``,
  });
}

/** The end of a good run, as Markdown: what was staged, and what the owner does next. */
export function stagedSummary(packed: Packed, stageId?: string): string {
  const command = stageId
    ? `\nOr, with npm 11.15 or later: \`npm stage approve ${stageId}\`.\n`
    : "";
  return `## glowyx-ui ${packed.version} is waiting for your approval

It is staged on npm. Nobody can install it from there yet.

${packedTable(packed)}

1. Sign in to [npmjs.com](https://www.npmjs.com) with the account that owns glowyx-ui.
2. Open your account settings, then **Staged Packages**.
3. Find glowyx-ui ${packed.version} and compare its SHASUM with the one above.
4. Click **Approve** and confirm with your second factor. To stop the release, click **Reject** instead, and delete the GitHub Release and its tag: the same file is there, where anybody can download it.
${command}
After that, npm scans the package. It can take 15 minutes or more before \`npm install glowyx-ui\` finds it.
`;
}
