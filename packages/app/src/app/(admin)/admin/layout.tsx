import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "@csa/ui/globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Admin · Cloud Solution Approval",
};

/**
 * Root layout of the BACKEND (admin) pages — shadcn/ui theme from @csa/ui.
 * Separate root layout, so frontend and backend styles never mix.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full font-[family-name:var(--font-geist-sans)]">{children}</body>
    </html>
  );
}
