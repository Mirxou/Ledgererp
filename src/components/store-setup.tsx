"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Store,
  Plus,
  Loader2,
  Link2,
  ArrowRight,
  ArrowLeft,
  Package,
  CheckCircle2,
  Globe,
  ShieldCheck,
  ShieldAlert,
  Wallet,
  Truck,
  Unlock,
  Trash2,
  Info,
  Server,
  RefreshCw,
} from "lucide-react";
import { BrandMark, EntryCard, EntryShell, GradientCtaButton } from "@/components/onboarding/entry-shell";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { StoreData } from "@/lib/types";

/* ═══ Escrow flow steps ═══ */
const ESCROW_STEPS = [
  { icon: Wallet, label: "دفع Pi" },
  { icon: ShieldCheck, label: "ضمان" },
  { icon: Package, label: "شحن" },
  { icon: Truck, label: "تسليم" },
  { icon: Unlock, label: "إطلاق الأموال" },
];

/* ═══ Store Setup — Two Paths (create / connect) + recovery ═══ */
export function StoreSetup({
  onCreate,
  onConnect,
  loading,
  username,
  existingStores,
  onSelectStore,
  storesState,
  onRetryStores,
}: {
  onCreate: (name: string, desc: string, avatar: string) => void;
  onConnect: (data: ConnectStoreData) => void;
  loading: boolean;
  username?: string;
  /** Stores the server already knows for THIS user — recovery path so nobody gets locked out */
  existingStores?: StoreData[];
  onSelectStore?: (store: StoreData) => void;
  /** "error" → server unreachable: block create/connect (prevents duplicates) and offer retry */
  storesState?: "loading" | "error" | "ready";
  onRetryStores?: () => void;
}) {
  const [mode, setMode] = useState<"choose" | "create" | "connect">("choose");

  const savedStores = (existingStores || []).filter(function(s) { return s && s.id && s.name; });

  if (mode === "create") {
    return <CreateStoreForm onBack={() => setMode("choose")} onCreate={onCreate} loading={loading} />;
  }

  if (mode === "connect") {
    return <ConnectStoreForm onBack={() => setMode("choose")} onConnect={onConnect} loading={loading} username={username} />;
  }

  /* ── Server unreachable: recovery screen — never a dead-end ── */
  if (storesState === "error") {
    return (
      <EntryShell maxWidth="max-w-md">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          <EntryCard>
            <div className="px-6 py-9 text-center space-y-5">
              <div className="mx-auto w-16 h-16 rounded-2xl bg-pi-warning/15 border border-pi-warning/30 flex items-center justify-center">
                <ShieldAlert className="h-8 w-8 text-pi-warning" />
              </div>
              <div>
                <h2 className="text-lg font-black">تعذر الاتصال بالسيرفر</h2>
                <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                  بيانات متجرك محفوظة بأمان على السيرفر السحابي — لم يُفقد شيء.
                  تحقق من اتصالك بالإنترنت ثم أعد المحاولة للدخول إلى متجرك تلقائياً.
                </p>
              </div>
              <Button
                onClick={onRetryStores}
                className="w-full h-11 rounded-xl text-sm font-bold text-primary-foreground"
                style={{ background: "linear-gradient(135deg, var(--primary), oklch(0.45 0.20 280))" }}
              >
                <RefreshCw className="h-4 w-4" />
                إعادة المحاولة
              </Button>
            </div>
          </EntryCard>
        </motion.div>
      </EntryShell>
    );
  }

  return (
    <EntryShell maxWidth="max-w-lg">
      {/* Welcome header */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="text-center space-y-4 mb-8"
      >
        <BrandMark size="md" />
        <div>
          <h1 className="text-2xl sm:text-[1.7rem] font-black leading-snug">
            أهلاً{username ? ` ${username}` : ""}، لنبدأ رحلتك
          </h1>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            اختر كيف تريد إدارة متجرك على Ledgererp — يمكنك التعديل لاحقاً في أي وقت
          </p>
        </div>
      </motion.div>

      {/* ── Recovery: user already has store(s) on the server ── */}
      {savedStores.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="mb-5"
        >
          <div className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-primary">
              <ShieldCheck className="h-4 w-4" />
              متجرك المحفوظ على السيرفر
            </div>
            {savedStores.map(function(s) {
              return (
                <div key={s.id} className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/70 p-3">
                  <div className="w-11 h-11 rounded-xl overflow-hidden border border-border/60 bg-primary/10 flex items-center justify-center shrink-0">
                    {s.avatar ? (
                      <img src={s.avatar} alt={s.name} className="w-full h-full object-cover" />
                    ) : (
                      <Store className="h-5 w-5 text-primary/60" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate">{s.name}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1.5">
                      {s.source === "pi_connected" ? "متجر Pi مربوط" : "متجر نشط"}
                      {typeof s._count?.products === "number" && (
                        <span className="text-muted-foreground/60"> · {s._count.products} منتج</span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={function() { if (onSelectStore) onSelectStore(s); }}
                    className="shrink-0 h-9 px-4 rounded-xl text-xs font-bold text-primary-foreground flex items-center gap-1.5 transition-transform active:scale-95"
                    style={{ background: "linear-gradient(135deg, var(--primary), oklch(0.45 0.20 280))" }}
                  >
                    دخول
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
            <p className="text-[10px] text-muted-foreground/70 text-center">أو ابدأ من جديد عبر الخيارات أدناه</p>
          </div>
        </motion.div>
      )}

      {/* Choice cards */}
      <div className="space-y-3.5">
        <ChoiceCard
          onClick={() => setMode("create")}
          icon={Store}
          accent="primary"
          badge="الأكثر اختياراً"
          title="إنشاء متجر جديد"
          desc="ابدأ من الصفر — أضف منتجاتك، حدّد أسعارك بالـ Pi، وشارك رابط متجرك مع المشترين حول العالم"
        />
        <ChoiceCard
          onClick={() => setMode("connect")}
          icon={Link2}
          accent="gold"
          badge="ربط فوري"
          title="ربط متجر Pi موجود"
          desc="متجرك منشور بالفعل على Pi Browser؟ اربطه بنظام الضمان واستورد منتجاتك خلال دقيقة واحدة"
        />
      </div>

      {/* Escrow flow strip */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.45 }}
        className="mt-8"
      >
        <p className="text-center text-[11px] font-bold text-muted-foreground mb-3">
          حماية كاملة لكل صفقة — كيف يعمل الضمان؟
        </p>
        <div className="flex items-start justify-between gap-1 rounded-2xl border border-border/60 bg-card/60 backdrop-blur px-3 py-3.5">
          {ESCROW_STEPS.map((step, i) => (
            <React.Fragment key={step.label}>
              {i > 0 && <span className="w-1.5 h-px bg-border mt-4 shrink-0" />}
              <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/15 flex items-center justify-center shrink-0">
                  <step.icon className="h-3.5 w-3.5 text-primary" />
                </div>
                <span className="text-[9px] font-semibold text-muted-foreground text-center leading-tight">
                  {step.label}
                </span>
              </div>
            </React.Fragment>
          ))}
        </div>
      </motion.div>

      {/* Storage trust note — answers "where is my data stored?" */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.45, duration: 0.4 }}
        className="mt-4 flex items-start gap-2.5 rounded-xl border border-border/50 bg-card/40 px-3.5 py-3"
      >
        <Server className="h-4 w-4 text-primary/70 shrink-0 mt-0.5" />
        <p className="text-[10px] text-muted-foreground leading-relaxed">
          بياناتك تُحفظ على سيرفر سحابي آمن مرتبط بحسابك على Pi — وليس في ذاكرة هاتفك.
          تبقى موجودة حتى بعد مسح ذاكرة المتصفح أو تغيير الجهاز، ويتم استعادتها تلقائياً عند الدخول.
        </p>
      </motion.div>
    </EntryShell>
  );
}

/* ─── Choice card ─── */
function ChoiceCard({
  onClick,
  icon: Ic,
  accent,
  badge,
  title,
  desc,
}: {
  onClick: () => void;
  icon: React.ElementType;
  accent: "primary" | "gold";
  badge: string;
  title: string;
  desc: string;
}) {
  const isPrimary = accent === "primary";
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.985 }}
      className={cn(
        "w-full text-right rounded-2xl border-2 bg-card/70 backdrop-blur-xl p-4 sm:p-5 group relative overflow-hidden",
        "transition-[border-color,background-color] duration-300",
        isPrimary
          ? "border-primary/25 hover:border-primary/60 hover:bg-primary/5"
          : "border-pi-gold/35 hover:border-pi-gold/70 hover:bg-pi-gold/5"
      )}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            "w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-300",
            isPrimary
              ? "bg-primary/10 text-primary group-hover:bg-primary/20"
              : "bg-pi-gold/15 text-pi-gold group-hover:bg-pi-gold/25"
          )}
        >
          <Ic className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-bold text-[15px]">{title}</p>
            <span
              className={cn(
                "text-[9px] font-bold px-2 py-0.5 rounded-full border",
                isPrimary
                  ? "bg-pi-gold/15 text-pi-gold border-pi-gold/30"
                  : "bg-primary/10 text-primary border-primary/25"
              )}
            >
              {badge}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{desc}</p>
        </div>
        <ArrowLeft className="h-4 w-4 text-muted-foreground/40 group-hover:text-foreground group-hover:-translate-x-1 transition-all duration-300 shrink-0 mt-1.5" />
      </div>
    </motion.button>
  );
}

/* ─── Shared store form fields ─── */
function StoreAvatarField({
  avatar,
  onAvatarChange,
  avatarOk,
  onAvatarStatusChange,
}: {
  avatar: string;
  onAvatarChange: (v: string) => void;
  avatarOk: boolean;
  onAvatarStatusChange: (ok: boolean) => void;
}) {
  const hasUrl = Boolean(avatar.trim());
  return (
    <div className="flex items-center gap-4">
      <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-border/60 bg-primary/10 flex items-center justify-center shrink-0">
        {hasUrl && (
          <img
            src={avatar}
            alt="شعار المتجر"
            className={cn("w-full h-full object-cover", avatarOk ? "block" : "hidden")}
            onLoad={() => onAvatarStatusChange(true)}
            onError={() => onAvatarStatusChange(false)}
          />
        )}
        {(!hasUrl || !avatarOk) && <Store className="h-7 w-7 text-primary/50" />}
      </div>
      <div className="flex-1 min-w-0 space-y-1.5">
        <Label className="text-xs font-semibold">شعار المتجر — رابط صورة (اختياري)</Label>
        <Input
          value={avatar}
          onChange={(e) => {
            onAvatarChange(e.target.value);
            onAvatarStatusChange(false);
          }}
          placeholder="https://example.com/logo.png"
          className="text-xs h-9"
          dir="ltr"
          maxLength={300}
        />
        <p className="text-[10px] text-muted-foreground">{hasUrl ? "جارٍ التحميل أو الرابط غير صالح" : "معاينة مباشرة للشعار"}</p>
      </div>
    </div>
  );
}

/* ═══ Create New Store Form ═══ */
function CreateStoreForm({
  onBack,
  onCreate,
  loading,
}: {
  onBack: () => void;
  onCreate: (name: string, desc: string, avatar: string) => void;
  loading: boolean;
}) {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [avatar, setAvatar] = useState("");
  const [avatarOk, setAvatarOk] = useState(false);

  const canSubmit = name.trim().length >= 2;
  const showPreview = Boolean(avatar.trim()) && avatarOk;

  return (
    <EntryShell maxWidth="max-w-md">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: "easeOut" }}>
        <EntryCard>
          {/* Header */}
          <div className="relative px-6 pt-6 pb-5 border-b border-border/50 text-center">
            <button
              type="button"
              onClick={onBack}
              className="absolute top-5 right-5 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              رجوع
            </button>
            <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-3">
              <Store className="h-7 w-7 text-primary" />
            </div>
            <h2 className="text-lg font-black">إنشاء متجر جديد</h2>
            <p className="text-xs text-muted-foreground mt-1">خطوة واحدة تفصلك عن متجرك على Pi Network</p>
          </div>

          <form
            className="px-6 py-5 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (canSubmit && !loading) onCreate(name.trim(), desc.trim(), avatar.trim());
            }}
          >
            {/* Avatar */}
            <StoreAvatarField
              avatar={avatar}
              onAvatarChange={setAvatar}
              avatarOk={showPreview}
              onAvatarStatusChange={setAvatarOk}
            />

            {/* Name */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">
                  اسم المتجر <span className="text-destructive">*</span>
                </Label>
                <span className={cn("text-[10px] tabular-nums", name.length > 36 ? "text-pi-warning" : "text-muted-foreground/60")}>
                  {name.length}/40
                </span>
              </div>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: متجر الأمان لتجهيزات المطاعم"
                className="h-11 text-sm font-medium"
                maxLength={40}
                autoFocus
              />
              <p className="text-[10px] text-muted-foreground">اختر اسماً واضحاً يسهل على المشترين العثور عليه</p>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">وصف المتجر</Label>
                <span className="text-[10px] text-muted-foreground/60 tabular-nums">{desc.length}/200</span>
              </div>
              <Textarea
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="ما الذي تبيعه؟ من هم عملاؤك؟ وصف جيد يزيد ثقة المشترين ومبيعاتك..."
                className="text-sm min-h-[90px] resize-none"
                maxLength={200}
              />
            </div>

            {/* Escrow reassurance */}
            <div className="flex items-start gap-2.5 rounded-xl bg-primary/10 border border-primary/15 p-3">
              <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                كل عملية بيع في متجرك ستكون محمية بنظام الضمان: الدفع بالـ Pi يُحفظ حتى تأكيد التسليم.
              </p>
            </div>

            {/* Submit */}
            <GradientCtaButton type="submit" disabled={!canSubmit || loading}>
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  جارٍ إنشاء المتجر...
                </>
              ) : (
                <>
                  <Plus className="h-5 w-5" />
                  إنشاء المتجر والبدء
                </>
              )}
            </GradientCtaButton>
          </form>
        </EntryCard>
      </motion.div>
    </EntryShell>
  );
}

