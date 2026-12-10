import { PublicFooter } from "@/features/app-shell/ui/public-footer";
import { PublicHeader } from "@/features/app-shell/ui/public-header";
import { getCustomDomainProfile } from "@/features/page/custom-domain.functions";
import { buttonVariants } from "@foundly/ui/components/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy } from "react";

const CustomDomainProfile = lazy(() => import("./-custom-domain-profile"));

export const Route = createFileRoute("/")({
  loader: () => getCustomDomainProfile(),
  staleTime: Infinity,
  head: ({ loaderData }) =>
    loaderData === null || loaderData === undefined
      ? { links: [{ rel: "canonical", href: "https://foundly.cc/" }] }
      : {
          meta: [
            { title: loaderData.name ?? loaderData.handle },
            { name: "robots", content: "noindex" },
          ],
        },
  component: IndexPage,
});

function IndexPage() {
  const profile = Route.useLoaderData();
  return profile === null ? (
    <HomePage />
  ) : (
    <CustomDomainProfile profile={profile} />
  );
}

function HomePage() {
  return (
    <div className="flex min-h-svh flex-col">
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-12 px-4 py-4 sm:px-10">
        <PublicHeader />
        <section className="max-w-2xl space-y-3">
          <h1 className="text-xl leading-tight font-medium">
            <span className="block">A link in bio for everyone.</span>
            <span className="block text-muted-foreground">
              From creators and developers to designers, photographers, and
              businesses.
            </span>
          </h1>

          <div className="mt-4 text-base font-medium text-muted-foreground/60">
            <p>Skip the list of links.</p>
            <p>You deserve a beautiful page of your own.</p>
          </div>

          <div className="mt-6 flex flex-row items-center gap-2">
            <Link
              to="/sign-up"
              search={{ handle: undefined, redirectTo: undefined }}
              className={buttonVariants({
                size: "xl",
                variant: "outline",
                className: "rounded-full! text-base! px-5",
              })}
            >
              Create your free page
            </Link>
          </div>
        </section>
        <figure className="-mx-4 px-4 sm:-mx-24">
          <img
            className="image-outline w-full rounded-xl"
            src="https://cdn.foundly.cc/landing/wooky-profile-495e5eaf7232.jpg"
            width={1440}
            height={756}
            alt="Ozy's Foundly profile with a cat photo, GitHub activity, a link, and a map."
          />
        </figure>
        {/*<PlanComparison />*/}
        <FreePlanAvailability />

        <p className="mx-auto my-12 h-2 w-10 rounded-full bg-secondary" />
        <section
          aria-labelledby="feedback-heading"
          className="space-y-3"
        >
          <h2
            id="feedback-heading"
            className="text-lg font-medium"
          >
            Having trouble or want to share feedback?
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://discord.gg/U4NNF9hMms"
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({
                size: "xl",
                variant: "outline",
                className: "rounded-full! px-5 text-base!",
              })}
            >
              Join community
            </a>
            <a
              href="mailto:support@foundly.cc"
              className={buttonVariants({
                size: "xl",
                variant: "ghost",
                className:
                  "rounded-full! px-5 text-base! text-muted-foreground",
              })}
            >
              or email me
            </a>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

function FreePlanAvailability() {
  return (
    <section
      aria-labelledby="plan-availability-heading"
      className="space-y-4"
    >
      <h2
        id="plan-availability-heading"
        className="text-lg font-medium"
      >
        <span>Foundly is free to use.</span>
        <span className="block text-muted-foreground">
          Unlimited images, videos.
        </span>
        <span className="block text-muted-foreground">
          Clean widget with link, map, text.
        </span>
      </h2>
      <div className="text-base font-medium text-muted-foreground/60">
        <p>We're working on a paid plan.</p>
        <p>The free plan will still be available when it launches.</p>
      </div>
    </section>
  );
}

/*
function PlanComparison() {
  return (
    <section aria-labelledby="plan-heading">
      <h2
        id="plan-heading"
        className="mb-3 text-lg font-medium"
      >
        Free or Pro
      </h2>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b">
            <th
              scope="col"
              className="py-2 pr-2"
            >
              Feature
            </th>
            <th
              scope="col"
              className="py-2 pr-2"
            >
              Free
            </th>
            <th
              scope="col"
              className="py-2"
            >
              Pro
            </th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b">
            <th
              scope="row"
              className="py-2 pr-2 font-normal"
            >
              Price
            </th>
            <td className="py-2 pr-2">$0</td>
            <td className="py-2">$9 / month</td>
          </tr>
          <tr className="border-b">
            <th
              scope="row"
              className="py-2 pr-2 font-normal"
            >
              Visual profile pages
            </th>
            <td className="py-2 pr-2">1</td>
            <td className="py-2">1</td>
          </tr>
          <tr className="border-b">
            <th
              scope="row"
              className="py-2 pr-2 font-normal"
            >
              Connect your own subdomain
            </th>
            <td className="py-2 pr-2">Not included</td>
            <td className="py-2">Included</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
*/
