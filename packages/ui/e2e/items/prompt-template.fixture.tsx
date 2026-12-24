import { PromptTemplate } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Page() {
  return (
    <main style={{ maxWidth: 480 }}>
      <PromptTemplate
        template="Write to {name} about {topic}."
        fields={{ topic: { options: ["rent", "repairs"] } }}
      />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
