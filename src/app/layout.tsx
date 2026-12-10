import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "HABITA · Portal inmobiliario en Bolivia", template: "%s · HABITA" },
  description: "Explora propiedades publicadas en Bolivia y consulta sus precios en dólares y bolivianos.",
  icons: { icon: "/brand/habita.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="es-BO"><body>{children}</body></html>;
}
