import { useEffect, useRef } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs, MetaFunction } from "react-router";
import { Form, useActionData, useSearchParams, data, redirect } from "react-router";

import { AuthLayout } from "~/components/auth-layout";
import { Button } from "~/components/button";
import { Checkbox, CheckboxField } from "~/components/checkbox";
import { ErrorMessage, Field, Label } from "~/components/fieldset";
import { Heading } from "~/components/heading";
import { Input } from "~/components/input";
import { Strong, Text, TextLink } from "~/components/text";
import { Logo } from "~/logo";
import { verifyLogin } from "~/models/user.server";
import { recordAuthEvent } from "~/request-metadata.server";
import { createUserSession, getUserId } from "~/session.server";
import { safeRedirect } from "~/utils";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const userId = await getUserId(request);
  if (userId) return redirect("/");
  return {};
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const formData = await request.formData();
  const identifier = formData.get("identifier");
  const password = formData.get("password");
  const redirectTo = safeRedirect(formData.get("redirectTo"), "/");
  const remember = formData.get("remember");
  const fields = {
    identifier: typeof identifier === "string" ? identifier : "",
  };

  if (typeof identifier !== "string" || identifier.length === 0) {
    return data(
      { fields, errors: { identifier: "Email or username is required", password: null } },
      { status: 400 },
    );
  }

  if (typeof password !== "string" || password.length === 0) {
    return data(
      { fields, errors: { identifier: null, password: "Password is required" } },
      { status: 400 },
    );
  }

  if (password.length < 8) {
    return data(
      { fields, errors: { identifier: null, password: "Password is too short" } },
      { status: 400 },
    );
  }

  const user = await verifyLogin(identifier, password);

  if (!user) {
    return data(
      { fields, errors: { identifier: "Invalid email, username, or password", password: null } },
      { status: 400 },
    );
  }

  await recordAuthEvent({ request, userId: user.id, kind: "login" });

  return createUserSession({
    redirectTo,
    remember: remember === "on" ? true : false,
    request,
    userId: user.id,
  });
};

export const meta: MetaFunction = () => [{ title: "Login" }];

export default function Login() {
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/notes";
  const actionData = useActionData<typeof action>();
  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (actionData?.errors?.identifier) {
      identifierRef.current?.focus();
    } else if (actionData?.errors?.password) {
      passwordRef.current?.focus();
    }
  }, [actionData]);

  return (
    <AuthLayout>
      <Form method="post" className="grid w-full max-w-sm grid-cols-1 gap-8">
        <Logo className="h-10" />

        <Heading>Sign in to your account</Heading>

        <Field>
          <Label>Email or Username</Label>
          <Input
            ref={identifierRef}
            autoFocus={true}
            type="text"
            name="identifier"
            defaultValue={actionData?.fields?.identifier}
            invalid={actionData?.errors?.identifier ? true : undefined}
          />
          {actionData?.errors?.identifier ? (
            <ErrorMessage>{actionData.errors.identifier}</ErrorMessage>
          ) : null}
        </Field>

        <Field>
          <Label>Password</Label>
          <Input
            ref={passwordRef}
            type="password"
            name="password"
            invalid={actionData?.errors?.password ? true : undefined}
          />
          {actionData?.errors?.password ? (
            <ErrorMessage>{actionData.errors.password}</ErrorMessage>
          ) : null}
        </Field>

        <div className="flex items-center justify-between">
          <CheckboxField>
            <Checkbox name="remember" />
            <Label>Remember me</Label>
          </CheckboxField>

          <Text>
            <TextLink href="#">
              <Strong>Forgot password?</Strong>
            </TextLink>
          </Text>
        </div>

        <input type="hidden" name="redirectTo" value={redirectTo} />

        <Button color="sky" type="submit" className="w-full">
          Login
        </Button>

        <Text>
          Don’t have an account?{" "}
          <TextLink
            href={{
              pathname: "/join",
              search: searchParams.toString(),
            }}
          >
            <Strong>Sign up</Strong>
          </TextLink>
        </Text>
      </Form>
    </AuthLayout>
  );
}
