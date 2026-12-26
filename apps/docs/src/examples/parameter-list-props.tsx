import { ParameterList } from "glowyx-ui";

export default function ParameterListProps() {
  return (
    <ParameterList
      idPrefix="upload"
      className="max-w-4xl"
      items={[
        {
          name: "files",
          type: "readonly File[]",
          required: true,
          description: "What is to be sent. An empty list sends nothing.",
        },
        {
          name: "accept",
          type: '"image" | "video" | "audio" | "document" | "archive" | "any"',
          default: '"any"',
          description: "Which kinds can be chosen. Others are named and left out.",
        },
        {
          name: "prefix",
          type: "string",
          default: "",
          description: "Stands before the name of each file on the server.",
        },
        {
          name: "onProgress",
          type: "(file: File, sent: number) => void",
          since: "2.3",
          description: "Called while a file is on its way, with a share between 0 and 1.",
        },
        {
          name: "parallel",
          type: "boolean",
          default: true,
          deprecated: (
            <>
              Use <code className="font-mono text-[0.8125rem]">lanes</code>, which says how many at
              a time.
            </>
          ),
        },
      ]}
    />
  );
}
