import {
  CardContent,
  ExpandingCard,
  ExpandingCardClose,
  ExpandingCardContent,
  ExpandingCardPreview,
  ExpandingCardShared,
  ExpandingCardTitle,
  ExpandingCardTrigger,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/ferry.jpg". */
const ferry = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600"><path fill="#f2b38a" d="M0 0h800v600H0z"/><path fill="#d97b6c" d="M0 190h800v170H0z"/><path fill="#33406b" d="M0 330l180-60 210 50 190-70 220 60v80H0z"/><path fill="#1f2b52" d="M0 380h800v220H0z"/><path fill="#f7efe2" d="M250 400h310l-40 60H290z"/><path fill="#f7efe2" d="M310 350h180v50H310z"/><path fill="#ffd27a" d="M326 364h24v20h-24zM366 364h24v20h-24zM406 364h24v20h-24zM446 364h24v20h-24z"/><path fill="#c4483d" d="M380 300h44v50h-44z"/><path stroke="#5a6aa3" stroke-width="6" d="M120 500h160M420 530h220M560 480h120"/></svg>',
)}`;

export default function Story() {
  return (
    <div className="w-64">
      <ExpandingCard>
        <ExpandingCardPreview className="pt-0">
          <ExpandingCardShared name="cover" className="aspect-4/3">
            {/* biome-ignore lint/performance/noImgElement: a framework's image component takes the same props. */}
            <img src={ferry} alt="" />
          </ExpandingCardShared>
          <CardContent>
            <h3 className="font-semibold">
              <ExpandingCardTrigger>The last ferry</ExpandingCardTrigger>
            </h3>
          </CardContent>
        </ExpandingCardPreview>
        <ExpandingCardContent>
          <ExpandingCardClose />
          <ExpandingCardShared name="cover" className="aspect-video">
            {/* biome-ignore lint/performance/noImgElement: a framework's image component takes the same props. */}
            <img src={ferry} alt="A white ferry at dusk" />
          </ExpandingCardShared>
          <div className="flex flex-col gap-3 p-6">
            <ExpandingCardTitle>The last ferry</ExpandingCardTitle>
            <p>At ten past nine Runa casts off with four cars and two bicycles.</p>
          </div>
        </ExpandingCardContent>
      </ExpandingCard>
    </div>
  );
}
