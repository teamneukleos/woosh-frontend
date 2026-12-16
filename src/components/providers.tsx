import { ThemeProvider } from "next-themes";
import { SessionProvider } from "next-auth/react";
import { PosthogIdentify } from "@/components/analytics/posthog-identify";
import { ToastProvider } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      storageKey="woosh-theme"
      disableTransitionOnChange
    >
      <SessionProvider refetchOnWindowFocus={false} refetchInterval={0}>
        <PosthogIdentify />
        <TooltipProvider delayDuration={200}>
          <ToastProvider>{children}</ToastProvider>
        </TooltipProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
