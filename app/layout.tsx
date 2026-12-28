import "./globals.css";
import BottomNav from "@/components/BottomNav";

export const metadata = {
  title: "Fearless — Stop blowing your account",
  description: "Stop blowing your account. Start trading like a sniper.",
  manifest: "/manifest.json",
  themeColor: "#10b981",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-zinc-950 text-white min-h-screen">
        {children}
        <BottomNav />
      </body>
    </html>
  );
}