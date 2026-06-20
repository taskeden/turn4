import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import NotificationsBell from "@/components/NotificationsBell";
import { initials, LOGO_URL, storageUrl } from "@/lib/turn4";
import { Crown, Flag, Home, LogOut, Search, Trophy, User, Users } from "lucide-react";
import { ReactNode } from "react";
import { Link, useLocation } from "wouter";

// Desktop nav (all 5 items)
const DESKTOP_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/feed", label: "Feed", icon: Flag },
  { href: "/drivers", label: "Drivers", icon: Trophy },
  { href: "/leaderboard", label: "Standings", icon: Crown },
  { href: "/tracks", label: "Tracks", icon: Users },
];

// Mobile bottom nav (4 primary + profile)
const MOBILE_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/feed", label: "Feed", icon: Flag },
  { href: "/drivers", label: "Drivers", icon: Trophy },
  { href: "/tracks", label: "Tracks", icon: Users },
];

function NavLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`font-display text-lg tracking-wide transition-colors ${
        active ? "text-primary" : "text-foreground/70 hover:text-foreground"
      }`}
    >
      {label}
    </Link>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, logout } = useAuth();
  const [location] = useLocation();

  return (
    <div className="min-h-screen flex flex-col pb-16 md:pb-0">
      {/* Top nav */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <img src={LOGO_URL} alt="Turn4" className="h-9 w-9" />
            <span className="font-display text-2xl tracking-wide hidden sm:block">
              TURN<span className="text-primary">4</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7">
            {DESKTOP_NAV.map((n) => (
              <NavLink key={n.href} href={n.href} label={n.label} active={location === n.href} />
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/search">
              <Button variant="ghost" size="icon" aria-label="Search">
                <Search className="h-5 w-5" />
              </Button>
            </Link>
            {isAuthenticated && <NotificationsBell />}
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="rounded-full ring-2 ring-transparent hover:ring-primary/60 transition">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={storageUrl(user?.avatarKey) ?? undefined} />
                      <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                        {initials(user?.displayName ?? user?.name)}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel className="truncate">
                    {user?.displayName ?? user?.name ?? "Racer"}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <Link href="/dashboard">
                    <DropdownMenuItem>
                      <User className="mr-2 h-4 w-4" /> My Garage
                    </DropdownMenuItem>
                  </Link>
                  <DropdownMenuItem onClick={() => logout()}>
                    <LogOut className="mr-2 h-4 w-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <a href={getLoginUrl(location === "/" ? "/dashboard" : location)}>
                <Button className="font-display tracking-wide text-base">SIGN IN</Button>
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* Footer (desktop) */}
      <footer className="hidden md:block border-t border-border mt-12">
        <div className="container py-8 flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <img src={LOGO_URL} alt="" className="h-6 w-6" />
            <span className="font-display text-base tracking-wide text-foreground">
              TURN<span className="text-primary">4</span>
            </span>
            <span className="ml-3">Grassroots Racing Lives Here.</span>
          </div>
          <span>© {new Date().getFullYear()} Turn4</span>
        </div>
      </footer>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-border bg-background/95 backdrop-blur-md">
        <div className="grid grid-cols-5 h-16">
          {MOBILE_NAV.map((n) => {
            const active = location === n.href;
            const Icon = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  active ? "text-primary" : "text-foreground/60"
                }`}
              >
                <Icon className="h-5 w-5" />
                {n.label}
              </Link>
            );
          })}
          <Link
            href={isAuthenticated ? "/dashboard" : "/search"}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-foreground/60"
          >
            <User className="h-5 w-5" />
            {isAuthenticated ? "Garage" : "More"}
          </Link>
        </div>
      </nav>
    </div>
  );
}
