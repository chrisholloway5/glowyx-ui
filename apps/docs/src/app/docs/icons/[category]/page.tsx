import { iconGroups } from "../../../../lists/groups.ts";
import { IconsPage } from "../../../../site/icons/icons-page";
import { pageMetadata } from "../../../../site/page-metadata";

interface Props {
  params: Promise<{ category: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(iconGroups).map((category) => ({ category }));

export async function generateMetadata({ params }: Props) {
  return pageMetadata(`/docs/icons/${(await params).category}/`);
}

export default async function Page({ params }: Props) {
  return <IconsPage category={(await params).category} />;
}
