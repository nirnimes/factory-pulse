import { TooltipProvider } from "@/components/ui/tooltip"

export default function OperatorLayout({ children }: { children: React.ReactNode }) {
  return <TooltipProvider>{children}</TooltipProvider>
}
