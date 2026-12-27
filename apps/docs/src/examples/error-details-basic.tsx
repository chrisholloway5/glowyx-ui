import { ErrorDetails } from "glowyx-ui";

const error = new Error("The orders for Mira Larsen (mira@example.com) couldn't be read");

export default function ErrorDetailsBasic() {
  return (
    <ErrorDetails
      className="w-full max-w-xl"
      code="4F2A-91"
      at="2026-12-24T10:40:00Z"
      facts={[
        { label: "Page", value: "/orders?token=a1b2c3d4e5" },
        { label: "Version", value: "2.4.0" },
      ]}
      error={error}
      locale="en-US"
      timeZone="UTC"
    />
  );
}
