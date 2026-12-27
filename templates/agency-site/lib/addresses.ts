/**
 * What `generateStaticParams` answers for a folder of files. A site of files alone (`output: "export"`) must have one
 * page of each kind, also where the folder is empty, so there is one then that shows the page for wrong addresses.
 */
export function addressesOf<Name extends string>(name: Name, files: readonly { id: string }[]) {
  const all = files.length > 0 ? files : [{ id: "none" }];
  return all.map(({ id }) => ({ [name]: id }) as Record<Name, string>);
}
