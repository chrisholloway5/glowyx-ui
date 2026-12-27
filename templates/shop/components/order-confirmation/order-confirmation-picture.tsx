import { Image, SampleGood, type ShopPhoto } from "glowyx-ui";

/**
 * The picture of a thing that was bought. Its name stands beside it, so a screen reader needn't hear of it.
 * When all of yours are photographs, take the drawing out: your app is some 20 kB lighter without it.
 */
export function OrderConfirmationPicture({ picture }: { picture: ShopPhoto }) {
  if (picture.src !== undefined)
    return <Image src={picture.src} alt="" ratio="square" shape="square" />;
  const { good, view, color } = picture.good ? picture : {};
  return good && <SampleGood good={good} view={view} color={color} label="" />;
}
