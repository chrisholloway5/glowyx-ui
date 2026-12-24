// Thumbnails whose marks and previews need a layout and a real pointer.
import { VideoThumbnail } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const thumbnails = [0, 1, 2].map((part) => ({
  id: String(part),
  start: part,
  end: part + 1,
  text: `http://stills.test/sheet.svg#xywh=${part * 160},0,160,90`,
}));

const later = <button type="button">Later</button>;

function Places() {
  return (
    <>
      <div style={{ width: 320 }}>
        <VideoThumbnail
          title="Large"
          href="#large"
          duration={247}
          progress={0.5}
          status="new"
          playMark="always"
          actions={later}
          preview={{ thumbnails }}
          data-testid="large"
        />
      </div>
      <div style={{ width: 110 }}>
        <VideoThumbnail
          title="Small"
          href="#small"
          duration={247}
          status="new"
          playMark="always"
          actions={<button type="button">Later, small</button>}
          data-testid="small"
        />
      </div>
    </>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Places />);
