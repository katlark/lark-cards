import { useEffect, useRef } from "react";
import { Form, Link, useActionData, useSearchParams, redirect, data } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs, MetaFunction } from "react-router";

import { AuthLayout } from "~/components/auth-layout";
import { Button } from "~/components/button";
import { Checkbox, CheckboxField } from "~/components/checkbox";
import { ErrorMessage, Field, Label } from "~/components/fieldset";
import { Heading } from "~/components/heading";
import { Input } from "~/components/input";
import { Select } from "~/components/select";
import { Strong, Text, TextLink } from "~/components/text";
import { Logo } from "~/logo";
import { createUser, getUserByEmail } from "~/models/user.server";
import { recordAuthEvent } from "~/request-metadata.server";
import { createUserSession, getUserId } from "~/session.server";
import { safeRedirect, validateEmail } from "~/utils";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const userId = await getUserId(request);
  if (userId) return redirect("/");
  return {};
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const formData = await request.formData();
  const email = formData.get("email");
  const password = formData.get("password");
  const redirectTo = safeRedirect(formData.get("redirectTo"), "/");

  if (!validateEmail(email)) {
    return data({ errors: { email: "Email is invalid", password: null } }, { status: 400 });
  }

  if (typeof password !== "string" || password.length === 0) {
    return data({ errors: { email: null, password: "Password is required" } }, { status: 400 });
  }

  if (password.length < 8) {
    return data({ errors: { email: null, password: "Password is too short" } }, { status: 400 });
  }

  const existingUser = await getUserByEmail(email);
  if (existingUser) {
    return data(
      {
        errors: {
          email: "A user already exists with this email",
          password: null,
        },
      },
      { status: 400 },
    );
  }

  const user = await createUser(email, password);
  await recordAuthEvent({ request, userId: user.id, kind: "signup" });

  return createUserSession({
    redirectTo,
    remember: false,
    request,
    userId: user.id,
  });
};

export const meta: MetaFunction = () => [{ title: "Sign Up" }];

export default function Join() {
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") ?? undefined;
  const actionData = useActionData<typeof action>();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (actionData?.errors?.email) {
      emailRef.current?.focus();
    } else if (actionData?.errors?.password) {
      passwordRef.current?.focus();
    }
  }, [actionData]);

  return (
    <AuthLayout>
      <Form method="post" className="grid w-full max-w-sm grid-cols-1 gap-8">
        <Logo className="h-6 text-zinc-950 dark:text-white forced-colors:text-[CanvasText]" />
        <Heading>Create your account</Heading>
        <Field>
          <Label>Email</Label>
          <Input
            autoFocus={true}
            invalid={actionData?.errors?.email ? true : undefined}
            ref={emailRef}
            type="email"
            name="email"
          />
          {actionData?.errors?.email ? (
            <ErrorMessage>{actionData.errors.email}</ErrorMessage>
          ) : null}
        </Field>

        <Field>
          <Label>Password</Label>
          <Input
            invalid={actionData?.errors?.password ? true : undefined}
            ref={passwordRef}
            type="password"
            name="password"
            autoComplete="new-password"
          />
          {actionData?.errors?.password ? (
            <ErrorMessage>{actionData.errors.password}</ErrorMessage>
          ) : null}
        </Field>

        <input type="hidden" name="redirectTo" value={redirectTo} />

        <Button type="submit" className="w-full">
          Create account
        </Button>

        <Text>
          Already have an account?{" "}
          <TextLink
            href={{
              pathname: "/login",
              search: searchParams.toString(),
            }}
          >
            <Strong>Sign in</Strong>
          </TextLink>
        </Text>
      </Form>
    </AuthLayout>
  );
}
