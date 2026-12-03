import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "What Would Lee Kuan Yew Do? | Archival RAG Dialogue",
  description:
    "A Retrieval-Augmented Generation (RAG) chatbot and automated evaluation suite grounded in Lee Kuan Yew's documented speeches, memoirs, and pragmatic statecraft.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F6F3EC] text-[#18222F] font-sans selection:bg-[#9B1C1C]/15 selection:text-[#0F1E2E]">
        {children}
      </body>
    </html>
  );
}
