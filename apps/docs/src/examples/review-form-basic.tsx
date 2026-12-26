"use client";

import { ReviewForm } from "glowyx-ui";

export default function ReviewFormBasic() {
  return (
    <ReviewForm
      className="max-w-md"
      product={{ name: "Oak side table" }}
      moderated
      onSubmit={async () => {
        // Stands for your server.
        await new Promise((resolve) => setTimeout(resolve, 900));
      }}
    />
  );
}
