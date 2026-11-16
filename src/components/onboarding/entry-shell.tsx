"use client";

import React from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Lock, BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/* ════════════════════════════════════════════════════════════════════════════
   ENTRY SHELL — Shared design system for all first-touch screens
   (Loader / Pi-Browser gate / Login / Store onboarding)
   Brand: Pi Network purple (var(--primary)) + gold accent (pi-gold)
   ════════════════════════════════════════════════════════════════════════════ */

/* ─── Animated brand background ──────────────────────────────────────────── */
export function EntryBackground() {
  return (
    <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden bg-background">
      {/* Base brand wash */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(130% 80% at 50% -10%, oklch(0.55 0.25 295 / 0.13) 0%, transparent 55%), radial-gradient(90% 70% at 88% 105%, oklch(0.80 0.16 85 / 0.09) 0%, transparent 55%)",
        }}
      />
      {/* Glow orbs */}
      <div
        className="absolute -top-28 -right-24 w-80 h-80 rounded-full blur-3xl opacity-20 animate-pulse"
        style={{ background: "var(--primary)", animationDuration: "6s" }}
      />
      <div
        className="absolute -bottom-36 -left-28 w-96 h-96 rounded-full blur-3xl opacity-[0.13] animate-pulse"
        style={{ background: "oklch(0.80 0.16 85)", animationDuration: "8s", animationDelay: "1.6s" }}
      />
      <div
        className="absolute top-[44%] left-1/2 -translate-x-1/2 w-72 h-72 rounded-full blur-3xl opacity-10 animate-pulse"
        style={{ background: "var(--primary)", animationDuration: "7s", animationDelay: "3s" }}
      />
      {/* Grid pattern — fades out toward edges */}
      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(var(--primary) 1px, transparent 1px), linear-gradient(90deg, var(--primary) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(75% 65% at 50% 38%, black 0%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(75% 65% at 50% 38%, black 0%, transparent 100%)",
        }}
      />
    </div>
  );
}

/* ─── Brand mark (logo tile + pulsing rings + gold π badge) ──────────────── */
const BRAND_MARK_SIZES = {
  sm: { box: "w-12 h-12 rounded-xl", icon: "w-6 h-6", pi: "w-4 h-4 text-[9px]", showPi: false, ring1: "-4px", ring2: "-2px" },
  md: { box: "w-16 h-16 rounded-2xl", icon: "w-8 h-8", pi: "w-5 h-5 text-[11px]", showPi: true, ring1: "-7px", ring2: "-4px" },
  lg: { box: "w-24 h-24 rounded-[1.6rem]", icon: "w-11 h-11", pi: "w-7 h-7 text-sm", showPi: true, ring1: "-12px", ring2: "-7px" },
} as const;

export function BrandMark({
  size = "lg",
  rings = true,
  className,
}: {
  size?: keyof typeof BRAND_MARK_SIZES;
  rings?: boolean;
  className?: string;
}) {
  const s = BRAND_MARK_SIZES[size];
  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      {rings && size !== "sm" && (
        <>
          <motion.div
            className="absolute rounded-3xl border-2 border-primary/25"
            style={{ inset: s.ring1 }}
            initial={{ opacity: 0.5, scale: 1 }}
            animate={{ opacity: 0, scale: 1.35 }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
          />
          <motion.div
            className="absolute rounded-3xl border border-primary/20"
            style={{ inset: s.ring2 }}
            initial={{ opacity: 0.4, scale: 1 }}
            animate={{ opacity: 0, scale: 1.22 }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut", delay: 0.7 }}
          />
        </>
      )}
      <motion.div
        className={cn(s.box, "flex items-center justify-center relative")}
        style={{
          background: "linear-gradient(135deg, var(--primary), oklch(0.42 0.20 280))",
          boxShadow: "0 10px 40px oklch(0.55 0.25 295 / 30%)",
        }}
        initial={{ scale: 0.5, opacity: 0, rotate: -8 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 16 }}
      >
        <ShieldCheck className={cn(s.icon, "text-white")} strokeWidth={1.9} />
        {s.showPi && (
          <span
            className={cn(
              s.pi,
              "absolute -top-1.5 -left-1.5 rounded-full bg-pi-gold text-white font-black flex items-center justify-center shadow-md border-2 border-background"
            )}
          >
            π
          </span>
        )}
      </motion.div>
    </div>
  );
}

/* ─── Glass entry card ───────────────────────────────────────────────────── */
export function EntryCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-border/70 bg-card/80 backdrop-blur-xl shadow-2xl shadow-primary/10 overflow-hidden",
        className
      )}
    >
      {children}
    </div>
  );
}

/* ─── Trust footer row ───────────────────────────────────────────────────── */
const TRUST_ITEMS = [
  { icon: Lock, label: "مشفّر بالكامل" },
  { icon: BadgeCheck, label: "مصادقة Pi الرسمية" },
  { icon: ShieldCheck, label: "ضمان المعاملات" },
];

export function TrustRow() {
  return (
    <div className="flex flex-col items-center gap-1.5 px-4 text-center">
      <div className="flex items-center justify-center gap-2.5 text-[10px] text-muted-foreground/70 flex-wrap">
        {TRUST_ITEMS.map((item, i) => (
          <React.Fragment key={item.label}>
            {i > 0 && <span className="w-1 h-1 rounded-full bg-muted-foreground/40 shrink-0" />}
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <item.icon className="h-3 w-3 text-primary/60" />
              <span>{item.label}</span>
            </span>
          </React.Fragment>
        ))}
      </div>
      <p className="text-[9px] text-muted-foreground/40">Ledgererp — تطبيق معتمد ضمن إيكوسيستم Pi Network</p>
    </div>
  );
}

/* ─── Full-screen entry wrapper (min-h-dvh + sticky footer + safe area) ──── */
export function EntryShell({
  children,
  maxWidth = "max-w-md",
  footer = true,
}: {
  children: React.ReactNode;
  maxWidth?: string;
  footer?: boolean;
}) {
  return (
    <div className="relative min-h-dvh flex flex-col overflow-x-clip">
      <EntryBackground />
      <main className="relative z-10 flex-1 flex items-center justify-center w-full px-4 py-8 sm:py-10">
        <div className={cn("w-full", maxWidth)}>{children}</div>
      </main>
      {footer && (
        <footer
          className="relative z-10 w-full mt-auto"
          style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
        >
          <TrustRow />
        </footer>
      )}
    </div>
  );
}

/* ─── Gradient primary CTA button ────────────────────────────────────────── */
export function GradientCtaButton({
  children,
  onClick,
  disabled,
  type = "button",
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
}) {
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "w-full rounded-2xl text-primary-foreground font-bold text-[15px] relative overflow-hidden group disabled:opacity-70 disabled:cursor-not-allowed",
        "h-12 flex items-center justify-center",
        className
      )}
      style={{
        background: "linear-gradient(135deg, var(--primary), oklch(0.45 0.20 280))",
        boxShadow: "0 6px 28px oklch(0.55 0.25 295 / 35%)",
      }}
      whileHover={disabled ? undefined : { scale: 1.02, boxShadow: "0 10px 36px oklch(0.55 0.25 295 / 45%)" }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
    >
      <span className="absolute inset-0 bg-gradient-to-l from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none" />
      <span className="relative flex items-center justify-center gap-2.5">{children}</span>
    </motion.button>
  );
}
