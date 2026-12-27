"use client";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Form,
  MessageFormFields,
  MessageFormSent,
  useMessageForm,
} from "glowyx-ui";

export default function MessageFormOwnLayout() {
  const { status, values, errors, message, submit, reset } = useMessageForm(async () => {
    await new Promise((resolve) => setTimeout(resolve, 900));
  });

  return (
    <Card className="w-full max-w-sm">
      {status === "done" ? (
        <CardContent>
          <MessageFormSent email={values.email} onAgain={reset} focusOnMount headingLevel={3} />
        </CardContent>
      ) : (
        <>
          <CardHeader>
            <CardTitle>Didn't find it?</CardTitle>
            <CardDescription>Ask us. We answer on weekdays.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form aria-label="Your question" errors={errors} onFormSubmit={submit}>
              <MessageFormFields
                layout="stacked"
                fields={[
                  "message",
                  { name: "email", description: "For the answer, and nothing else." },
                ]}
                labels={{ message: "Your question" }}
              />
              {message && (
                <p role="alert" className="text-destructive text-sm">
                  {message}
                </p>
              )}
              <Button type="submit" loading={status === "pending"}>
                Ask
              </Button>
            </Form>
          </CardContent>
        </>
      )}
    </Card>
  );
}
