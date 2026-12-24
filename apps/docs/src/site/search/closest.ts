export interface ClosestPage {
  title: string;
  href: string;
}

/** The page that a wrong address most likely meant. */
export async function closestPage(_address: string): Promise<ClosestPage | undefined> {
  return undefined;
}
