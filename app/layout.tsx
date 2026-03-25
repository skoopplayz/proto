import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Study Coach AI",
  description: "A guarded tutoring chatbot with voice input and spoken replies."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
