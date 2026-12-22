import "./globals.css";
import type { Metadata } from "next";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider } from "@/context/AuthContext";

export const metadata: Metadata = {
  title: "Nexus AI — Personal Intelligence Operating System",
  description: "Your Personal Intelligence. One Connected Workspace.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-canvas text-slate-100 antialiased selection:bg-cyan-500 selection:text-slate-950">
        <script dangerouslySetInnerHTML={{__html: "try{document.documentElement.classList.toggle('dark',localStorage.getItem('nexus_theme')==='dark')}catch{}"}} />
        <ThemeProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

