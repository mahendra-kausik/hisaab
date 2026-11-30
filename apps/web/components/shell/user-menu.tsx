"use client";

import { useRouter } from "next/navigation";
import { CircleUser, LogOut, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLogout } from "@/lib/queries/auth";
import type { Me } from "@/lib/queries/me";
import { setTheme, useTheme, type Theme } from "@/lib/theme";

const THEMES: { value: Theme; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function UserMenu({ me, onNavigate }: { me: Me; onNavigate?: () => void }) {
  const router = useRouter();
  const logout = useLogout();
  const theme = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="h-11 w-full justify-start gap-2 px-2 text-rail-foreground hover:bg-rail-hover hover:text-rail-foreground aria-expanded:bg-rail-hover aria-expanded:text-rail-foreground dark:hover:bg-rail-hover"
          />
        }
      >
        <CircleUser className="h-5 w-5" />
        <span className="truncate">{me.name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="block truncate text-sm text-foreground">{me.name}</span>
            <span className="block truncate">{me.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Theme</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as Theme)}>
            {THEMES.map((t) => (
              <DropdownMenuRadioItem key={t.value} value={t.value} className="min-h-11">
                {t.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="min-h-11"
          onClick={() => {
            onNavigate?.(); // closes the slide-over menu on phones
            router.push("/settings");
          }}
        >
          <Settings className="h-4 w-4" />
          Profile &amp; settings
        </DropdownMenuItem>
        <DropdownMenuItem
          className="min-h-11"
          onClick={() =>
            // onSettled in useLogout clears the cache, so go to /login either way.
            logout.mutate(undefined, {
              onSettled: () => router.replace("/login"),
            })
          }
        >
          <LogOut className="h-4 w-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
