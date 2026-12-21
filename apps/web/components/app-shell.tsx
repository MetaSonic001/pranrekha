"use client";

import {
  Activity,
  Ambulance,
  BarChart3,
  Building2,
  ChevronsUpDown,
  ExternalLink,
  LogOut,
  Map as MapIcon,
  Moon,
  Radio,
  Search,
  ShieldCheck,
  Siren,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut } from "@/components/ui/command";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import type { Role } from "@/lib/api";
import { useAuth, useRequireRole } from "@/lib/auth";
import { initials, ROLE_LABEL } from "@/lib/format";
import { useAreaTheme, type Area } from "@/lib/theme";
import { Kbd, LogoMark } from "./pr";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  roles: Role[];
  hint: string;
}

const NAV: NavItem[] = [
  { href: "/control", label: "Control room", icon: Radio, roles: ["operator"], hint: "Live incidents, dispatch approval, voice takeover" },
  { href: "/hospital", label: "Hospital ED", icon: Building2, roles: ["hospital", "operator"], hint: "Incoming requests, pre-arrival vitals, capacity" },
  { href: "/crew", label: "Ambulance crew", icon: Ambulance, roles: ["ambulance_crew"], hint: "Current job, status, vitals" },
  { href: "/planning", label: "Readiness planning", icon: MapIcon, roles: ["planner", "operator"], hint: "Coverage, black spots, base optimisation" },
  { href: "/analytics", label: "Analytics", icon: BarChart3, roles: ["planner", "operator"], hint: "Response intervals vs NAS 2026 benchmarks" },
];

const PUBLIC_LINKS = [
  { href: "/sos", label: "Public SOS page", icon: Siren },
  { href: "/", label: "About PranRekha", icon: Activity },
];

export function AppShell({
  roles,
  area,
  title,
  actions,
  children,
  commands,
}: {
  roles: Role[];
  area: Area;
  title: React.ReactNode;
  actions?: React.ReactNode;
  children: (user: NonNullable<ReturnType<typeof useRequireRole>>) => React.ReactNode;
  commands?: { group: string; items: { label: string; hint?: string; shortcut?: string; run: () => void }[] }[];
}) {
  const user = useRequireRole(roles);
  const { theme, toggle } = useAreaTheme(area);
  const { logout } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!user)
    return (
      <div className="flex h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        <LogoMark className="mr-3 animate-pulse" /> Checking your sign-in…
      </div>
    );

  const nav = NAV.filter((n) => user.role === "admin" || n.roles.includes(user.role));
  const scope = user.role === "hospital" ? "Your hospital only" : user.role === "ambulance_crew" ? "Your unit only" : user.role === "planner" ? "Read-only planning" : "All Ganjam incidents";

  return (
    <SidebarProvider defaultOpen={area === "public"} className="h-svh">
      <Sidebar collapsible="icon" variant="sidebar">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild>
                <Link href="/">
                  <LogoMark size={30} className="shrink-0" />
                  <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-semibold">PranRekha</span>
                    <span className="truncate text-[11px] text-muted-foreground">Ganjam pilot · PoC</span>
                  </div>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspaces</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {nav.map((n) => (
                  <SidebarMenuItem key={n.href}>
                    <SidebarMenuButton asChild isActive={path.startsWith(n.href)} tooltip={n.label}>
                      <Link href={n.href}>
                        <n.icon />
                        <span>{n.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Public</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {PUBLIC_LINKS.map((n) => (
                  <SidebarMenuItem key={n.href}>
                    <SidebarMenuButton asChild tooltip={n.label}>
                      <Link href={n.href} target="_blank">
                        <n.icon />
                        <span>{n.label}</span>
                        <ExternalLink className="ml-auto opacity-50" />
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup className="mt-auto group-data-[collapsible=icon]:hidden">
            <div className="rounded-lg border border-dashed border-sidebar-border p-2.5 text-[11px] leading-relaxed text-muted-foreground">
              <div className="mb-1 flex items-center gap-1.5 font-medium text-sidebar-foreground">
                <ShieldCheck size={13} className="text-ok" /> {scope}
              </div>
              Proof of concept: fleet, capacity and agency replies are <b>simulated</b>; facilities and roads are real OpenStreetMap data.
            </div>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent">
                    <Avatar className="h-8 w-8 rounded-lg">
                      <AvatarFallback className="rounded-lg bg-primary/15 text-[11px] font-semibold text-primary">{initials(user.name)}</AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-medium">{user.name}</span>
                      <span className="truncate text-[11px] text-muted-foreground">{ROLE_LABEL[user.role]}</span>
                    </div>
                    <ChevronsUpDown className="ml-auto size-4" />
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" align="start" className="w-60">
                  <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Signed in as {user.sub}</DropdownMenuLabel>
                  <DropdownMenuItem onClick={toggle}>
                    {theme === "dark" ? <Sun /> : <Moon />} {theme === "dark" ? "Light theme" : "Dark theme"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} variant="destructive">
                    <LogOut /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset className="min-w-0 overflow-hidden">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
          <div className="min-w-0 flex-1 truncate text-sm font-medium">{title}</div>
          {actions}
          <Button variant="outline" size="sm" className="hidden h-8 gap-2 text-muted-foreground md:inline-flex" onClick={() => setOpen(true)}>
            <Search className="size-3.5" /> Search <Kbd>Ctrl K</Kbd>
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggle} aria-label="Toggle theme">
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
        </header>
        <div className="min-h-0 flex-1 overflow-hidden">{children(user)}</div>
      </SidebarInset>
      <CommandDialog open={open} onOpenChange={setOpen} title="Command palette" description="Jump to a workspace or run an action">
        <CommandInput placeholder="Type a command or search…" />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          {commands?.map((g) => (
            <CommandGroup key={g.group} heading={g.group}>
              {g.items.map((c) => (
                <CommandItem
                  key={c.label}
                  value={`${c.label} ${c.hint ?? ""}`}
                  onSelect={() => {
                    setOpen(false);
                    c.run();
                  }}
                >
                  <span className="truncate">{c.label}</span>
                  {c.hint && <span className="ml-2 truncate text-xs text-muted-foreground">{c.hint}</span>}
                  {c.shortcut && <CommandShortcut>{c.shortcut}</CommandShortcut>}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
          <CommandSeparator />
          <CommandGroup heading="Go to">
            {nav.map((n) => (
              <CommandItem key={n.href} value={`${n.label} ${n.hint}`} onSelect={() => (setOpen(false), router.push(n.href))}>
                <n.icon /> {n.label}
                <span className="ml-2 truncate text-xs text-muted-foreground">{n.hint}</span>
              </CommandItem>
            ))}
            <CommandItem value="theme toggle dark light" onSelect={() => (setOpen(false), toggle())}>
              {theme === "dark" ? <Sun /> : <Moon />} Toggle theme
            </CommandItem>
            <CommandItem value="sign out logout" onSelect={() => (setOpen(false), logout())}>
              <LogOut /> Sign out
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </SidebarProvider>
  );
}
