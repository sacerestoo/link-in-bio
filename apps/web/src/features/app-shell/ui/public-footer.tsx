import AuthDialogLink from "@/lib/auth-dialog-link";
import { Link } from "@tanstack/react-router";
import { useSyncExternalStore } from "react";
import {
  isAnalyticsConsentAvailable,
  openAnalyticsPreferences,
} from "../analytics";

const footerLink =
  "transition-colors hover:text-foreground focus-visible:text-foreground";

export function PublicFooter() {
  return (
    <footer className="bg-secondary px-4 py-6 sm:px-10">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 sm:items-center">
        <a
          href="https://ko-fi.com/I3Z525CTG8"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-fit items-center gap-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground"
        >
          <img
            src="/kofi-symbol.svg"
            alt=""
            className="h-4 w-auto shrink-0"
          />
          <span>Buy me a coffee</span>
        </a>
        <ul className="m-0 flex w-full list-none flex-wrap items-center justify-center gap-x-5 gap-y-3 p-0 text-[13px] font-semimedium text-muted-foreground sm:justify-between">
          <li>
            <Link
              to="/"
              className={footerLink}
            >
              Home
            </Link>
          </li>
          <li>
            <AuthDialogLink className={footerLink}>Sign in</AuthDialogLink>
          </li>
          <li>
            <Link
              to="/privacy"
              className={footerLink}
            >
              Privacy
            </Link>
          </li>
          <li>
            <Link
              to="/terms"
              className={footerLink}
            >
              Terms
            </Link>
          </li>
          <ManageCookieItem />
          <li>
            <a
              href="mailto:support@foundly.cc"
              className={footerLink}
            >
              Contact
            </a>
          </li>
          <li>
            <Link
              to="/blog"
              className={footerLink}
            >
              Blog
            </Link>
          </li>
          <li>
            <Link
              to="/changelog"
              className={footerLink}
            >
              Changelog
            </Link>
          </li>
          <li>
            <a
              href="https://discord.gg/U4NNF9hMms"
              target="_blank"
              rel="noreferrer"
              className="relative top-px transition-colors hover:text-foreground focus-visible:text-foreground"
            >
              Community
            </a>
          </li>
        </ul>
        <p className="flex w-full flex-row items-center justify-between text-[13px] text-muted-foreground">
          © 2026
          <span>
            built by{" "}
            <a
              href="https://x.com/kinwooky"
              target="_blank"
              rel="noreferrer"
              className="text-foreground"
            >
              KINWOOKY
            </a>
          </span>
        </p>
      </div>
    </footer>
  );
}

const subscribeToHost = () => () => {};
const readServerHostAvailability = () => false;

function ManageCookieItem() {
  const available = useSyncExternalStore(
    subscribeToHost,
    isAnalyticsConsentAvailable,
    readServerHostAvailability,
  );
  if (!available) return null;

  return (
    <li>
      <button
        type="button"
        className={`cursor-pointer ${footerLink}`}
        onClick={(event) => {
          event.currentTarget.dispatchEvent(
            new Event(openAnalyticsPreferences, { bubbles: true }),
          );
        }}
      >
        Manage cookie
      </button>
    </li>
  );
}
