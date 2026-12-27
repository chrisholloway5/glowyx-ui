# Releasing

For the owner. This is how a version of `glowyx-ui` gets from `main` to npm.

You publish a GitHub Release. The [Release workflow](../.github/workflows/release.yml) tests that commit, packs it and **stages** it on npm, which means it waits there where nobody can install it. You approve it on npmjs.com with your second factor, and only that makes it public on npm. No workflow can publish on npm by itself, and no npm token is stored anywhere.

As soon as npm has the file, the workflow adds two files to the GitHub Release. It doesn't wait for your approval, and anybody can download them there: the same package, `glowyx-ui-0.2.0.tgz`, and a signed record of the workflow and the commit that built it, `glowyx-ui-0.2.0.tgz.intoto.jsonl`. That record is its **provenance**. [SECURITY.md](../SECURITY.md#check-the-package-you-have) says how anybody checks one with the other.

The examples use 0.2.0, the release after 0.1.0. For another one, use its number.

## Set up once

Steps 1 to 4 are done for this repository: 0.1.0 went through them on 24 December 2026. They are written down in case it ever has to be set up again. Steps 5 and 6 are worth a look before the next release.

1. **Second factor.** On npmjs.com, turn on two-factor authentication for the account that owns `glowyx-ui`.
2. **The GitHub environment.** In the repository, open **Settings → Environments → New environment** and name it `npm`. Under **Deployment branches and tags**, choose **Selected branches and tags** and add a rule of the type **Tag**: `v*`. You don't need reviewers, because you approve on npm. Do this first: if the environment is missing when a release runs, GitHub makes one with no rules.
3. **The tag rule.** In the repository, open **Settings → Rulesets → New ruleset → New tag ruleset**. Name it `Release tags`, set its enforcement status to **Active**, and add **Repository admin** to the bypass list. Under **Target tags**, add the pattern `v*`. Then tick **Restrict creations**, **Restrict updates** and **Restrict deletions**. Then only you can make, move or delete a release tag.

   The workflow does check that the tagged commit is on `main`, but only to catch mistakes. A tagged commit runs its own copy of the workflow, so someone who can push could leave the check out. This rule and your approval on npm are what stop that. If other people get push access, also make yourself a required reviewer of the `npm` environment.
4. **The trusted publisher.** This is what lets the workflow stage a version without a password. On npmjs.com, open `glowyx-ui`, then **Settings → Trusted publishing → GitHub Actions**, and enter exactly this:

   | Field | Value |
   |---|---|
   | Organization or user | `chrisholloway5` |
   | Repository | `glowyx-ui` |
   | Workflow filename | `release.yml` |
   | Environment name | `npm` |
   | Allowed actions | Staging only: leave `npm publish` and `npm dist-tag` off |

   npm doesn't check what you type. Capitals count.

   **A new entry stops working after two days** unless a release has gone through it. So add it on the day of a release. Once one has gone through, it lasts, as ours does since 0.1.0.

5. **No tokens.** After the first release has worked, open **Settings → Publishing access** on npmjs.com and choose **Require two-factor authentication and disallow tokens**. The workflow doesn't use one.

6. **Releases that can still get files.** In the repository, open **Settings** and scroll down to **Releases**. Leave **Enable release immutability** off. With it, a release takes no more files once it is published, and ours gets its files after that.

## Release a version

### 1. Open a release pull request

Start with nothing uncommitted: `git status` should say "nothing to commit, working tree clean".

```bash
git switch main && git pull
git status
git switch -C release-0.2.0
npm ci
npm run release:version
```

The last command works out the next version from the notes in `.changeset/`. With hundreds of notes it takes about half a minute. You should see:

