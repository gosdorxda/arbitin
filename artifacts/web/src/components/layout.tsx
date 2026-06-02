import { Link, useLocation } from "wouter";
import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarGroup, SidebarGroupContent, SidebarGroupLabel } from "@/components/ui/sidebar";
import { Activity, BarChart2, Server, ArrowRightLeft } from "lucide-react";

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { title: "Dashboard", href: "/", icon: Activity },
    { title: "Markets", href: "/markets", icon: BarChart2 },
    { title: "Exchanges", href: "/exchanges", icon: Server },
  ];

  return (
    <div className="min-h-screen flex w-full bg-background font-mono text-sm">
      <Sidebar className="border-r border-border">
        <SidebarHeader className="p-4 flex items-center gap-2 border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground font-bold">
            <ArrowRightLeft className="w-5 h-5" />
          </div>
          <div className="font-bold text-lg tracking-tight uppercase">LBank Arb</div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Terminal</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {navItems.map((item) => {
                  const isActive = location === item.href;
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton asChild isActive={isActive} tooltip={item.title}>
                        <Link href={item.href} className="flex items-center gap-3">
                          <item.icon className="w-4 h-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 border-b border-border bg-card flex items-center px-6 shrink-0 z-10">
          <h1 className="font-bold text-lg capitalize">
            {location === "/" ? "Dashboard" : location.slice(1)}
          </h1>
        </header>
        <div className="flex-1 overflow-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
