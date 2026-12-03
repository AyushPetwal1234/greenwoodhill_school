import type { Metadata, Viewport } from "next";
import { plexMono } from "@/fonts-base";
import DemoSwitcher from "@/components/shared/DemoSwitcher";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Greenwood Hills School, Dehradun · Website demo", template: "%s · Greenwood Hills School" },
  description: "Design directions for the new Greenwood Hills School, Dehradun website. Local demo.",
  icons: { icon: "/brand/crest.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plexMono.variable} antialiased`}>
      <body>
        {children}
        <DemoSwitcher />
      </body>
    </html>
  );
}
