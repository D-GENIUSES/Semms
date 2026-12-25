import { BookOpen, House, UserRound, Zap, type LucideProps } from "lucide-react";
import { cn } from "@/lib/utils";

type NavIconProps = LucideProps & { className?: string };

export function NavHomeIcon({ className, ...props }: NavIconProps) {
  return <House size={24} strokeWidth={1.8} aria-hidden {...props} className={cn("shrink-0", className)} />;
}

export function NavStudyIcon({ className, ...props }: NavIconProps) {
  return <BookOpen size={24} strokeWidth={1.8} aria-hidden {...props} className={cn("shrink-0", className)} />;
}

export function NavBattlesIcon({ className, ...props }: NavIconProps) {
  return <Zap size={24} strokeWidth={1.8} aria-hidden {...props} className={cn("shrink-0", className)} />;
}

export function NavProfileIcon({ className, ...props }: NavIconProps) {
  return <UserRound size={24} strokeWidth={1.8} aria-hidden {...props} className={cn("shrink-0", className)} />;
}