/* ═══ Connect Existing Pi Store — 2-step wizard ═══ */
export interface ConnectStoreData {
  name: string;
  description: string;
  avatar: string;
  piAppUrl: string;
  products: { name: string; price: number; description: string }[];
}

function StepDot({ n, active, done, label }: { n: number; active: boolean; done?: boolean; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 shrink-0">
      <div
        className={cn(
          "w-8 h-8 rounded-full border-2 grid place-items-center text-xs font-black transition-colors duration-300",
          done
            ? "bg-primary border-primary text-primary-foreground"
            : active
              ? "border-primary text-primary bg-primary/10"
              : "border-border text-muted-foreground/60 bg-muted/40"
        )}
      >
        {done ? <CheckCircle2 className="h-4 w-4" /> : n}
      </div>
      <span className={cn("text-[10px] font-semibold whitespace-nowrap", active || done ? "text-foreground" : "text-muted-foreground/60")}>
        {label}
      </span>
    </div>
  );
}

function ConnectStoreForm({
  onBack,
  onConnect,
  loading,
  username,
}: {
  onBack: () => void;
  onConnect: (data: ConnectStoreData) => void;
  loading: boolean;
  username?: string;
}) {
  const [name, setName] = useState(username || "");
  const [desc, setDesc] = useState("");
  const [avatar, setAvatar] = useState("");
  const [avatarOk, setAvatarOk] = useState(false);
  const [piAppUrl, setPiAppUrl] = useState("");
  const [products, setProducts] = useState<{ name: string; price: string; description: string }[]>([
    { name: "", price: "", description: "" },
  ]);
  const [step, setStep] = useState<1 | 2>(1);

  const addProductRow = () => {
    setProducts([...products, { name: "", price: "", description: "" }]);
  };

  const removeProductRow = (index: number) => {
    if (products.length <= 1) return;
    setProducts(products.filter((_, i) => i !== index));
  };

  const updateProduct = (index: number, field: string, value: string) => {
    const updated = [...products];
    updated[index] = { ...updated[index], [field]: value };
    setProducts(updated);
  };

  const validProductCount = products.filter((p) => p.name.trim() && p.price && parseFloat(p.price) > 0).length;
  const step1Valid = name.trim().length >= 2;

  const handleConnect = () => {
    if (!step1Valid) return;
    const validProducts = products
      .filter((p) => p.name.trim() && p.price && parseFloat(p.price) > 0)
      .map((p) => ({ name: p.name.trim(), price: parseFloat(p.price), description: p.description.trim() }));

    onConnect({
      name: name.trim(),
      description: desc.trim(),
      avatar: avatar.trim(),
      piAppUrl: piAppUrl.trim(),
      products: validProducts,
    });
  };

  const showAvatarPreview = Boolean(avatar.trim()) && avatarOk;

  return (
    <EntryShell maxWidth="max-w-lg">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: "easeOut" }}>
        <EntryCard>
          {/* Header */}
          <div className="relative px-6 pt-6 pb-5 border-b border-border/50 text-center">
            <button
              type="button"
              onClick={onBack}
              className="absolute top-5 right-5 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              رجوع
            </button>
            <div className="mx-auto w-14 h-14 rounded-2xl bg-pi-gold/15 border border-pi-gold/30 flex items-center justify-center mb-3">
              <Link2 className="h-7 w-7 text-pi-gold" />
            </div>
            <h2 className="text-lg font-black">ربط متجر Pi موجود</h2>
            <p className="text-xs text-muted-foreground mt-1">استورد متجرك الحالي مع منتجاته إلى نظام الضمان</p>
          </div>

          {/* Stepper */}
          <div className="px-6 pt-5">
            <div className="flex items-center">
              <StepDot n={1} active={step === 1} done={step === 2} label="معلومات المتجر" />
              <div className="flex-1 h-0.5 mx-2 rounded-full bg-border relative overflow-hidden -mt-5">
                <div
                  className={cn(
                    "absolute inset-y-0 right-0 bg-primary transition-all duration-500",
                    step === 2 ? "w-full" : "w-0"
                  )}
                />
              </div>
              <StepDot n={2} active={step === 2} label="استيراد المنتجات" />
            </div>
          </div>

          <div className="px-6 py-5">
            {step === 1 ? (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35 }}
                className="space-y-5"
              >
                {/* Pi App URL — THE KEY FIELD */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-pi-gold" />
                    رابط تطبيق Pi (المتجر الحالي)
                  </Label>
                  <Input
                    value={piAppUrl}
                    onChange={(e) => setPiAppUrl(e.target.value)}
                    placeholder="https://minepi.com/@your-store أو رابط آخر"
                    className="h-10 text-sm"
                    dir="ltr"
                    maxLength={200}
                  />
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    رابط متجرك الحالي على Pi Browser — سيربط متجرك بنظام الضمان مباشرة
                  </p>
                </div>

                {/* Name */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">
                      اسم المتجر <span className="text-destructive">*</span>
                    </Label>
                    <span className={cn("text-[10px] tabular-nums", name.length > 36 ? "text-pi-warning" : "text-muted-foreground/60")}>
                      {name.length}/40
                    </span>
                  </div>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={username || "اسم متجرك كما يظهر على Pi"}
                    className="h-11 text-sm font-medium"
                    maxLength={40}
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">وصف المتجر</Label>
                    <span className="text-[10px] text-muted-foreground/60 tabular-nums">{desc.length}/200</span>
                  </div>
                  <Textarea
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    placeholder="وصف مختصر لمتجرك ومنتجاتك..."
                    className="text-sm min-h-[72px] resize-none"
                    maxLength={200}
                  />
                </div>

                {/* Avatar */}
                <StoreAvatarField
                  avatar={avatar}
                  onAvatarChange={setAvatar}
                  avatarOk={showAvatarPreview}
                  onAvatarStatusChange={setAvatarOk}
                />

                <GradientCtaButton onClick={() => setStep(2)} disabled={!step1Valid}>
                  التالي — استيراد المنتجات
                  <ArrowLeft className="h-4 w-4" />
                </GradientCtaButton>
              </motion.div>
            ) : (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: -18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35 }}
                className="space-y-4"
              >
                {/* Products */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold flex items-center gap-1.5">
                      <Package className="h-3.5 w-3.5 text-pi-gold" />
                      منتجاتك — استيراد سريع
                    </Label>
                    <Badge variant="outline" className="text-[10px] bg-pi-gold/10 text-pi-gold border-pi-gold/30">
                      {validProductCount} منتج جاهز
                    </Badge>
                  </div>

                  <div className="space-y-2 max-h-[38vh] overflow-y-auto custom-scrollbar pl-1">
                    {products.map((p, i) => (
                      <div key={i} className="rounded-xl border border-border/60 bg-muted/25 p-3 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-primary/10 text-primary text-[10px] font-black grid place-items-center shrink-0">
                            {i + 1}
                          </span>
                          <Input
                            value={p.name}
                            onChange={(e) => updateProduct(i, "name", e.target.value)}
                            placeholder="اسم المنتج — مثال: قهوة حب مختصة 1كغ"
                            className="h-8 text-xs"
                            maxLength={60}
                          />
                          {products.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeProductRow(i)}
                              className="text-destructive/60 hover:text-destructive shrink-0 transition-colors"
                              aria-label="حذف المنتج"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <div className="relative w-32 shrink-0">
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              value={p.price}
                              onChange={(e) => updateProduct(i, "price", e.target.value)}
                              placeholder="0.00"
                              className="h-8 text-xs pl-7"
                              dir="ltr"
                            />
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-black text-pi-gold pointer-events-none">
                              π
                            </span>
                          </div>
                          <Input
                            value={p.description}
                            onChange={(e) => updateProduct(i, "description", e.target.value)}
                            placeholder="وصف مختصر (اختياري)"
                            className="h-8 text-xs flex-1 min-w-0"
                            maxLength={120}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={addProductRow}
                    className="w-full h-9 rounded-xl border border-dashed border-primary/35 text-primary text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-primary/5 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    إضافة منتج آخر
                  </button>
                </div>

                {/* Skip note */}
                <div className="rounded-xl bg-muted/40 border border-border/50 p-3 flex items-start gap-2.5">
                  <Info className="h-3.5 w-3.5 text-primary/70 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    يمكنك تخطي هذه الخطوة وإضافة المنتجات لاحقاً من لوحة التحكم — سيتم استيراد المنتجات المكتملة فقط.
                  </p>
                </div>

                {/* Footer actions */}
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    disabled={loading}
                    className="flex-1 h-11 rounded-xl border border-border bg-card/60 text-sm font-semibold text-foreground flex items-center justify-center gap-1.5 hover:bg-muted/50 transition-colors disabled:opacity-60"
                  >
                    <ArrowRight className="h-4 w-4" />
                    رجوع
                  </button>
                  <GradientCtaButton onClick={handleConnect} disabled={loading} className="flex-[1.6]">
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        جارٍ الربط...
                      </>
                    ) : (
                      <>
                        <Link2 className="h-4 w-4" />
                        ربط المتجر{validProductCount > 0 ? ` + ${validProductCount} منتج` : ""}
                      </>
                    )}
                  </GradientCtaButton>
                </div>
              </motion.div>
            )}
          </div>
        </EntryCard>
      </motion.div>
    </EntryShell>
  );
}
