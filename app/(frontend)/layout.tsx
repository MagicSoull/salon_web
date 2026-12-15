import type { Metadata } from "next";
import "../components/layout/header/Header.css";
import "../components/layout/footer/Footer.css";
import "../components/home/hero/Hero.css";
import "../components/home/services/Services.css";
import "../components/home/surgery/SurgeryHighlight.css";
import "../components/home/showcase/ShowcaseSections.css";
import "../components/shared/navigation/currentPageName.css"
import "./offers/components/cards.css"
import "../globals.css";
import "../components/home/HomeLayout.css";
import "../components/shared/carousel/Carousel.css";


export const metadata: Metadata = {
  title: "Арт-Медика — медико-косметологический центр",
  description: "Медико-косметологический центр Арт-Медика в Челябинске.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
