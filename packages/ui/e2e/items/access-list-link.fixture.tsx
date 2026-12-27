import { type AccessLink, AccessListLink } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Linked() {
  const [link, setLink] = useState<AccessLink>({
    right: null,
    url: "https://example.com/share/a-very-long-address-that-goes-on-and-on",
  });
  return (
    <div style={{ maxWidth: 640 }}>
      <AccessListLink
        link={link}
        rights={[{ id: "view", label: "Can view" }]}
        onLinkChange={setLink}
      />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Linked />);
