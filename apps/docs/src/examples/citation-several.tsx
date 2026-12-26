import { Citation, CitationGroup } from "glowyx-ui";

export default function CitationSeveral() {
  return (
    <p className="max-w-md leading-relaxed">
      The bridge was closed for eleven weeks in the spring of 2025.
      <CitationGroup>
        <Citation
          index={1}
          source={{
            title: "Bridge at the mill opens again",
            href: "https://news.example/bridge",
            quote: "After eleven weeks the first cars crossed the bridge on Monday.",
            date: "2025-05-26",
          }}
        />
        <Citation
          index={2}
          source={{
            title: "Minutes of the council, 10 March",
            href: "https://town.example/minutes/2025-03-10",
            quote: "The bridge is closed from today until the bearings have been replaced.",
          }}
        />
        <Citation
          index={3}
          source={{
            title: "Works on roads in 2025",
            href: "https://roads.example/2025",
          }}
        />
      </CitationGroup>{" "}
      The works cost less than planned.
      <Citation
        index={2}
        support="partial"
        source={{
          title: "Minutes of the council, 10 March",
          href: "https://town.example/minutes/2025-03-10",
          quote: "The works are expected to cost 1.2 million.",
        }}
      />
    </p>
  );
}
