import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ApplyDisplay from "@/components/ApplyDisplay";
import Navbar from "@/components/Navbar";
import { GlobalNotificationToast } from "@/components/GlobalNotificationToast";
import { Suspense } from "react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Social",
  description: "Connect with your community.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ApplyDisplay />
        <Suspense fallback={null}>
          <Navbar />
          <GlobalNotificationToast />
        </Suspense>
        {children}
      </body>
    </html>
  );
}