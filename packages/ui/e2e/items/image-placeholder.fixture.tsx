// Boxes of many sizes, down to that of a letter: image-placeholder.spec.ts measures what is left in them.
import { ImagePlaceholder } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const words = "No picture of this lamp has been taken yet, and the shop is closed until the spring";

function Page() {
  return (
    <main>
      <div style={{ width: 200 }}>
        <ImagePlaceholder data-testid="ratio" ratio="video" />
      </div>
      <ImagePlaceholder data-testid="high" ratio="square" style={{ width: 100, height: 30 }} />
      <div style={{ width: 160, height: 90 }}>
        <ImagePlaceholder data-testid="fills" size="lg" />
      </div>
      <div style={{ width: 160 }}>
        <ImagePlaceholder data-testid="long" ratio="square">
          {words}
        </ImagePlaceholder>
      </div>
      <div style={{ width: 40 }}>
        <ImagePlaceholder data-testid="small" ratio="square">
          {words}
        </ImagePlaceholder>
      </div>
      <div style={{ width: 16 }}>
        <ImagePlaceholder data-testid="tiny" ratio="square" />
      </div>
      <div style={{ width: 120 }}>
        <ImagePlaceholder data-testid="control" ratio={4}>
          {words}
          <button type="button">Add a picture</button>
        </ImagePlaceholder>
      </div>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
