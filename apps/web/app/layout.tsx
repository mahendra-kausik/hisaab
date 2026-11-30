import type { Metadata, Viewport } from "next";
import { Archivo, Caveat_Brush, Courier_Prime } from "next/font/google";
import { Providers } from "@/components/providers";
import { THEME_INIT_SCRIPT } from "@/lib/theme-init";
import "./globals.css";

// Archivo is the UI face. Caveat Brush is the hand-lettered display face (headings only).
// Courier Prime is the "ledger" face for the Home Side lists and the tape counter.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
});

const caveatBrush = Caveat_Brush({
  variable: "--font-caveat",
  weight: "400",
  subsets: ["latin", "latin-ext"],
});

const courierPrime = Courier_Prime({
  variable: "--font-courier",
  weight: ["400", "700"],
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Hisaab",
  description: "Track expenses, income, and who owes what.",
  appleWebApp: { title: "Hisaab", capable: true },
};

// Browser/title-bar color follows the page background in each mode.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ECEEF1" },
    { media: "(prefers-color-scheme: dark)", color: "#14161A" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the theme script adds a class to <html> before React loads.
    <html
      lang="en"
      suppressHydrationWarning
      className={`${archivo.variable} ${caveatBrush.variable} ${courierPrime.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
