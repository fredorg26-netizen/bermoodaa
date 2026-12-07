import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "BERMOODA | مجموعه ساخت وب‌سایت و اپلیکیشن",
  description:
    "ساخت وب‌سایت، مینی‌اپ و اپلیکیشن اندروید (APK) با طراحی مدرن، انیمیشن حرفه‌ای و پنل مدیریت اختصاصی.",
};

export const viewport: Viewport = {
  themeColor: "#07060f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
