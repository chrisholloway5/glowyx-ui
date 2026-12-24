// Frames of another site, which video-embed.spec.ts answers for.
import { VideoEmbed } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const src = "https://films.test/embed/1";

function Places() {
  return (
    <>
      <div style={{ width: 480 }}>
        <VideoEmbed
          src={src}
          title="A lock"
          data-testid="film"
          notice={
            <>
              It comes from films.test. <a href="#privacy">Privacy</a>
            </>
          }
        />
      </div>
      <button type="button">After</button>
      <div style={{ width: 220 }}>
        <VideoEmbed
          src={src}
          title="Donaudampfschifffahrtsgesellschaft and other long words of the river"
          notice="Playing it loads content from films.test, which then learns that you were here. It keeps what it learns for as long as it likes, and nobody can say who else gets to read it afterwards."
          data-testid="crowded"
        />
      </div>
    </>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Places />);
