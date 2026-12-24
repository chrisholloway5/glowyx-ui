import { createRoot } from "react-dom/client";
import { downloadFile } from "../../src/lib/download-file.js";

function savePicture() {
  const canvas = document.createElement("canvas");
  canvas.width = 20;
  canvas.height = 10;
  canvas.getContext("2d")?.fillRect(0, 0, 20, 10);
  canvas.toBlob((blob) => blob && downloadFile(blob, "chart.png"));
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <button type="button" onClick={() => downloadFile("Day,Visits\r\n", "Visits 14:30.csv")}>
      Save the list
    </button>
    <button type="button" onClick={() => downloadFile({ theme: "dark" }, "settings.json")}>
      Save the settings
    </button>
    <button type="button" onClick={savePicture}>
      Save the picture
    </button>
  </>,
);
