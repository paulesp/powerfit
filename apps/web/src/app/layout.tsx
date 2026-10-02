import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Cursor } from "@/components/cursor";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Serif cursiva para el acento de los titulares (estilo editorial).
const serif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: "400",
  style: "italic",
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

// Si la intro ya se vio en esta sesión, la ocultamos antes del primer pintado.
const introGuard = `try{if(sessionStorage.getItem('pf-intro'))document.documentElement.classList.add('intro-done')}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${serif.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: introGuard }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
        <Cursor />
      </body>
    </html>
  );
}
