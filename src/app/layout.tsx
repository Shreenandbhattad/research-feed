import type { Metadata, Viewport } from "next";
import { Inter, Pixelify_Sans } from "next/font/google";
import { AccountSync } from "@/components/account/AccountSync";
import { WelcomeIntro } from "@/components/WelcomeIntro";
import "./globals.css";

const ui = Inter({ subsets: ["latin"], variable: "--font-ui" });
const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--font-pix" });

export const metadata: Metadata = {
  title: { default: "Citetheory", template: "%s | Citetheory" },
  description: "A source-linked feed for research papers, articles and the stories you follow.",
  applicationName: "Citetheory",
  appleWebApp: { capable: true, title: "Citetheory", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#2aa5c7",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${ui.variable} ${pixel.variable}`}>
      <body className="font-sans antialiased">
        <AccountSync />
        <WelcomeIntro />
        {children}
      </body>
    </html>
  );
}
