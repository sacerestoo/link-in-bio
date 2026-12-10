import AuthDialogLink from "@/lib/auth-dialog-link";
import { openAnalyticsPreferences } from "@foundly/analytics";
import { Link } from "@tanstack/react-router";

const footerLink =
  "transition-colors hover:text-foreground focus-visible:text-foreground";

export function PublicFooter() {
  return (
    <footer className="px-4 py-20 pb-4 sm:px-10">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 sm:items-center">
        <a
          href="https://ko-fi.com/I3Z525CTG8"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-fit items-center gap-2 text-base font-medium text-primary/90 transition-colors hover:text-foreground focus-visible:text-foreground"
        >
          <img
            src="/kofi-symbol.svg"
            alt=""
            className="h-4 w-auto shrink-0"
          />
          <span>Buy me a coffee if you like it.</span>
        </a>
        <ul className="m-0 flex w-full list-none flex-wrap items-center justify-center gap-x-5 gap-y-3 p-0 text-base text-primary/90 sm:justify-center">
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
        <p className="flex w-full flex-row items-center justify-between text-base text-muted-foreground">
          © 2026
          <a
            href="https://x.com/kinwooky"
            target="_blank"
            rel="noreferrer"
            className="text-foreground"
          >
            KINWOOKY
          </a>
        </p>
      </div>
    </footer>
  );
}

function ManageCookieItem() {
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
