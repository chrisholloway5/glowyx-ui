import { Callout } from "glowyx-ui";

export default function CalloutTones() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <Callout>Drafts are visible to everyone in your team.</Callout>
      <Callout tone="brand" toneLabel="Tip:">
        Press <kbd>/</kbd> to search from any page.
      </Callout>
      <Callout tone="info">New members can sign in as soon as you invite them.</Callout>
      <Callout tone="success">This plan includes unlimited projects.</Callout>
      <Callout tone="warning">Renaming a project breaks the links to it.</Callout>
      <Callout tone="error">Version 1 of the API stopped working on 1 March.</Callout>
    </div>
  );
}
