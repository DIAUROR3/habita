import { ArrowUpDown, CarFront, Check, Droplets, Flame, PawPrint, ShieldCheck, ShowerHead, Sun, Trees, WashingMachine, Wifi, Zap } from "lucide-react";

const amenityIcons = {
  "energia-electrica": Zap,
  "agua-potable": Droplets,
  "gas-domiciliario": Flame,
  alcantarillado: ShowerHead,
  internet: Wifi,
  estacionamiento: CarFront,
  seguridad: ShieldCheck,
  ascensor: ArrowUpDown,
  "areas-verdes": Trees,
  terraza: Sun,
  lavanderia: WashingMachine,
  "permite-mascotas": PawPrint,
} as const;

export function AmenityIcon({ slug }: { slug: string }) {
  const Icon = Object.hasOwn(amenityIcons, slug) ? amenityIcons[slug as keyof typeof amenityIcons] : Check;
  return <Icon size={18} strokeWidth={1.65} aria-hidden="true" />;
}
