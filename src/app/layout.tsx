import type { Metadata } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Akash Medicals, Gorakhpur — Care, closer to home.",
  description:
    "Check medicine availability before you visit Akash Medicals, Betiahata, Shastri Chowk Road, Gorakhpur. Call +91 79056 40340.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${geistMono.variable}`}>
      <body className="min-h-screen antialiased selection:bg-[#cdeee1] selection:text-[#032c24]">
        {children}
      </body>
    </html>
  );
}
