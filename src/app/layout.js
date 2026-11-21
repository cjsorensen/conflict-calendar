import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Joint Calendar - Synced Conflicts",
  description: "A beautifully designed joint calendar to overlay team conflicts.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <main className="container" style={{ padding: '2rem 1rem' }}>
          {children}
        </main>
      </body>
    </html>
  );
}
