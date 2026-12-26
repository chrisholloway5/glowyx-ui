import {
  buttonVariants,
  Heading,
  ImageCover,
  ImageCoverContent,
  Link,
  SamplePicture,
  Text,
} from "glowyx-ui";

export default function ImageCoverHero() {
  return (
    <ImageCover
      placement="start"
      minHeight="26rem"
      picture={<SamplePicture scene="hills" focus="end" label="" />}
    >
      <ImageCoverContent>
        <Heading level={2} size="display-sm">
          Four huts, one path
        </Heading>
        <Text size="body-lg" className="max-w-sm">
          Three days on foot over the Kelp hills, with a bed and a soup at the end of each.
        </Text>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
          <a href="#huts" className={buttonVariants({ size: "lg" })}>
            Book your beds
          </a>
          <Link href="#path">See the path</Link>
        </div>
      </ImageCoverContent>
    </ImageCover>
  );
}
