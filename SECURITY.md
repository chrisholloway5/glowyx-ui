# Security policy

## Supported versions

Until 1.0, only the **latest published 0.x version** gets security fixes.

| Version | Supported |
|---------|-----------|
| latest 0.x | ✅ |
| older 0.x | ❌ |

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

Report it privately through GitHub instead:

1. Go to the [Security tab](https://github.com/chrisholloway5/glowyx-ui/security) of this repository.
2. Click **Report a vulnerability**.
3. Describe the problem, the affected component or package version, and how to reproduce it.

### What to expect

- An acknowledgement within **3 working days**.
- An assessment and a planned fix date within **10 working days**.
- Credit in the release notes and the published advisory, unless you'd rather stay anonymous.

If the report is confirmed, we fix it in a private branch, publish a patched version and then publish a GitHub Security Advisory.

## Check the package you have

Every version comes with its provenance: a signed record of the workflow and the commit that built it. A file that somebody changed doesn't fit it.

In your project, npm checks the signature of every package you have installed, and its provenance if it has one:

```bash
npm audit signatures
```

Each [release](https://github.com/chrisholloway5/glowyx-ui/releases) has the same file as npm, `glowyx-ui-<version>.tgz`, and its provenance, `glowyx-ui-<version>.tgz.intoto.jsonl`. [GitHub's command line](https://cli.github.com) checks one with the other:

```bash
gh release download v0.2.1 --repo chrisholloway5/glowyx-ui --pattern "glowyx-ui-*"
gh attestation verify glowyx-ui-0.2.1.tgz --bundle glowyx-ui-0.2.1.tgz.intoto.jsonl --digest-alg sha512 --repo chrisholloway5/glowyx-ui
```

It should say "Verification succeeded!" and name `release.yml@refs/tags/v0.2.1`.

`--digest-alg sha512` is for a provenance that comes from npm. The releases up to 0.2.1 have one of those, and so has any later one whose description says so. For the others, leave that option out: their provenance comes from GitHub, and with the option even a good file fails.

## Scope

In scope:

- The `glowyx-ui` npm package.
- Components installed through the copy registry (`/r/*.json` on the docs site).
- The docs site and this repository's GitHub Actions workflows.

Out of scope:

- Vulnerabilities in third-party dependencies that are already publicly known. Dependabot tracks these. Report them upstream, though a heads-up is still welcome.
- Problems that need a compromised developer machine or a malicious browser extension.

## How the project protects itself

- Every GitHub Action is pinned to a full commit SHA.
- Dependabot keeps those actions up to date.
- Workflows run with read-only permissions by default.
- Secret scanning with push protection is on.
- CodeQL scans all code.
- Fuzz tests try the code that reads texts, numbers, dates and files on inputs that nobody thought of: a few with every change, and many more every week.
- OpenSSF Scorecard checks the project's supply-chain practices every week.
- Dependency review fails a pull request that adds a dependency with a known vulnerability of moderate severity or worse.
- A version reaches npm from the Release workflow, with a record of where it was built (provenance), and only after a person approves it with a second factor. The same file and its provenance are on the GitHub Release, where [anybody can check them](#check-the-package-you-have).
