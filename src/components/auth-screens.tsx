"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Loader2,
  Smartphone,
  Compass,
  Globe,
  FileText,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { BrandMark, EntryBackground, EntryCard, EntryShell, GradientCtaButton } from "@/components/onboarding/entry-shell";
import { cn } from "@/lib/utils";

/* ═══ Shared content ═══ */
const FEATURE_ITEMS = [
  { icon: FileText, label: "فواتير ذكية" },
  { icon: ShieldCheck, label: "ضمان آمن" },
  { icon: Wallet, label: "دفع بالـ Pi" },
];

function FeatureChips({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center gap-2 flex-wrap", className)}>
      {FEATURE_ITEMS.map((f, i) => (
        <motion.span
          key={f.label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 + i * 0.08, duration: 0.4 }}
          className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card/60 backdrop-blur px-3 py-1.5 text-[11px] font-medium text-muted-foreground"
        >
          <f.icon className="h-3.5 w-3.5 text-primary" />
          {f.label}
        </motion.span>
      ))}
    </div>
  );
}

/* ═══ Full Page Loader — branded ═══ */
export function FullPageLoader({ message }: { message?: string }) {
  return (
    <div className="relative min-h-dvh flex flex-col items-center justify-center gap-7 overflow-hidden px-6 bg-background">
      <EntryBackground />
      <BrandMark size="lg" />
      <div className="flex items-center gap-1.5">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="w-2 h-2 rounded-full bg-primary"
            animate={{ opacity: [0.25, 1, 0.25], scale: [0.85, 1.15, 0.85] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.18, ease: "easeInOut" }}
          />
        ))}
      </div>
      {message && (
        <motion.p
          key={message}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="text-sm text-muted-foreground text-center max-w-xs leading-relaxed"
        >
          {message}
        </motion.p>
      )}
      <p className="text-[10px] text-muted-foreground/40 absolute bottom-8">Ledgererp · Pi Network</p>
    </div>
  );
}

/* ═══ Pi Browser Required — professional "how to open" guide ═══ */
const PI_OPEN_STEPS = [
  { icon: Smartphone, title: "افتح تطبيق Pi Network", desc: "من هاتفك — تأكد أنك مسجّل الدخول بحسابك" },
  { icon: Compass, title: "انتقل إلى Pi Browser", desc: "اضغط أيقونة المتصفح داخل التطبيق" },
  { icon: Globe, title: "اكتب ledgererp.online", desc: "سيُفتح Ledgererp تلقائياً بجلسة آمنة" },
];

export function PiBrowserRequired() {
  return (
    <EntryShell maxWidth="max-w-md">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <EntryCard>
          <div className="px-6 pt-9 pb-7 text-center space-y-6">
            <div className="space-y-5">
              <BrandMark size="md" className="mb-1" />
              <div>
                <h1 className="text-2xl font-black text-gradient-pi">Ledgererp</h1>
                <p className="text-sm text-muted-foreground mt-1.5">منصة التجارة والضمان الآمن على Pi Network</p>
              </div>
            </div>

            {/* Requirement alert */}
            <div className="flex items-start gap-3 rounded-2xl border border-pi-warning/30 bg-pi-warning/10 p-4 text-right">
              <AlertTriangle className="h-5 w-5 text-pi-warning shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-pi-warning">يتطلب متصفح Pi</p>
                <p className="text-xs text-muted-foreground leading-relaxed mt-1">
                  هذا التطبيق يعمل داخل Pi Browser فقط، حيث تتم المصادقة والدفع بأمان تام عبر حسابك على Pi — بدون كلمات مرور.
                </p>
              </div>
            </div>

            {/* How to open — 3 steps */}
            <div className="space-y-2.5 text-right">
              <p className="text-[11px] font-bold text-muted-foreground">كيف تفتح التطبيق؟</p>
              {PI_OPEN_STEPS.map((step, i) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.1, duration: 0.35 }}
                  className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/40 p-3"
                >
                  <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                    <step.icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold">{i + 1}. {step.title}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{step.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <FeatureChips />
          </div>
        </EntryCard>
      </motion.div>
    </EntryShell>
  );
}

/* ═══ Login Screen — hero login with Pi identity ═══ */
export function LoginScreen({
  onLogin,
  loading,
  error,
}: {
  onLogin: () => void;
  loading: boolean;
  error: string | null;
}) {
  return (
    <EntryShell maxWidth="max-w-sm">
      <div className="text-center space-y-7">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="space-y-4"
        >
          <BrandMark size="lg" />
          <div>
            <h1 className="text-3xl font-black text-gradient-pi">Ledgererp</h1>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              بوابتك إلى التجارة الآمنة على Pi Network
            </p>
          </div>
        </motion.div>

        <FeatureChips />

        {/* Error */}
        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 p-3.5 text-right"
          >
            <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
            <p className="text-xs text-destructive leading-relaxed">{error}</p>
          </motion.div>
        )}

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.45 }}
          className="space-y-3.5"
        >
          <GradientCtaButton onClick={onLogin} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                جارٍ الاتصال الآمن...
              </>
            ) : (
              <>
                <span className="grid place-items-center w-6 h-6 rounded-full bg-white/15 text-sm font-black">π</span>
                تسجيل الدخول عبر Pi
              </>
            )}
          </GradientCtaButton>
          <p className="text-[10px] text-muted-foreground/60 leading-relaxed">
            المصادقة تتم بأمان عبر Pi Network الرسمية — لا نطلب بيانات حسابك أبداً
          </p>
        </motion.div>
      </div>
    </EntryShell>
  );
}
