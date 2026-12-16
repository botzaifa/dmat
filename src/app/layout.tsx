import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getSiteUrl, SITE_NAME } from "@/lib/seo/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "dMAT Practice — Digital Master Test Preparation & Mock Exams",
    template: "%s · dMAT Practice",
  },
  description:
    "Free, distraction-free dMAT (Digital Master Test) preparation platform with programmatically generated Figure Sequences, Mathematical Equations, Latin Squares, timed drills, and a 90-minute Core Module mock examination.",
  applicationName: SITE_NAME,
  keywords: [
    "dMAT preparation",
    "dMAT practice questions",
    "Digital Master Test",
    "dMAT Figure Sequences",
    "dMAT Latin Squares",
    "dMAT Mathematical Equations",
    "dMAT Core Module mock exam",
    "dMAT General Academic Module",
  ],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    title: "dMAT Practice — Digital Master Test Preparation & Mock Exams",
    description:
      "Practise dMAT Core Module sections—Figure Sequences, Mathematical Equations, and Latin Squares—untimed, timed, or in a 90-minute mock examination.",
  },
  twitter: {
    card: "summary_large_image",
    title: "dMAT Practice — Digital Master Test Preparation",
    description:
      "Programmatically generated dMAT practice questions and a 90-minute Core Module mock examination.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
    },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-accent-soft selection:text-accent">
        <Header />
        <main className="flex-1 flex flex-col">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
