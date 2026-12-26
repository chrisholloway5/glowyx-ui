"use client";

import {
  EmailFrame,
  EmailHeading,
  EmailLink,
  EmailList,
  EmailSection,
  EmailText,
  type RenderedEmail,
  renderEmail,
  SandboxPreview,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "glowyx-ui";
import { useEffect, useState } from "react";

const mail = (
  <EmailFrame title="Welcome to Kestrel" preview="Three steps, about five minutes.">
    <EmailSection>
      <EmailHeading>Welcome to Kestrel</EmailHeading>
      <EmailText>Three steps, and your team can plan with you:</EmailText>
      <EmailList ordered items={["Name your first project", "Ask two people in", "Set a day"]} />
      <EmailText>
        <EmailLink href="https://kestrel.example/start">Begin with the project</EmailLink>
      </EmailText>
    </EmailSection>
  </EmailFrame>
);

/** On a server you hand `html` and `text` to whatever sends your mails. */
export default function EmailFrameSent() {
  const [sent, setSent] = useState<RenderedEmail | null>(null);
  useEffect(() => {
    let gone = false;
    renderEmail(mail).then((result) => {
      if (!gone) setSent(result);
    });
    return () => {
      gone = true;
    };
  }, []);

  return (
    <Tabs defaultValue="html" className="w-full max-w-2xl">
      <TabsList>
        <TabsTrigger value="html">HTML</TabsTrigger>
        <TabsTrigger value="text">Text</TabsTrigger>
      </TabsList>
      <TabsContent value="html">
        {sent ? (
          <SandboxPreview title="Welcome to Kestrel" html={sent.html} className="h-105" />
        ) : (
          <Skeleton className="h-105" />
        )}
      </TabsContent>
      <TabsContent value="text">
        <pre className="whitespace-pre-wrap rounded-lg border p-4 text-sm wrap-anywhere">
          {sent?.text}
        </pre>
      </TabsContent>
    </Tabs>
  );
}
