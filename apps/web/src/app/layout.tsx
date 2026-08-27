import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://powerfit.local"),
  title: {
    default: "PowerFit — Elite Performance Club",
    template: "%s · PowerFit",
  },
  description:
    "Gimnasio y club de alto rendimiento en Santa Rosa, El Oro. Entrenamiento de élite, clases de ciclismo y baloterapia. Reserva en línea.",
  openGraph: {
    title: "PowerFit — Elite Performance Club",
    description:
      "Entrenamiento de élite en Santa Rosa, El Oro. Reserva clases de ciclismo y baloterapia en línea.",
    locale: "es_EC",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
