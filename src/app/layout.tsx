import type { Metadata } from "next";
import { Archivo, Barlow_Condensed, Chivo_Mono } from "next/font/google";
import Header from "@/components/Header";
import { SseProvider } from "@/lib/sse";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const chivoMono = Chivo_Mono({
  variable: "--font-chivo-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "World Cup Scoreboard",
  description:
    "Live knockout-stage scores, bracket, schedule, teams and squads.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${barlowCondensed.variable} ${chivoMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <SseProvider>
          {/* 28px of side padding costs 56px of a 320px screen — too much there. */}
          <div className="mx-auto max-w-[1100px] px-4 pt-[22px] pb-[90px] sm:px-7">
            <Header />
            {children}
          </div>
        </SseProvider>
      </body>
    </html>
  );
}
