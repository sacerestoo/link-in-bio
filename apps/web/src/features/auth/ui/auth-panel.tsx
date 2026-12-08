"use client";

import type { AuthMode, AuthRouteChangeHandler } from "@/lib/auth-types";
import { socialProviders, type SocialProvider } from "@/features/auth/auth";
import EmailOtpForm from "@/features/auth/ui/email-otp-form";
import EmailOtpVerificationForm from "@/features/auth/ui/email-otp-verification-form";
import HandleForm from "@/features/auth/ui/handle-form";
import StagingTestLoginButton from "@/features/auth/ui/staging-test-login-button";
import { Button } from "@foundly/ui/components/button";
import { Link } from "@tanstack/react-router";
import { Activity, type ReactNode } from "react";

function SignUpLink({
  mode,
  redirectTo,
  onAuthRouteChange,
}: Readonly<{
  mode: AuthMode;
  redirectTo: string | undefined;
  onAuthRouteChange: AuthRouteChangeHandler | undefined;
}>): ReactNode {
  const isSignUp = mode === "sign-up";
  const to = isSignUp ? "/sign-in" : "/sign-up";
  const nextMode = isSignUp ? "sign-in" : "sign-up";

  return (
    <p className="mt-2 p-3 pb-5 text-center text-xs text-muted-foreground">
      {isSignUp ? "Already have an account? " : "Don't have an account? "}
      <Link
        className="text-brand underline-offset-2 hover:underline"
        to={to}
        search={{ redirectTo }}
        preload={false}
        onClick={(event) => {
          if (
            onAuthRouteChange === undefined ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) {
            return;
          }
          event.preventDefault();
          onAuthRouteChange(nextMode);
        }}
      >
        {isSignUp ? "Sign in" : "Register"}
      </Link>
    </p>
  );
}

function SocialProviderButtons({
  pendingProvider,
  onSignIn,
}: Readonly<{
  pendingProvider: SocialProvider | undefined;
  onSignIn: (provider: SocialProvider) => void;
}>): ReactNode {
  return (
    <div className="grid grid-cols-3 gap-1">
      {socialProviders.map((provider) => (
        <Button
          key={provider.id}
          aria-label={provider.label}
          className="w-full rounded-md font-normal"
          disabled={pendingProvider !== undefined}
          pending={pendingProvider === provider.id}
          onClick={() => {
            onSignIn(provider.id);
          }}
          type="button"
          variant="outline"
          size="lg"
        >
          <img
            alt=""
            height={16}
            src={provider.icon}
            width={16}
          />
          {provider.label}
        </Button>
      ))}
    </div>
  );
}

function AuthFeedback({
  mode,
  errorMessage,
  redirectTo,
  onAuthRouteChange,
}: Readonly<{
  mode: AuthMode;
  errorMessage: string | undefined;
  redirectTo: string | undefined;
  onAuthRouteChange: AuthRouteChangeHandler | undefined;
}>): ReactNode {
  return (
    <>
      {errorMessage === undefined ? null : (
        <p
          className="mt-3 text-center text-xs text-destructive"
          role="alert"
        >
          {errorMessage}
        </p>
      )}
      <SignUpLink
        mode={mode}
        onAuthRouteChange={onAuthRouteChange}
        redirectTo={redirectTo}
      />
    </>
  );
}

function AuthHeading({
  title,
  description,
}: Readonly<{ title: string; description: string }>): ReactNode {
  return (
    <header className="mb-4 space-y-1 text-center">
      <h1 className="text-base font-medium tracking-tight">{title}</h1>
      <p className="text-[13px] text-muted-foreground">{description}</p>
    </header>
  );
}

type AuthPanelProps = Readonly<{
  mode: AuthMode;
  onAuthRouteChange?: AuthRouteChangeHandler;
  initialHandle: string | undefined;
  redirectTo: string | undefined;
  confirmedHandle: string | undefined;
  pendingProvider: SocialProvider | undefined;
  errorMessage: string | undefined;
  emailOtp: string | undefined;
  onOtpSent: (email: string) => void;
  onUseDifferentEmail: () => void;
  onConfirmed: (handle: string) => void;
  onInvalidInitialHandle: () => void;
  onSignIn: (provider: SocialProvider) => void;
}>;

