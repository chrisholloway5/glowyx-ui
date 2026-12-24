import { Tag, TagGroup } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const long = "Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamte";

function Topics() {
  const [topics, setTopics] = useState(["Ink", "Oil", "Wax", "Clay", "Wood", "Wool"]);
  return (
    <div style={{ width: 130 }}>
      <TagGroup
        label="Topics"
        size="sm"
        items={topics.map((topic) => ({ value: topic, label: topic }))}
        onRemove={(value) => setTopics(topics.filter((topic) => topic !== value))}
      />
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <Topics />
      <div style={{ width: 200 }} data-testid="long">
        <TagGroup label="Long">
          <Tag onRemove={() => {}}>{long}</Tag>
          <Tag href="#long">{long}</Tag>
          <Tag>Short</Tag>
          <Tag href="#io" onRemove={() => {}}>
            Io
          </Tag>
        </TagGroup>
      </div>
    </main>,
  );
}
