import {
  BadgeCheck,
  Gift,
  Hand,
  Heart,
  MessageCircle,
  Phone,
  RotateCcw,
  Scissors,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
  Video,
  Wallet,
} from "lucide-react";
import type { BadgeIconKey } from "@/lib/badge-icons";

const ICONS: Record<BadgeIconKey, typeof Truck> = {
  certified: BadgeCheck,
  truck: Truck,
  exchange: RotateCcw,
  video: Video,
  shield: ShieldCheck,
  gift: Gift,
  heart: Heart,
  star: Star,
  sparkles: Sparkles,
  phone: Phone,
  whatsapp: MessageCircle,
  store: Store,
  wallet: Wallet,
  scissors: Scissors,
  hand: Hand,
};

export function BadgeIcon({ icon, className }: { icon: BadgeIconKey; className?: string }) {
  const Icon = ICONS[icon] ?? BadgeCheck;
  return <Icon className={className} aria-hidden />;
}
