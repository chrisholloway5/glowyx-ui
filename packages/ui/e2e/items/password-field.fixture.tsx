import { PasswordField } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <form style={{ width: 300 }} action="about:blank">
      <PasswordField aria-label="Password" name="password" defaultValue="l1O0-plum-tart" />
    </form>,
  );
}
