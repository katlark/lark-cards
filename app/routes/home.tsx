import {
  ArrowRightStartOnRectangleIcon,
  Cog8ToothIcon,
  LightBulbIcon,
  ShieldCheckIcon,
  WrenchScrewdriverIcon,
  UserIcon,
} from "@heroicons/react/16/solid";
import { InboxIcon, MagnifyingGlassIcon } from "@heroicons/react/20/solid";
import { type LoaderFunctionArgs } from "react-router";

import { Avatar } from "~/components/avatar";
import { Divider } from "~/components/divider";
import {
  Dropdown,
  DropdownButton,
  DropdownDivider,
  DropdownItem,
  DropdownLabel,
  DropdownMenu,
} from "~/components/dropdown";
import { Heading } from "~/components/heading";
import { Link } from "~/components/link";
import {
  Navbar,
  NavbarDivider,
  NavbarItem,
  NavbarSection,
  NavbarSpacer,
} from "~/components/navbar";
import { Sidebar, SidebarBody, SidebarItem, SidebarSection } from "~/components/sidebar";
import { StackedLayout } from "~/components/stacked-layout";
import { Logo } from "~/logo";
import { getDeckListItems } from "~/models/deck.server";
import { requireUserId } from "~/session.server";
import { useIsAdmin } from "~/utils";

export function meta() {
  return [
    { title: "New React Router App" },
    { name: "description", content: "Welcome to React Router!" },
  ];
}

const navItems = [
  { label: "Home", url: "/" },
  { label: "Events", url: "/events" },
  { label: "Orders", url: "/orders" },
  { label: "Broadcasts", url: "/broadcasts" },
  { label: "Settings", url: "/settings" },
];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const userId = await requireUserId(request);
  const deckListItems = await getDeckListItems({ userId });
  return { deckListItems };
};

export default function Example() {
  const isAdmin = useIsAdmin();

  return (
    <StackedLayout
      navbar={
        <Navbar>
          <Link href="/" className="max-lg:hidden">
            <Logo className="h-6 text-zinc-950 dark:text-white forced-colors:text-[CanvasText]" />
          </Link>
          <NavbarDivider className="max-lg:hidden" />
          <NavbarSection className="max-lg:hidden">
            {navItems.map(({ label, url }) => (
              <NavbarItem key={label} href={url}>
                {label}
              </NavbarItem>
            ))}
          </NavbarSection>
          <NavbarSpacer />
          <NavbarSection>
            <NavbarItem href="/search" aria-label="Search">
              <MagnifyingGlassIcon />
            </NavbarItem>
            <NavbarItem href="/inbox" aria-label="Inbox">
              <InboxIcon />
            </NavbarItem>
            <Dropdown>
              <DropdownButton as={NavbarItem}>
                <Avatar src="/profile-photo.jpg" square />
              </DropdownButton>
              <DropdownMenu className="min-w-64" anchor="bottom end">
                <DropdownItem href="/my-profile">
                  <UserIcon />
                  <DropdownLabel>My profile</DropdownLabel>
                </DropdownItem>
                <DropdownItem href="/settings">
                  <Cog8ToothIcon />
                  <DropdownLabel>Settings</DropdownLabel>
                </DropdownItem>
                <DropdownDivider />
                <DropdownItem href="/privacy-policy">
                  <ShieldCheckIcon />
                  <DropdownLabel>Privacy policy</DropdownLabel>
                </DropdownItem>
                <DropdownItem href="/share-feedback">
                  <LightBulbIcon />
                  <DropdownLabel>Share feedback</DropdownLabel>
                </DropdownItem>
                <DropdownDivider />
                {isAdmin ? (
                  <DropdownItem href="/admin">
                    <WrenchScrewdriverIcon />
                    <DropdownLabel>Admin</DropdownLabel>
                  </DropdownItem>
                ) : null}
                {isAdmin ? <DropdownDivider /> : null}

                <DropdownItem href="/logout">
                  <ArrowRightStartOnRectangleIcon />
                  <DropdownLabel>Sign out</DropdownLabel>
                </DropdownItem>
              </DropdownMenu>
            </Dropdown>
          </NavbarSection>
        </Navbar>
      }
      sidebar={
        <Sidebar>
          <SidebarBody>
            <SidebarSection>
              {navItems.map(({ label, url }) => (
                <SidebarItem key={label} href={url}>
                  {label}
                </SidebarItem>
              ))}
              {isAdmin ? <SidebarItem href="/admin">Admin</SidebarItem> : null}
            </SidebarSection>
          </SidebarBody>
        </Sidebar>
      }
    >
      <Heading>Jump back in</Heading>
      <Divider className="mt-6" />
    </StackedLayout>
  );
}
