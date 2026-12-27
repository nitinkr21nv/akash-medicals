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
  title: "Akash Medicals, Gorakhpur — A new way to experience care.",
  description:
    "Explore Akash Medicals, Betiahata, Shastri Chowk Road, Gorakhpur. Check medicine availability, drug licence details, pharmacist info, and counter QR access. Demo presentation.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${geistMono.variable}`}>
      <body className="min-h-screen antialiased selection:bg-[#eaf4ff] selection:text-[#071d36]">
        {children}
      </body>
    </html>
  );
}
