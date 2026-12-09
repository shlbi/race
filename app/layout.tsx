/* Provide the document shell, shared styles and page metadata. */
import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "WorldEndurance · Race calendar",
  description: "Discover, compare and save endurance races around the world.",
};
/** Wrap routed pages in the document that owns the global styles and metadata. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
