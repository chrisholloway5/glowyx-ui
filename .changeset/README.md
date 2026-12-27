# Changesets

A changeset is a short note about a change, kept here until the next release puts it in `packages/ui/CHANGELOG.md`.

1. After changing the package, run `npx changeset` in the repository's root folder. A new piece has a note already: `npm run new` wrote `<id>.md` here.
2. Choose `patch` for a fix. Choose `minor` for anything new, and for a breaking change too: before 1.0, never choose `major`. While a small version such as 0.3.1 gathers, choose `patch` for what is new too: one `minor` would make it 0.4.0.
3. Write one or two sentences for the people who use the library. If something breaks, start with "Breaking:" and say what to change.
4. Commit the new file from this folder with your change.
5. Skip all this if the change is only to the docs, the tests or CI.
