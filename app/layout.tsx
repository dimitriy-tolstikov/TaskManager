import type { Metadata } from "next";
import { JetBrains_Mono, Onest } from "next/font/google";

import { PortalBarLoader } from "@/components/layout/PortalBarLoader";
import { ThemeInitScript } from "@/components/theme/ThemeInitScript";

import "./globals.css";

// Onest/JetBrains Mono are bundled with Cyrillic subsets: the UI is Russian.
const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "Task Manager",
  description: "Учёт задач по направлениям жизни",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ru"
      suppressHydrationWarning
      className={`${onest.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <ThemeInitScript />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {/* Портал-бар грузим после маунта: скрипт в head ломает гидратацию Next (ошибка #418,
            React сносит узлы бара). Сам бар — канонический portal-bar.js на portal.* */}
        <PortalBarLoader />
        {children}
      </body>
    </html>
  );
}