- the new version in `packages/ui/package.json` and `package-lock.json`
- a new section at the top of `packages/ui/CHANGELOG.md`
- the notes gone from `.changeset/`
- the version's section in `ROADMAP.md` moved from **What comes next** to **What is out**, with its numbers as plain text, so that they stay as they are when the library grows. `wiki/Roadmap.md` is a copy of that file, which `npm run sync` writes. The parts **Step by step** and **Before it can go out** go, because they have done their work.
- after a version with new pieces, its page in `docs/roadmap/` with what came, and `scripts/roadmap/plan.json` without it. What was planned for this version and isn't there moves on to the next one.
- its pieces in `scripts/release/released.json`, from which the next version counts what is new. Nobody edits that list by hand.
- its day in `scripts/release/days.json`, for [the changelog on the site](https://glowyx-ui.com/changelog/) and its feed. If people get the version on another day, write that one.

If the version isn't the one you expect, look at the notes: one `minor` makes 0.1.0 into 0.2.0, and `patch` alone makes it 0.1.1. A small version that the plan has new things for, such as 1.0.1, needs every note to say `patch`, those of its new pieces too. No note may say `major` unless 2.0.0 is meant. To start again, run `git restore .`, correct the note and repeat the command.

If it stops with "0.2.0 has entries without a tick", the plan in `ROADMAP.md` doesn't fit what you release. Run `git restore .`, tick what is in the version, move the rest to a later one, commit that, and repeat the command.

Read the new section of the changelog as someone who uses the library, and edit it until it reads well. Do the same with the version's section in `ROADMAP.md`, take what the version brings out of **Started, not finished** there, which no command does, and run `npm run sync`.

- Up to twelve notes are a plain list. More of them get headings: **Before you update** for the notes that start with "Breaking:", **New** by group, and **Changes and fixes**.
- Replace the line `### Minor Changes` with a few sentences of your own: what this version is, and what somebody who updates has to know that no note says, such as a stylesheet that has grown a lot.
- Leave the heading `## 0.2.0` as it is, without a date, because the release looks for the bare version.

Commit, push and open the pull request, here or on GitHub:

```bash
git commit -am "Release 0.2.0"
git push -u origin release-0.2.0
gh pr create --base main --title "Release 0.2.0" --body "Sets the version and puts the release notes in the changelog."
```

Merge it when CI is green. It sets the version, so CI checks every piece, which takes about half an hour. If something else with a changeset is merged before it, close it and start this step again from the new `main`, with another branch name such as `release-0.2.0-2`.

**Try every browser before you merge it.** CI runs most browser tests in Chromium alone. The [Every browser workflow](../.github/workflows/every-engine.yml) runs those in Firefox and WebKit too, and all of Chromium's once more on React 18: `gh workflow run every-engine.yml --ref release-0.2.0`. It also starts by itself once a week.

**One pull request is enough** if the whole version is still in an open one: run the commands on its branch, and make "Release 0.2.0" its last commit. If something with a changeset has to follow after all, undo that commit with `git revert`, add the rest, and run the commands again.

**Now merge nothing else until the GitHub Release is out,** except a fix that this release needs. Whatever is on `main` by then goes into the package, and the changelog wouldn't mention it.

### 2. Rehearse, if you like

On GitHub, open **Actions → Release → Run workflow** and run it on `main`. It does everything up to the staging, and takes as long as a release. A green run ends with "glowyx-ui 0.2.0 is packed and checked".

### 3. Publish the GitHub Release

Wait until **CI** and **Docs site** are green for the merge, under **Actions**. A pull request checks only the pieces that it touches, and CI on `main` checks all of them. If it is red there, see [the table below](#when-something-goes-wrong). The release needs the same machines, so beside them it takes longer.

Then open **Releases → Draft a new release**.

- **Tag:** type `v0.2.0`, the version with a `v` in front, and choose to create it on publish.
- **Target:** `main`. If something that 0.2.0 can do without was merged after the release pull request, choose that pull request's merge commit instead, under **Recent commits**. Not after a fix for 0.2.0: that commit doesn't have it.
- **Title:** `v0.2.0`.
- **Description:** what is new and what to know before updating, on one page at most, and a link to the changelog's section: `https://github.com/chrisholloway5/glowyx-ui/blob/v0.2.0/packages/ui/CHANGELOG.md#020`. The end of that link is the version without its dots. If the section itself is that short, paste it instead, without its heading. Nothing checks this text, and you can edit it afterwards. Leave **Generate release notes** alone.
- Leave **pre-release** off.

Click **Publish release**. Under **Actions → Release** you should see six parts go green: Check the version, Gate (all of CI), Build and pack, Stage on npm, Sign its provenance, Add the files to the release. It takes about half an hour. The run's page then says "glowyx-ui 0.2.0 is waiting for your approval", with its file count, sizes and checksum.

### 4. Approve it on npm

Approve only a version whose GitHub Release you have just published yourself. Reject anything else you find there, then look for how it got there.

1. Check that the docs site is up to date, because the npm page links to it: under **Actions → Docs site** the latest run is green, and [the Calendar page](https://glowyx-ui.com/docs/components/calendar/), new in 0.2.0, opens. If the run failed, choose **Re-run failed jobs**.
2. Sign in to npmjs.com, open your account settings, then **Staged Packages**.
3. Find `glowyx-ui` 0.2.0. Compare its SHASUM with the one on the run's page.
4. Click **Approve** and confirm with your second factor. If anything looks wrong, click **Reject**: nobody could install it from npm, and you can use the same version number again. But the same file is on the GitHub Release already, so delete that Release and its tag too. Then, once it is put right, publish the Release again. If the code needs a fix first, follow **A test fails** in the table below.

If **Approve** is greyed out, npm is still checking the file. Wait, then refresh the page.

### 5. Check the result

npm scans a new version first. It can take 15 minutes or more before people can install it. Then:

```bash
npm view glowyx-ui version   # 0.2.0
```

- Look at [the npm page](https://www.npmjs.com/package/glowyx-ui): the version, the README and a **Provenance** section that names this repository.
- The GitHub Release has the two files, `glowyx-ui-0.2.0.tgz` and `glowyx-ui-0.2.0.tgz.intoto.jsonl`. If it doesn't, see [below](#a-release-without-its-files).
- In an empty folder, run `npm init -y && npm install glowyx-ui react react-dom`. It should end without errors.
- [The roadmap](https://github.com/chrisholloway5/glowyx-ui/wiki/Roadmap) in the wiki has this version. If it doesn't, open **Actions → Wiki → Run workflow** and run it on `main`: after a merge of more than 3,000 files GitHub may not start it by itself.
- The page of each component that is new in this version still says it isn't on npm yet. That goes by itself within a day. To have it gone now, open **Actions → Docs site → Run workflow** and run it on `main`.
- The release has no Figma kit yet. [The Figma kit](figma-kit.md) says how to make it, how to add it to the release, and how to publish it in Figma.
- **Packages**, on the right of [the repository's page](https://github.com/chrisholloway5/glowyx-ui), shows a copy named `@chrisholloway5/glowyx-ui`, because GitHub lists only what it stores itself. [GitHub Packages](../.github/workflows/github-packages.yml) copies each new version from npm within a day. To have it there now, open **Actions → GitHub Packages → Run workflow** and run it on `main`.
- The starter app in [`examples/vite`](../examples/vite) still has the version before, and nothing updates it by itself. In a branch from `main`, run `npm install glowyx-ui@0.2.0` in that folder, and merge the two files that change.

## The roadmap between two releases

People write the text of [ROADMAP.md](../ROADMAP.md), and `npm run sync` writes the numbers and the names between its marks, and the pages in [docs/roadmap](roadmap/1.1.0.md). They come from these files:

| File | What it says | Who writes it |
|---|---|---|
| `scripts/roadmap/plan.json` | The goals, and every piece to come by version and group, with a few words on each | People. A piece needs no second hand once it is there: sync sees it, and calls it finished |
| `scripts/roadmap/icons.json` | The icons that are still to be drawn, by category | People. What is drawn falls out by itself |
| `scripts/roadmap/making.json` | What is on branches and not checked yet, with the day of the count | `node scripts/roadmap/count.ts` |
| `scripts/release/ready.json` | What is finished for the next version | `npm run sync`, on the branch `pieces` |

New parts gather on `pieces`. There `npm run sync` counts them. `main` has none of them, so its roadmap shows what `ready.json` says. To bring it up to date, take that file over in a branch from `main`:

```bash
git fetch
git checkout origin/pieces -- scripts/release/ready.json
npm run sync
```

To count again what is being made, name the branches it is on. On one that is built, everything waits for a second look:

```bash
node scripts/roadmap/count.ts --built fonts-500 --built icons-10000 --begun figma-kit
npm run sync
```

The next version is the first one above the last release that `plan.json` has something for, such as 1.0.1 after 0.3.0, and the next minor one where it has nothing. Its section ends with the two `sync:next` marks. When a small version is planned after the last release, move them there.

The ticks are set by hand: a point gets one when all of it is finished. A release stops while its version has points without one. The steps under **Step by step** and **Before it can go out** don't stop it, and the page doesn't count them as points.

A work under **Started, not finished** begins with the version it is for, such as "For 0.3.0". The table above them counts its steps. Take a work out when it is released, and put a new one in on the day it is begun.

## The site is broken

Find the pull request that did it and press **Revert** on it, then merge the new one. The site goes back when **Actions → Docs site** is green again. The packages on npm aren't touched.

If that run is red, nothing new went online, and the site is the one from before:

| The step that failed | What to do |
|---|---|
| `npm view glowyx-ui …` | npm didn't answer. Choose **Re-run failed jobs** in a few minutes. |
| `npm run docs:build` | The last lines of its log name the page and the link, title or file that is wrong. |
| `node scripts/docs/limits.ts …` | A page has become too heavy. The table on the run's page says which. |
| **Put the second address online** | The live templates, fonts and code stand at [an address of their own](addresses.md), and it didn't get the new files. Choose **Re-run failed jobs**. If it fails again, the last line of its log says why: a key that is gone, or a repository that doesn't serve its branch. As long as the whole site is under 940 MB, you can also do without it: delete the variable `LIVE_URL` and run the workflow again, and everything is at one address. |
| **Check the live site** | GitHub Pages still shows the old site, or a part of it. Look at the site: if it is the new one, all is well. If not, choose **Re-run all jobs**. |

A warning "no picture" on that page holds nothing back: the site shows an empty plate there, and the next run tries again.

## When something goes wrong

The run's page says what happened in plain words. Until you approve a version on npm, its number is free to use again.

| What you see | What to do |
|---|---|
| **This can't be released** | The tag, the version, the changelog and `main` don't agree, and the page says which. Delete the GitHub Release and its tag, put it right, and publish the Release again. |
| **This can't be released**, because notes in `.changeset/` aren't in the changelog | Delete the GitHub Release and its tag. If 0.2.0 can do without those notes, publish the Release again with the release pull request's merge commit as its target. If it needs them, such as for a fix, move their text into the 0.2.0 section of the changelog by hand, delete their files, merge that, and publish the Release again from `main`. |
| **npm didn't answer** or **git couldn't tell** | Nothing was staged. Choose **Re-run failed jobs** in a few minutes. |
| **npm already has glowyx-ui 0.2.0** and the run is green | It is public already. There is nothing to do. |
| **npm already has a glowyx-ui 0.2.0** and the run is red | It is probably waiting for you under **Staged Packages**. Approve it, or reject it and choose **Re-run failed jobs**. |
| **npm accepted this workflow but refused the file** | Most likely the same: look under **Staged Packages**. Leave the trusted publisher as it is. |
| **npm did not accept this workflow** | The trusted publisher is missing or mistyped, or it is a new one that no release went through in its first two days. Delete it, add it again as above, and choose **Re-run failed jobs**. |
| **out of date: …** and **Run npm run sync**, in the log of Build and pack | The lists in the tagged commit don't fit its components, so nothing was packed or staged. Delete the GitHub Release and its tag. Run `npm run sync` on a new branch, merge what it writes, and publish the Release again. |
| **… isn't the file that was checked** | Nothing was staged. Choose **Re-run all jobs**. If it comes back, stop, and find out what changed the file. |
| **Unable to download artifact(s)**, in the log of Stage on npm | Nothing was staged. Choose **Re-run all jobs**. If it comes back, stop, and find out what replaced the file. Don't publish the one on the run's page by hand. |
| **Unable to download artifact(s)**, in the log of a test | The tests share one built copy of the docs, which GitHub keeps for a day. Choose **Re-run all jobs**. |
| **… has exceeded the maximum execution time** | Something hung, most often npm or GitHub. If it was Stage on npm, look under **Staged Packages** first: the version may be there. If it isn't, choose **Re-run failed jobs**. |
| **CI is red on `main`**, though the pull request was green | One of the last merges broke a piece that its pull request didn't check. The log names the piece. If it fails on a second try too, look for the merge that broke it, and fix it on `main` with a pull request before you publish the Release: the Release checks every piece again, and stages nothing while one fails. |
| A test fails | If it passes on a second try, carry on. If not, fix it on `main` with a pull request. If the fix needs a note, write it in the 0.2.0 section of the changelog and not in `.changeset/`, because 0.2.0 isn't public yet. Then delete the GitHub Release and its tag, and publish the Release again. |
| **Staging failed** | Choose **Re-run failed jobs** once. If it fails again, publish by hand. |
| **Sign its provenance** or **Add the files to the release** is red | The version is staged all the same, and you can approve it. Choose **Re-run failed jobs**: that stages nothing again. If the log says **verifying with issuer** or **expected SourceRepository…**, the file and its provenance don't belong together, and nothing was added. Then don't approve the version: find out why first. If it says **is no longer the release that started this run** or **Not Found**, somebody deleted the Release or made it again after this run began, and nothing was added either. Look at the newest run instead. |

A re-run always uses the commit that was tagged. If the code has to change, you need a new tag.

### A release without its files

The versions up to 0.2.1 were released before the workflow added any. It can also happen when you approve a version whose run went red. If **Re-run failed jobs** doesn't add them, take the file from npm, with the provenance that npm keeps for it. The version has to be public. Run this in the repository, in Git Bash or in a terminal on macOS or Linux. Windows PowerShell writes the second file in a way that `gh` can't read.

```bash
npm pack glowyx-ui@0.2.0
node scripts/release/npm-provenance.ts glowyx-ui-0.2.0.tgz > glowyx-ui-0.2.0.tgz.intoto.jsonl
gh attestation verify glowyx-ui-0.2.0.tgz --bundle glowyx-ui-0.2.0.tgz.intoto.jsonl --digest-alg sha512 --repo chrisholloway5/glowyx-ui
```

The last command should say "Verification succeeded!" and name `release.yml@refs/tags/v0.2.0`. **If it doesn't, stop.** Otherwise add both files, and delete them from the folder:

```bash
gh release upload v0.2.0 glowyx-ui-0.2.0.tgz glowyx-ui-0.2.0.tgz.intoto.jsonl
rm glowyx-ui-0.2.0.tgz glowyx-ui-0.2.0.tgz.intoto.jsonl
```

If the version is newer than 0.2.1, open the release on GitHub, choose **Edit** and add this line to its description. Otherwise a reader who follows SECURITY.md takes the good file for a changed one:

```markdown
The provenance here comes from npm: check it with `--digest-alg sha512`.
```

### Publish by hand

Only for when staging doesn't work. The version gets no provenance this way, and its GitHub Release no files.

1. If the version is under **Staged Packages**, reject it. Otherwise npm refuses a second one.
2. On the run's page, under **Artifacts**, download `package`. Take only the `.tgz` out of it, and put it in a new, empty folder outside the repository. Work out its SHASUM there:

   ```bash
   sha1sum glowyx-ui-0.2.0.tgz                      # Git Bash or Linux
   shasum glowyx-ui-0.2.0.tgz                       # macOS
   Get-FileHash -Algorithm SHA1 glowyx-ui-0.2.0.tgz # PowerShell
   ```

   It must be the SHASUM under **Build and pack** on the run's page; capitals don't matter here. **If it differs, stop and don't publish it.** Another file has taken its place: find out how.

   If there is no `package` to download, make the file from the tagged commit, then move the `.tgz` to a new, empty folder too:

   ```bash
   git fetch --tags --force && git switch --detach v0.2.0
   npm ci --ignore-scripts
   npm run build
   npm run package:check -- --out ../package
   ```

   After the first line, `git status` should say "HEAD detached at v0.2.0". `--force` matters if you have made this tag before: without it you keep the old one, and build the old code.

3. In that folder, with nothing in it but the `.tgz`:

   ```bash
   npm login
   npm publish ./glowyx-ui-0.2.0.tgz
   npm logout
   ```

   npm asks for your second factor. Afterwards, `git switch main` takes you back.

### Undo a bad release

The best repair is a new version. A version number can never be used twice, not even after it is removed.

1. Sign in with `npm login`, as the account that owns the package. The commands below need it, and ask for your second factor.
2. Warn people off the bad one. They see this when they install it:

   ```bash
   npm deprecate glowyx-ui@0.2.0 "Broken. Use 0.2.1 instead."
   ```

3. Until the repaired version is out, make the last good one the default again: `npm dist-tag add glowyx-ui@0.1.0 latest`.
4. Sign out with `npm logout`.
5. Fix the problem, add a changeset, and release 0.2.1 as above. It becomes the default by itself.

Remove a version only if it does harm, such as a leaked secret. While you are signed in, run `npm unpublish glowyx-ui@0.2.0`. npm allows it for 72 hours, if no other package depends on it. Treat the secret as stolen anyway, and replace it.
