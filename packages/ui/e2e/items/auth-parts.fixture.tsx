// Screens for signing in as the templates put them together. auth-parts.spec.ts uses each like a person.
import {
  Aurora,
  Avatar,
  AvatarFallback,
  Button,
  Field,
  FieldLabel,
  Form,
  Input,
  PasswordField,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";
import {
  AuthDescription,
  AuthDivider,
  AuthHeader,
  AuthIdentity,
  AuthLegal,
  AuthNotice,
  type AuthNoticeProps,
  AuthPage,
  type AuthPageProps,
  AuthPanel,
  type AuthPanelProps,
  type AuthProviderOption,
  AuthProviders,
  AuthSwitch,
  AuthTitle,
} from "../../src/components/ui/auth-parts.js";
import { SampleMark } from "../../src/components/ui/sample-logo.js";

const two: AuthProviderOption[] = [
  { id: "northpass", name: "Northpass", href: "#northpass" },
  { id: "keyring", name: "Keyring", href: "#keyring" },
];
const six: AuthProviderOption[] = [
  { id: "northpass", name: "Northpass", icon: <SampleMark mark={5} /> },
  { id: "keyring", name: "Keyring" },
  { id: "lanternid", name: "Lantern ID", icon: <SampleMark mark={13} /> },
  { id: "town", name: "Town library card" },
  { id: "guild", name: "Guild of independent bookbinders" },
  { id: "studio", name: "Studio account" },
];

function SignIn({
  page,
  panel,
  notice,
  children,
}: {
  page?: AuthPageProps;
  panel?: AuthPanelProps;
  notice?: AuthNoticeProps;
  children?: ReactNode;
}) {
  return (
    <AuthPage {...page}>
      <AuthPanel {...panel}>
        <AuthHeader>
          <SampleMark mark={3} size="lg" tone="color" />
          <AuthTitle>Sign in to Tolmere</AuthTitle>
          <AuthDescription>Your plans are where you left them.</AuthDescription>
        </AuthHeader>
        {children ?? <AuthProviders providers={two} layout="grid" />}
        <AuthDivider />
        <Form>
          <AuthNotice {...notice} />
          <Field name="email">
            <FieldLabel>Email address</FieldLabel>
            <Input type="email" autoComplete="username" />
          </Field>
          <Field name="password">
            <FieldLabel>Password</FieldLabel>
            <PasswordField autoComplete="current-password" />
          </Field>
          <Button type="submit" className="w-full">
            Sign in
          </Button>
        </Form>
      </AuthPanel>
      <AuthSwitch question="New to Tolmere?" action="Create an account" href="#sign-up" />
      <AuthLegal>
        By going on you accept the <a href="#terms">terms</a> and the{" "}
        <a href="#privacy">privacy notes</a>.
      </AuthLegal>
    </AuthPage>
  );
}

export const Basic = () => <SignIn />;

export const Start = () => (
  <SignIn
    page={{ align: "start", background: <Aurora /> }}
    panel={{ size: "md" }}
    notice={{ children: "The address and the password don’t match." }}
  />
);

export function Providers() {
  const [last, setLast] = useState("");
  return (
    <SignIn page={{ render: <div /> }} panel={{ surface: "plain", size: "lg" }}>
      <AuthProviders providers={six} lastUsed="lanternid" onProviderSelect={setLast} />
      <AuthProviders
        aria-label="In two columns"
        providers={six.slice(0, 5)}
        layout="grid"
        lastUsed="keyring"
      />
      <output>{last}</output>
    </SignIn>
  );
}

export function Identity() {
  const [says, setSays] = useState("");
  return (
    <AuthPage>
      <AuthPanel>
        <AuthHeader>
          <AuthTitle>Enter your password</AuthTitle>
        </AuthHeader>
        <Form
          onSubmit={(event) => {
            event.preventDefault();
            const sent = new FormData(event.currentTarget);
            setSays(`The password of ${sent.get("username")} is wrong.`);
          }}
        >
          <AuthNotice>{says}</AuthNotice>
          <AuthIdentity value="ada.berg@example.com" changeHref="#address" />
          <Field name="password">
            <FieldLabel>Password</FieldLabel>
            <PasswordField autoComplete="current-password" />
          </Field>
          <Button type="submit">Go on</Button>
        </Form>
      </AuthPanel>
      <AuthPanel size="md">
        <AuthNotice tone="success">The code is on its way.</AuthNotice>
        <AuthNotice tone="info">You were signed out after a day without a visit.</AuthNotice>
        <AuthIdentity
          value="wilhelmina.rautenbach-oosterhuizen@example.com"
          detail="through Northpass"
          changeLabel="Not you?"
          onSwitch={() => setSays("Another one")}
          avatar={
            <Avatar>
              <AvatarFallback>WR</AvatarFallback>
            </Avatar>
          }
        />
      </AuthPanel>
    </AuthPage>
  );
}
