import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudy } from "@/components/case-study/case-study";
import { OwnStair } from "@/components/own-stair";
import { Picture } from "@/components/picture";
import { Words } from "@/components/text";
import { email, isSample, phone, url } from "@/content/office";
import { pageOfProject, pages, talkAbout } from "@/content/site";
import { currency, locale, words } from "@/content/words";
import { addressesOf } from "@/lib/addresses";
import { chaptersOf } from "@/lib/chapters";
import { metadataOf } from "@/lib/metadata";
import { allProjects, projectsAfter } from "@/lib/projects";
import { allServices } from "@/lib/services";
import { breadcrumbSchema, StructuredData } from "@/lib/structured-data";

export const dynamicParams = false;
export const generateStaticParams = () => addressesOf("project", allProjects());

interface Props {
  params: Promise<{ project: string }>;
}
async function projectOf({ params }: Props) {
  const { project: id } = await params;
  return allProjects().find((project) => project.id === id) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return metadataOf(pageOfProject(await projectOf(props)));
}

export default async function OneProject(props: Props) {
  const project = await projectOf(props);
  const { customer, about, title, description, place, finished, price, top } = project;
  const service = allServices().find(({ shown }) => shown.includes(project));
  const page = pageOfProject(project);
  return (
    <>
      <StructuredData
        data={breadcrumbSchema(
          [{ label: pages.work.title, href: pages.work.href }, { label: project.name }],
          { site: url },
        )}
      />
      <CaseStudy
        width="lg"
        back={{ label: words.allWork, href: pages.work.href }}
        title={title}
        description={description}
        customer={{ name: customer, about, sample: isSample && customer !== undefined }}
        picture={
          <Picture file={top.file} alt={top.alt} sizes="(min-width: 76rem) 72rem, 100vw" isFirst />
        }
        results={project.results}
        facts={[
          { term: words.where, value: place },
          ...project.facts,
          {
            term: words.finished,
            value: new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
              new Date(finished),
            ),
          },
          ...(price === undefined
            ? []
            : [
                {
                  term: words.price,
                  value: new Intl.NumberFormat(locale, {
                    style: "currency",
                    currency,
                    maximumFractionDigits: 0,
                  }).format(price),
                },
              ]),
        ]}
        chapters={chaptersOf(project.file).map(({ id, title: name, paragraphs, quote }) => ({
          id,
          title: name,
          paragraphs: paragraphs.map((inside, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a paragraph has no other name, and never moves
            <Words key={at} of={inside} />
          )),
          ...(quote && {
            quote: {
              id,
              text: quote.text,
              person: { name: quote.name, role: quote.role },
              sample: isSample,
            },
          }),
        }))}
        pictures={project.pictures.map(({ file, alt, caption }) => ({
          picture: <Picture file={file} alt={alt} sizes="(min-width: 76rem) 72rem, 100vw" />,
          caption,
        }))}
        call={
          service
            ? {
                title: words.call.title,
                text: words.call.text(service.name),
                label: words.call.label,
                href: talkAbout(service),
              }
            : null
        }
        more={projectsAfter(project).map((other) => ({
          title: other.title,
          href: pageOfProject(other).href,
          customer: other.name,
          picture: (
            <Picture
              file={other.picture.file}
              alt=""
              sizes="(min-width: 72rem) 35rem, (min-width: 42rem) 46vw, 92vw"
            />
          ),
        }))}
        paper={[new URL(page.href, url).href, phone, email].join(", ")}
      />
      <OwnStair project={project} />
    </>
  );
}
