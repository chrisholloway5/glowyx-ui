import { FileTypeIcon } from "glowyx-ui";

const files = [
  { word: "Document", name: "letter.docx" },
  { word: "Sheet", name: "prices.xlsx" },
  { word: "Slides", name: "plan.pptx" },
  { word: "PDF", name: "menu.pdf" },
  { word: "Text", name: "notes.txt" },
  { word: "Image", name: "garden.jpg" },
  { word: "Video", name: "tour.mp4" },
  { word: "Audio", name: "birds.mp3" },
  { word: "Archive", name: "photos.zip" },
  { word: "Code", name: "cart.tsx" },
  { word: "Data", name: "orders.json" },
  { word: "Font", name: "title.otf" },
  { word: "3D model", name: "chair.glb" },
  { word: "Folder", kind: "folder" },
  { word: "Anything else", name: "scan.raw" },
] as const;

export default function FileTypeIconBasic() {
  return (
    <ul className="grid w-full max-w-lg grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-x-2 gap-y-5 text-center text-sm">
      {files.map(({ word, ...file }) => (
        <li key={word} className="flex flex-col items-center gap-2">
          <FileTypeIcon {...file} size="lg" />
          {word}
        </li>
      ))}
    </ul>
  );
}
