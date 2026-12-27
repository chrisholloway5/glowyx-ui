# Security policy

## Supported versions

Only the **latest published version** gets security fixes.

| Version | Supported |
|---------|-----------|
| the latest | ✅ |
| older ones | ❌ |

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

## What the library does, and what stays yours

The components draw what your app gives them, in the browser or on your server. They guard no secrets and check nobody's rights.

You can count on this:

- **Text stays text.** What you give a component as text is shown and never run. Four take HTML. Prose draws its `html` as it is, and only with `trusted`, which says that it is clean. Sandbox Preview runs its `html` in a sandboxed frame, cut off from your page. The Rich Text Editor reads HTML and keeps only what it knows. The copy button of Message Actions only puts its `html` on the clipboard. React's `dangerouslySetInnerHTML` works on the components as on any element.
- **Nothing is sent by itself.** There is no tracking. A component asks another server only when you give it an address there, such as that of a picture, a sound or a video.
- **A link doesn't follow `javascript:`.** When such an address is in the `href` of a component, or in the `href` or `to` of the link that you give a button, a card or the like in `render`, the words stay, and nobody can press them. This is so from 0.2.2 on. Before, only `Link` did it.
- **`toCsv` and `toTsv` keep a spreadsheet from running a cell as a formula**, unless you ask for it.
- **A Content Security Policy can be on.** The docs say [what it has to allow](https://glowyx-ui.com/docs/content-security-policy/).

This is yours to do:

- **Check everything again on your server.** Required fields, limits and file types help people to get it right. Anybody can go round them.
- **Check addresses that strangers or a model wrote.** Apart from `javascript:`, most components use an address as it is. Ask [`safeUrl`](packages/ui/src/lib/safe-url.ts) first, or put a [Link Guard](https://glowyx-ui.com/docs/components/link-guard/) around the links.
- **Use `Link` for links of your own.** A plain `<a>` stays as you wrote it when a function in `render` returns it, when it is among the children, or when it takes the place of something that isn't a link, such as a tab or the button of a popup. React 19 stops `javascript:` there by itself, and React 18 doesn't.
- **Decide yourself where a form is sent.** The components leave `action` and `formAction` as they are, and what people typed goes there. Never take that address from somebody else.
- **Clean HTML that you put on a page yourself.** The library has nothing for that.
- **Keep up to date.** Only the latest version gets fixes.

## Check the package you have

Every version since 0.1.0 comes with its provenance: a signed record of the workflow and the commit that built it. A file that somebody changed doesn't fit it.

In your project, npm checks the signature of every package you have installed, and its provenance if it has one:

```bash
npm audit signatures
```

Each [release](https://github.com/chrisholloway5/glowyx-ui/releases) has the same file as npm, `glowyx-ui-<version>.tgz`, and its provenance, `glowyx-ui-<version>.tgz.intoto.jsonl`. [GitHub's command line](https://cli.github.com) checks one with the other:

```bash
gh release download v0.2.1 --repo chrisholloway5/glowyx-ui --pattern "glowyx-ui-*"
gh attestation verify glowyx-ui-0.2.1.tgz --bundle glowyx-ui-0.2.1.tgz.intoto.jsonl --digest-alg sha512 --repo chrisholloway5/glowyx-ui
```

It should say "Verification succeeded!" and name `release.yml@refs/tags/v0.2.1`. You need no key for either check: `npm` and `gh` fetch the public ones themselves.

`--digest-alg sha512` is for a provenance that comes from npm. The releases up to 0.2.1 have one of those, and so has any later one whose description says so. For the others, leave that option out: their provenance comes from GitHub, and with the option even a good file fails.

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
