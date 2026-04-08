"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import {
  Factory,
  ChartLineUp,
  ClipboardText,
  DeviceTabletSpeaker,
  Clock,
  ArrowsLeftRight,
  FileText,
  GearSix,
} from "@phosphor-icons/react"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar"

const navItems = [
  { title: "Factory Floor", href: "/dashboard", icon: Factory },
  { title: "OEE Analytics", href: "/oee", icon: ChartLineUp },
  { title: "Work Orders", href: "/work-orders", icon: ClipboardText },
  { title: "Operator Terminal", href: "/operator", icon: DeviceTabletSpeaker },
  { title: "Downtime", href: "/downtime", icon: Clock },
  { title: "Shift Handover", href: "/handover", icon: ArrowsLeftRight },
  { title: "PLI Reports", href: "/pli-reports", icon: FileText },
]

export function AppSidebar() {
  const pathname = usePathname()

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-border px-4 py-3">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Factory size={24} weight="bold" className="text-amber-500" />
          <span className="font-bold text-lg tracking-tight">FactoryPulse</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    render={<Link href={item.href} />}
                    isActive={pathname === item.href || pathname.startsWith(item.href + "/")}
                    tooltip={item.title}
                  >
                    <item.icon size={20} />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton render={<Link href="/settings" />}>
              <GearSix size={20} />
              <span>Settings</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
