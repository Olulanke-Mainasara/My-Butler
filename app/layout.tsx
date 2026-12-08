import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AllProviders from "@/components/Providers/AllProviders";
import { ReactQueryClientProvider } from "@/components/Providers/ReactQueryClientProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Drape", template: "%s | Drape" },
  description:
    "Discover and shop independent Nigerian fashion brands, collections and events, with Butler, your AI shopping assistant.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ReactQueryClientProvider>
      <html lang="en" suppressHydrationWarning>
        <body
          suppressHydrationWarning
          className={`${geistSans.variable} ${geistMono.variable} antialiased bg-lightBackground dark:bg-darkBackground min-h-screen`}
        >
          <AllProviders>{children}</AllProviders>
        </body>
      </html>
    </ReactQueryClientProvider>
  );
}
