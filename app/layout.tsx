import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { AppShell } from "@/components/app-shell";
import { Providers } from "@/components/providers";
import { getProvider } from "@/lib/data";
import type { NavToken } from "@/lib/nav";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

function loadCatalog(): NavToken[] {
  try {
    return getProvider().list().map((snapshot) => ({
      mint: snapshot.mint,
      symbol: snapshot.token.symbol,
      name: snapshot.token.name,
      image: snapshot.token.image,
    }));
  } catch {
    return [];
  }
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Argos",
    template: "%s · Argos",
  },
  description:
    "Paste a Solana mint. Argos says, in plain words, whether the wallets are linked, the authorities are dead, and the chart fell off a cliff.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="h-full overflow-hidden bg-background text-foreground">
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var r=document.documentElement;var t=new URLSearchParams(location.search).get('tab');if(t==='bundles'||t==='chart'||t==='holders'||t==='story'||t==='overview')r.dataset.tab=t;else if(location.pathname.indexOf('/t/')===0)r.dataset.tab='overview';r.dataset.mod=/Mac|iPhone|iPad/.test(navigator.platform)?'apple':'other'}catch(e){}",
          }}
        />
        <a href="#content" className="skip-link">
          Skip to content
        </a>
        <Providers>
          <AppShell catalog={loadCatalog()}>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
