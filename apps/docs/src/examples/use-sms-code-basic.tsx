"use client";

import { Field, FieldDescription, FieldLabel, OTPField, useSmsCode } from "glowyx-ui";
import { useState } from "react";

export default function UseSmsCodeBasic() {
  const [code, setCode] = useState("");
  const { waiting } = useSmsCode(setCode);
  const isRight = code === "123456";

  return (
    <div className="flex flex-col gap-4">
      {/* What your server sends. Nothing is sent here, so type the code. */}
      <pre
        dir="ltr"
        className="w-fit whitespace-pre-wrap rounded-2xl rounded-es-sm bg-muted px-4 py-3 font-sans text-sm forced-colors:border"
      >
        {"Your code for Example is 123456.\n\n@example.com #123456"}
      </pre>
      <Field name="code">
        <FieldLabel>Code from the text message</FieldLabel>
        <OTPField value={code} onValueChange={setCode} />
        <FieldDescription>
          {waiting
            ? "Type it. With an Android phone it may fill itself."
            : "Type it, or paste the message."}
        </FieldDescription>
      </Field>
      <p role="status" className="min-h-5 text-sm">
        {code.length === 6 && (isRight ? "That's right. You are signed in." : "That isn't it.")}
      </p>
    </div>
  );
}