type AuthStartStageProps = Omit<
  AuthPanelProps,
  "emailOtp" | "onUseDifferentEmail"
>;

function AuthStartStage({
  mode,
  onAuthRouteChange,
  initialHandle,
  redirectTo,
  confirmedHandle,
  pendingProvider,
  errorMessage,
  onOtpSent,
  onConfirmed,
  onInvalidInitialHandle,
  onSignIn,
}: AuthStartStageProps): ReactNode {
  const isChoosingHandle = mode === "sign-up" && confirmedHandle === undefined;
  const title = isChoosingHandle
    ? "Choose your handle"
    : mode === "sign-up"
      ? "Create your account"
      : "Sign in to Foundly";
  const description =
    mode === "sign-up"
      ? "Customize your page. Everything you need is here."
      : "Good to see you again.";

  return (
    <section className="rounded-2xl bg-background">
      <AuthHeading
        title={title}
        description={description}
      />
      {isChoosingHandle ? (
        <HandleForm
          initialHandle={initialHandle}
          onConfirmed={onConfirmed}
          onInvalidInitialHandle={onInvalidInitialHandle}
        />
      ) : (
        <div className="mx-6 flex flex-col gap-4">
          <EmailOtpForm onOtpSent={onOtpSent} />

          <div className="flex items-center gap-3">
            <div className="h-[0.5px] flex-1 bg-border" />
            <p className="text-[13px] text-muted-foreground/40">or</p>
            <div className="h-[0.5px] flex-1 bg-border" />
          </div>

          <SocialProviderButtons
            onSignIn={onSignIn}
            pendingProvider={pendingProvider}
          />
          <StagingTestLoginButton
            mode={mode}
            redirectTo={redirectTo}
          />
        </div>
      )}
      <AuthFeedback
        errorMessage={errorMessage}
        mode={mode}
        onAuthRouteChange={onAuthRouteChange}
        redirectTo={redirectTo}
      />
    </section>
  );
}

export default function AuthPanel(props: AuthPanelProps): ReactNode {
  const {
    mode,
    onAuthRouteChange,
    emailOtp,
    initialHandle,
    redirectTo,
    confirmedHandle,
    pendingProvider,
    errorMessage,
    onOtpSent,
    onUseDifferentEmail,
    onConfirmed,
    onInvalidInitialHandle,
    onSignIn,
  } = props;

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="mb-0 flex justify-center p-4 pb-2">
        <svg
          aria-label="Foundly"
          className="size-12"
          color="#000000"
          fill="currentColor"
          height={64}
          role="img"
          viewBox="0 0 256 256"
          width={64}
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M37 31h80q6 0 6 6a92 92 0 0 1 -86 86q-6 0-6-6V37q0-6 6-6z" />
          <path
            d="M37 31h80q6 0 6 6a92 92 0 0 1 -86 86q-6 0-6-6V37q0-6 6-6z"
            transform="translate(0 256) scale(1 -1)"
          />
          <path d="M139 31h80q6 0 6 6v182q0 6-6 6h-80q-6 0-6-6V37q0-6 6-6z" />
        </svg>
      </div>
      <Activity mode={emailOtp === undefined ? "visible" : "hidden"}>
        <AuthStartStage
          confirmedHandle={confirmedHandle}
          errorMessage={errorMessage}
          initialHandle={initialHandle}
          mode={mode}
          onAuthRouteChange={onAuthRouteChange}
          onConfirmed={onConfirmed}
          onInvalidInitialHandle={onInvalidInitialHandle}
          onOtpSent={onOtpSent}
          onSignIn={onSignIn}
          pendingProvider={pendingProvider}
          redirectTo={redirectTo}
        />
      </Activity>
      <Activity mode={emailOtp === undefined ? "hidden" : "visible"}>
        {emailOtp === undefined ? null : (
          <EmailOtpVerificationForm
            email={emailOtp}
            handle={mode === "sign-up" ? confirmedHandle : undefined}
            onUseDifferentEmail={onUseDifferentEmail}
            redirectTo={redirectTo}
          />
        )}
      </Activity>
    </div>
  );
}
