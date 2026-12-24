import { HoverReveal, HoverRevealContent, HoverRevealMedia } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/boathouse.jpg". */
const boathouse = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#9fb8cf"/><stop offset="1" stop-color="#f3dcc4"/></linearGradient></defs><path fill="url(#s)" d="M0 0h800v600H0z"/><path fill="#7d93a5" d="M0 330l140-70 160 60 190-90 310 110v90H0z"/><path fill="#4d6a7c" d="M0 390h800v210H0z"/><path fill="#8a4b38" d="M250 390V250l150-90 150 90v140z"/><path fill="#5f3227" d="M232 262l168-104 168 104-10 16-158-96-158 96z"/><path fill="#f5cf8b" d="M330 280h60v110h-60zM410 280h60v110h-60z"/><path fill="#5f3227" d="M356 280h8v110h-8zM436 280h8v110h-8z"/><path fill="#6d5344" d="M210 390h380v14H210zM240 404h10v70h-10zM395 404h10v70h-10zM550 404h10v70h-10z"/><path fill="#f5cf8b" opacity=".45" d="M330 420h60v90h-60zM410 420h60v90h-60z"/></svg>',
)}`;

export default function HoverRevealProject() {
  return (
    <HoverReveal className="max-w-md">
      <HoverRevealMedia>
        <img src={boathouse} alt="A red wooden boathouse on posts in a lake, with lit windows" />
      </HoverRevealMedia>
      <HoverRevealContent aside={<h4>Boathouse on the north shore</h4>}>
        <p>
          The old frame stayed. New are the floor, the glass towards the water and a stove that
          heats both rooms.
        </p>
      </HoverRevealContent>
    </HoverReveal>
  );
}
