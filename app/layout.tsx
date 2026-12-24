import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--display" });
export const metadata = { title: "HiveFive" };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={display.variable}><body>{children}</body></html>;
}
