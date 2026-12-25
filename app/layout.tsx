import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--display" });

export const metadata = {
  title: "HiveFive",
  description: "Events, projects, deadlines, and community hub",
};

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={display.variable}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
