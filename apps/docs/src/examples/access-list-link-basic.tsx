"use client";

import { type AccessLink, AccessListLink } from "glowyx-ui";
import { useState } from "react";

export default function AccessListLinkBasic() {
  const [link, setLink] = useState<AccessLink>({
    right: null,
    url: "https://example.com/share/q3-plan",
  });
  return (
    <AccessListLink
      link={link}
      rights={[{ id: "view", label: "Can view" }]}
      onLinkChange={setLink}
    />
  );
}
