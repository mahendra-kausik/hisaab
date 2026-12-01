"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { QuickAddProvider } from "@/components/transactions/quick-add-provider";
import { ApiError } from "@/lib/api/client";
import { useMe } from "@/lib/queries/me";
import { WorkspaceProvider } from "@/lib/workspace";
import { BottomTabs } from "./bottom-tabs";
import { Logo, Stripe } from "./logo";
import { Sidebar } from "./sidebar";
import { WorkspaceSwitcher } from "./workspace-switcher";

/**
 * Wraps every signed-in page. The check is made here, in the browser, because the auth
 * cookies are only sent to /api paths, so Next.js never sees them on a page request.
 * `GET /me` answers 401 when there is no valid session (after one automatic refresh try).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const me = useMe();
  const [menuOpen, setMenuOpen] = useState(false);

  const signedOut = me.error instanceof ApiError && me.error.status === 401;
  useEffect(() => {
    if (signedOut) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [signedOut, router, pathname]);

  if (me.error && !signedOut) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <p>We can&apos;t reach the server.</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          It may be waking up, which can take a few minutes. Try again shortly.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={() => me.refetch()} disabled={me.isFetching} className="h-11">
            {me.isFetching ? "Trying…" : "Try again"}
          </Button>
          <Link href="/login" className={`${buttonVariants({ variant: "outline" })} h-11`}>
            Go to login
          </Link>
        </div>
      </main>
    );
  }

  if (!me.data) return <ShellSkeleton />;

  return (
    <WorkspaceProvider me={me.data}>
      {/* One quick-add dialog for the whole shell; the sidebar and pages open it. */}
      <QuickAddProvider>
        <div className="flex flex-1 flex-col md:flex-row">
          {/* Desktop: fixed 240px sidebar. */}
          <aside className="hidden w-[232px] shrink-0 border-r border-rail-border bg-rail md:block">
            <div className="sticky top-0 h-screen">
              <Sidebar me={me.data} />
            </div>
          </aside>

          {/* Phone: top bar with the workspace switcher; navigation is the bottom tab bar. */}
          <header className="bg-rail text-rail-foreground md:hidden">
            <Stripe />
            <div className="flex h-14 items-center justify-between gap-2 px-4">
              <Logo />
              <div className="max-w-[55%] min-w-0">
                <WorkspaceSwitcher />
              </div>
            </div>
          </header>

          {/* pb-24 keeps the last row clear of the 64px tab bar on phones. */}
          <main className="mx-auto w-full max-w-[1100px] min-w-0 flex-1 px-4 pt-6 pb-24 md:px-8 md:py-8">
            {children}
          </main>
        </div>

        {/* Phone: the "More" tab opens the full menu (every page, user menu, theme). */}
        <BottomTabs onMore={() => setMenuOpen(true)} />
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent
            side="right"
            className="w-72 max-w-[85vw] border-rail-border bg-rail p-0 text-rail-foreground md:hidden"
          >
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">Navigate and switch workspace</SheetDescription>
            {/* pt-11 leaves room for the sheet's own close button in the top-right corner. */}
            <div className="h-full overflow-y-auto pt-11">
              <Sidebar me={me.data} onNavigate={() => setMenuOpen(false)} />
            </div>
          </SheetContent>
        </Sheet>
      </QuickAddProvider>
    </WorkspaceProvider>
  );
}

// Skeleton while /me loads (no full-page spinner).
function ShellSkeleton() {
  return (
    <div className="flex flex-1" aria-busy="true">
      <aside className="hidden w-[232px] shrink-0 flex-col gap-3 border-r border-rail-border bg-rail p-3 md:flex">
        <Skeleton className="h-11 w-full" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-full" />
        ))}
      </aside>
      <div className="flex-1 p-6">
        <Skeleton className="h-8 w-48" />
      </div>
    </div>
  );
}
