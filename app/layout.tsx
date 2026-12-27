import type { Metadata } from "next";
import { JetBrains_Mono, Onest } from "next/font/google";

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
        {/* Портал-бар: канонический скрипт на portal.* (кнопка на портал, меню модулей, пользователь) */}
        <script src="https://portal.tolstik.dev/portal-bar.js?v=1" data-portal-bar defer />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">{children}</body>
    </html>
  );
}
