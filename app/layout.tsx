import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AllProviders from "@/components/Providers/AllProviders";
import { ReactQueryClientProvider } from "@/components/Providers/ReactQueryClientProvider";
import { ServiceWorker } from "@/components/ServiceWorker";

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
  // Installed to an iPhone home screen: the label under the icon, opening full screen
  appleWebApp: { capable: true, title: "Drape", statusBarStyle: "default" },
};

// Browser and installed-app chrome match the page background in each theme
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f5" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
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
          <ServiceWorker />
        </body>
      </html>
    </ReactQueryClientProvider>
  );
}
