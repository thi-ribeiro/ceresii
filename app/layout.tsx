import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toast } from "./context/Toast/toast";
import { AuthProvider } from "./context/Auth/AuthContext";

export const metadata: Metadata = {
  title: "Ceres II",
  description: "Listagem e controle de validades*.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    title: "Ceres II",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body>
        <Toast>
          <AuthProvider>{children}</AuthProvider>
        </Toast>
      </body>
    </html>
  );
}
