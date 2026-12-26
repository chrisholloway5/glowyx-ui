import {
  Link,
  MegaMenuColumn,
  MegaMenuFeature,
  MegaMenuFooter,
  MegaMenuLink,
  MegaMenuPanel,
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  SamplePicture,
} from "glowyx-ui";
import { CookingPot, Croissant, Fish, Leaf, Phone, Wheat } from "lucide-react";

export default function MegaMenuFeatureExample() {
  return (
    <NavigationMenu label="Cooking school">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Courses</NavigationMenuTrigger>
          <MegaMenuPanel columns={3}>
            <MegaMenuColumn heading="Bake">
              <MegaMenuLink
                href="/courses/bread"
                icon={<Wheat />}
                title="Bread"
                description="Sourdough in a day."
              />
              <MegaMenuLink
                href="/courses/pastry"
                icon={<Croissant />}
                title="Pastry"
                description="Butter, folded 27 times."
              />
            </MegaMenuColumn>
            <MegaMenuColumn heading="Cook">
              <MegaMenuLink
                href="/courses/vegetables"
                icon={<Leaf />}
                title="Vegetables"
                description="What the market has."
              />
              <MegaMenuLink
                href="/courses/fish"
                icon={<Fish />}
                title="Fish"
                description="From scales to sauce."
                badge="New"
              />
              <MegaMenuLink
                href="/courses/basics"
                icon={<CookingPot />}
                title="Basics"
                description="Six evenings."
              />
            </MegaMenuColumn>
            <MegaMenuFeature
              href="/courses/summer"
              image={<SamplePicture scene="dish" label="" />}
              title="A summer in the kitchen"
              description="Two weeks in July, with everything from the garden behind the house."
            />
            <MegaMenuFooter>
              <Link href="/courses">All 38 courses</Link>
              <Link href="tel:+495550100" tone="default" variant="quiet">
                <Phone aria-hidden="true" className="me-1.5 inline size-4" />
                Ask us, from nine to five
              </Link>
            </MegaMenuFooter>
          </MegaMenuPanel>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="/vouchers">Vouchers</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
