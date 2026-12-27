# Getting Glowyx UI seen

Where Glowyx UI can be published and listed, on GitHub and elsewhere, so React developers find it. Written on 2026-12-23, brought up to date on 2026-12-27, with version `1.0.1`.

**The rule:** launch once, loudly. A Show HN or a Reddit post about something unfinished uses up the one chance to be new. Until the launch, take the quiet steps below. Each one helps later. A post also says that Glowyx UI is free for non-commercial use only, and that commercial use needs a paid licence.

## Already in place

- **npm:** [`glowyx-ui`](https://www.npmjs.com/package/glowyx-ui) since 24 December 2026, with provenance, a description, keywords and the repository link. jsDelivr and unpkg mirror it by themselves.
- **A GitHub Release** for each version, with notes.
- **Docs site:** https://glowyx-ui.com/, its own address, deployed from `main` by GitHub Actions. GitHub Pages sends visitors of the old github.io address there.
- **Copy registry:** https://glowyx-ui.com/r/registry.json, for `npx shadcn add`.
- **GitHub Sponsors** button.
- **Repository:**
  - 20 topics, which is GitHub's maximum, matching how people search: react, react-components, shadcn-ui, tailwindcss, base-ui and so on
  - Discussions, a wiki and issue forms
  - a pinned roadmap issue (#1)
  - CodeQL, the OpenSSF Scorecard and Dependabot

## On GitHub

| What | Why it helps | When | Who |
|---|---|---|---|
| A short screen recording of the effects at the top of the README. The badges are there already | The README is the landing page for everyone who arrives from a link or a search | Open | repository |
| A **GitHub Release** for each version, with notes from the changelog | Watchers get notified. Releases show in the repo's sidebar and in feeds and newsletters that track releases | Done for `0.1.0`; each version from now | owner publishes it |
| An **Announcements** post in Discussions for each release, with a GIF | Notifies everyone watching the repo. None posted yet | From `0.2.0` | repository drafts, owner posts |
| A **starter app** in the repo (`examples/vite`), with an "Open in StackBlitz" link. StackBlitz opens a GitHub folder directly | "Try it in ten seconds, no install" turns a visitor into a user | Done | repository |
| `good first issue` and `help wanted` labels on small, real tasks. The labels exist; no issue has one yet | GitHub lists them on the repo's `/contribute` page, and goodfirstissue.dev and up-for-grabs.net list projects that add themselves. Contributors bring their own networks | When there are small tasks to hand out | repository |
| A **social preview image** (Settings → General → Social preview), such as `.github/assets/social-preview.png` | It's the picture shown when the repo link is shared on X, LinkedIn, Slack or Discord | Open. GitHub has no API for it, so it's an upload | **owner** |
| GitHub Trending | It comes from a burst of stars in a short time, which only launch day produces (below) | Launch | — |

**Not worth doing:**
- **Installing from GitHub Packages:** it needs a scoped name, `@chrisholloway5/glowyx-ui`, and nobody installs React libraries from it. A workflow copies each version there all the same, because the repository's page shows it.
- **GitHub Marketplace:** it only lists Actions and Apps.
- **Copies of the docs on Vercel, Netlify or Cloudflare:** two copies of the same pages split their search ranking.

## The docs site as the search engine magnet

Built and online: `sitemap.xml` and `robots.txt`, a title, description and canonical address on every page, and an image for shared links.

**Open, for the owner:** submit the sitemap to [Google Search Console](https://search.google.com/search-console) and Bing Webmaster Tools. They need your account. Each gives a verification code, which goes into `apps/docs/src/content/site.ts`.

## Package registries

- **shadcn registry directory:** a pull request to `shadcn-ui/ui` that adds `@glowyx` to `apps/v4/registry/directory.json`. After that, `npx shadcn add @glowyx/aurora` works without a URL, and the registry appears in the directory at ui.shadcn.com. The directory needs a public registry index at `/r/registry.json`, and Glowyx's is live. The pull request is sent and waits for its maintainers. ([how to submit](https://ui.shadcn.com/docs/registry/registry-index))
- **21st.dev:** a large community catalog of React and Tailwind components that design engineers browse. Publish the effects there with its CLI (`21st publish`), then submit each one for featuring. Every listing links back. It needs your 21st.dev account. ([publishing guide](https://help.21st.dev/publishing/quick-start))

## Curated lists

Each is a pull request or a short form. Six lists have had a pull request from us, awesome-shadcn-ui and awesome-react-components below among them. One of the six has taken it in, and the others wait for their maintainers. Read each list's contributing rules first; some want a minimum of stars or age.

- [awesome-shadcn-ui](https://github.com/birobirobiro/awesome-shadcn-ui): pull request
- [shadcn.io's Awesome shadcn/ui](https://www.shadcn.io/awesome/submit): form, reviewed by a person
- [awesome-react-components](https://github.com/brillout/awesome-react-components): pull request
- [Best of JS](https://bestofjs.org): suggest it with a GitHub issue on their repo
- [best-of-react](https://github.com/LukasMasuch/best-of-react): pull request to its project list

## Launch week

Spread the posts over a week, each linking the docs. Every post needs your accounts.

1. **Day 1, Show HN** on Hacker News, a Tuesday to Thursday morning US time. Lead with what's different: accessible Base UI components plus animated effects that honour reduced motion, installed as a package or copied with the shadcn CLI. Answer every comment that day.
2. **Day 1, X, Bluesky and LinkedIn:** a 20-second screen recording of the effects, then the same page with reduced motion on.
3. **Day 2, Reddit:**
   - r/reactjs, r/nextjs, r/tailwindcss and r/webdev
   - each has its own self-promotion rules, and some only allow it in a weekly thread
4. **Day 3, Product Hunt** (developer tools).
5. **Days 3–5, newsletters:**
   - This Week in React: reply to one of its emails with a title and the link ([curation format](https://thisweekinreact.com/curator))
   - React Status and JavaScript Weekly
   - Bytes
6. **The same week, a technical article** on dev.to or Hashnode. Technical stories travel further than announcements. For example: "Shipping one React library as an npm package and a shadcn registry from the same source".
7. **Reactiflux Discord:** its showcase channel.

## After launch: keep it growing

- For every release, post on Discussions and social media with a GIF. The charts and the dashboard make the strongest pictures.
- Answer issues within a day or two, and keep a few `good first issue`s open.
- Write one technical post for each release. Candidates: reduced-motion effects, accessible menus, the toast queue, the dashboard's charts.
- Once people build with it, add a "Made with Glowyx UI" page.

## Still open, by who does it

| Owner (their accounts) | In the repository |
|---|---|
| Upload the social preview image | README recording |
| Approve each version on npm with the second factor ([how](releasing.md)) | The changelog and the notes of its GitHub Release |
| OpenSSF Best Practices badge | Drafts of the announcements and posts |
| Search Console and Bing verification | Answers to the maintainers of the shadcn directory and the lists; the lists without an entry yet |
| 21st.dev account; launch-week posts (HN, X, Reddit, Product Hunt, newsletters) | Each new version in the StackBlitz starter |
