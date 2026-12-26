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

If the report is confirmed, we fix it in a private branch, publish a patched version whose release notes name the weakness, with its CVE if it has one, and then publish a GitHub Security Advisory.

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
- A version reaches npm from the Release workflow, with a record of where it was built (provenance), and only after a person approves it with a second factor.
