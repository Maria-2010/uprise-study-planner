import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, useRouter, HeadContent, Scripts, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { StudyStoreProvider } from "@/lib/store";
import { AppLayout } from "@/components/app-layout";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return <div className="flex min-h-[70vh] items-center justify-center px-4"><div className="max-w-md text-center"><h1 className="font-display text-7xl font-extrabold">404</h1><h2 className="mt-4 text-xl font-semibold">This page isn’t on your schedule</h2><p className="mt-2 text-sm text-muted-foreground">The link may be old or the page may have moved.</p><Link to="/" className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Back to dashboard</Link></div></div>;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return <div className="flex min-h-[70vh] items-center justify-center px-4"><div className="max-w-md text-center"><h1 className="text-xl font-semibold">UPRISE couldn’t load this view</h1><p className="mt-2 text-sm text-muted-foreground">Your local data is still saved. Try reloading this view.</p><button onClick={() => { router.invalidate(); reset(); }} className="mt-6 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Try again</button></div></div>;
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "UPRISE · Rise Beyond Yesterday" },
      { name: "description", content: "A private, local-first student planner, study timer, and progress companion." },
      { property: "og:title", content: "UPRISE · Rise Beyond Yesterday" },
      { property: "og:description", content: "Plan deliberately. Study deeply. Rise beyond yesterday." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#6d45d8" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return <html lang="en"><head><HeadContent /></head><body>{children}<Scripts /></body></html>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return <QueryClientProvider client={queryClient}><StudyStoreProvider><AppLayout><Outlet /></AppLayout><Toaster position="top-center" richColors /></StudyStoreProvider></QueryClientProvider>;
}
