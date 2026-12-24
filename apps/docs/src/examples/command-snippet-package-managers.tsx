import { CommandSnippet } from "glowyx-ui";

export default function CommandSnippetPackageManagers() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="font-medium text-sm">1. Add the library</p>
        <CommandSnippet packages="glowyx-ui" label="Add the library" />
      </div>
      <div className="flex flex-col gap-2">
        <p className="font-medium text-sm">2. Add the types you need for development</p>
        <CommandSnippet
          packages={["typescript", "@types/react"]}
          dev
          label="Add the types you need for development"
        />
      </div>
    </div>
  );
}
