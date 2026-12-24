import { Callout, CalloutContent, CalloutTitle } from "glowyx-ui";

export default function CalloutInProse() {
  return (
    <article className="flex w-full max-w-prose flex-col gap-4 leading-7">
      <h2 className="font-semibold text-xl">Moving your data</h2>
      <p>
        You can bring your projects over from another tool with a CSV file. Most teams are done in
        less than an hour.
      </p>
      <Callout tone="warning">
        <CalloutTitle render={<h3 />}>Before you start</CalloutTitle>
        <CalloutContent>
          <ul>
            <li>
              Save the file as UTF-8, or accents in names are lost. See{" "}
              <a href="#file-format">the file format</a>.
            </li>
            <li>
              Give each row an <code>id</code>. Rows without one are imported twice if you try
              again.
            </li>
          </ul>
        </CalloutContent>
      </Callout>
      <p>Open Settings, choose Import, and drop the file on the page.</p>
    </article>
  );
}
