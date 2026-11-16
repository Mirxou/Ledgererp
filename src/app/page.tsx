"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { usePiAuth } from "@/hooks/use-pi-auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createPiPayment, type PiPaymentData, type PiPaymentCallbacks } from "@/lib/pi-sdk";
import { api, setAccessToken, apiErrorMessage, SESSION_EXPIRED_EVENT } from "@/lib/api-client";
import {
  Shield, BarChart3, Package, FileText, ShoppingCart,
  Settings, Zap, CircleDot, Sun, Moon, Copy, Bell,
  ShoppingBag, LogOut, Warehouse, Users, Wallet, TrendingDown,
  UserCog, AlertTriangle, PieChart, HardDrive, CreditCard,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "next-themes";
import { copyText } from "@/lib/helpers";
import { roundPi } from "@/lib/pi-amount";
import { DEMO_MODE, DEMO_USER } from "@/lib/constants";
import type { StoreData, ProductData, InvoiceData, CategoryData, InventoryData, CustomerData, LocalSaleData, ExpenseData, TransactionLogData } from "@/lib/types";

/* ═══ Extracted Components ═══ */
import { FullPageLoader, PiBrowserRequired, LoginScreen } from "@/components/auth-screens";
import { StoreSetup, type ConnectStoreData } from "@/components/store-setup";
import { DashboardView } from "@/components/dashboard-view";
import { ProductsView } from "@/components/products-view";
import { SalesView } from "@/components/sales-view";
import { OrdersView } from "@/components/orders-view";
import { InventoryView } from "@/components/inventory-view";
import { CustomersView } from "@/components/customers-view";
import { ExpensesView } from "@/components/expenses-view";
import { FinancialView } from "@/components/financial-view";
import { SettingsView } from "@/components/settings-view";
import { PiSetupView } from "@/components/pi-setup-view";
import { BuyerInvoiceView } from "@/components/buyer-invoice-view";
import { StoreDirectoryView } from "@/components/store-directory-view";
import { StoreBuyerView } from "@/components/store-buyer-view";
import { ErrorBoundary } from "@/components/error-boundary";
import { OfflineIndicator } from "@/components/offline-indicator";
import { MerchantBuyerView } from "@/components/merchant-buyer-view";
import { PaymentsView } from "@/components/payments-view";
import { CashierPOSView } from "@/components/cashier-pos-view";
import { ReportsView } from "@/components/reports-view";
import { BackupView } from "@/components/backup-view";
import { PiBannerAd, useInterstitialAd, PiRewardedAdButton, PiAdNetworkStatus } from "@/components/pi-ads";
import { showInterstitialAd as triggerPiAd } from "@/lib/pi-ads";

/* ═══ App Entry ═══ */
import { Suspense } from "react";

function LedgererpAppInner() {
  const searchParams = useSearchParams();
  const invoiceParam = searchParams.get("invoice");
  const storeParam = searchParams.get("store");
  const storesParam = searchParams.has("stores");

  // Dev-only: preview entry screens via ?preview=login|browser-required|loader
  // (DEMO_MODE is true in local dev; production builds are unaffected)
  const previewParam = searchParams.get("preview");
  if (DEMO_MODE && previewParam === "login") {
    return <LoginScreen onLogin={function() {}} loading={false} error={null} />;
  }
  if (DEMO_MODE && previewParam === "browser-required") {
    return <PiBrowserRequired />;
  }
  if (DEMO_MODE && previewParam === "loader") {
    return <FullPageLoader message="جارٍ تهيئة التطبيق..." />;
  }

  // ?invoice=INV-xxx → Buyer invoice view (no auth required)
  if (invoiceParam) {
    return <BuyerInvoiceView invoiceNumber={invoiceParam} />;
  }

  // ?store=storeId → Store buyer view (no auth required)
  if (storeParam) {
    return <StoreBuyerView storeId={storeParam} />;
  }

  // ?stores → Store directory (no auth required)
  if (storesParam) {
    return <StoreDirectoryView />;
  }

  return <ErrorBoundary><SellerApp /></ErrorBoundary>;
}

/* ═══ Seller App (authenticated) ═══ */
function SellerApp() {
  const auth = usePiAuth();

  // Store Pi access token for API auth
  useEffect(function() {
    if (auth.user?.accessToken) {
      setAccessToken(auth.user.accessToken);
    }
  }, [auth.user]);

  // In demo/dev mode, bypass Pi Browser check
  if (DEMO_MODE) {
    return <AuthenticatedApp piUid={DEMO_USER.uid} username={DEMO_USER.username} />;
  }

  if (auth.loading && !auth.sdkReady && !auth.notPiBrowser) return <FullPageLoader message="جارٍ تهيئة التطبيق..." />;
  if (auth.notPiBrowser) return <PiBrowserRequired />;
  if (auth.loading) return <FullPageLoader message="جارٍ الاتصال بشبكة Pi..." />;
  if (!auth.connected || !auth.user) return <LoginScreen onLogin={auth.login} loading={auth.loading} error={auth.error} />;

  return <AuthenticatedApp piUid={auth.user.uid} username={auth.user.username} />;
}

/* ═══ Authenticated Shell ═══ */
function AuthenticatedApp({ piUid, username }: { piUid: string; username: string }) {
  const qc = useQueryClient();
  const toast = useToast().toast;
  const { theme, setTheme } = useTheme();
  const [tab, setTab] = useState("dashboard");

  /* Role: 'manager' | 'cashier' — persisted in localStorage */
  const [role, setRole] = useState<string>(function() {
    if (typeof window !== "undefined") {
      return localStorage.getItem("ledgererp_role") || "manager";
    }
    return "manager";
  });

  useEffect(function() {
    localStorage.setItem("ledgererp_role", role);
  }, [role]);

  /* Role switcher confirmation state */
  const [showRoleConfirm, setShowRoleConfirm] = useState(false);
  const [pendingRole, setPendingRole] = useState("manager");

  /* Store — persist store ID in localStorage for reload resilience */
  const [createdStore, setCreatedStore] = useState<StoreData | null>(null);

  // On mount, try to restore store from localStorage (must belong to the CURRENT user)
  useEffect(function() {
    if (createdStore) return;
    try {
      const saved = localStorage.getItem("ledgererp_store");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.id && parsed.piUid === piUid) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setCreatedStore(parsed);
        } else if (parsed && parsed.piUid !== piUid) {
          // Store from a DIFFERENT Pi account (or demo ghost) — drop it
          localStorage.removeItem("ledgererp_store");
        }
      }
    } catch {}
  }, []);

  // Persist store to localStorage whenever it changes
  useEffect(function() {
    if (createdStore) {
      try { localStorage.setItem("ledgererp_store", JSON.stringify(createdStore)); } catch {}
    }
  }, [createdStore]);

  const storesRes = useQuery({
    queryKey: ["stores"],
    queryFn: function() { return api.get("/api/stores", piUid).then(function(r) { return r.json(); }); },
    staleTime: 30_000,
    retry: 2,
  });
  const stores = ((storesRes.data as Record<string, unknown>)?.data || []) as StoreData[];

  /* Server is the source of truth: prefer the store returned by the DB.
     If the server query succeeded and does NOT know the localStorage store,
     it was a ghost (saved during a failed request) — clean it up. */
  const serverStore = useMemo(function() {
    for (let i = 0; i < stores.length; i++) {
      if (stores[i].piUid === piUid) return stores[i];
    }
    return null;
  }, [stores, piUid]);

  useEffect(function() {
    if (!storesRes.isSuccess || storesRes.isFetching) return;
    if (serverStore) {
      if (!createdStore || createdStore.id !== serverStore.id) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCreatedStore(serverStore as StoreData);
      }
    } else if (createdStore) {
      // Ghost store from a failed save — remove silently
      setCreatedStore(null);
      try { localStorage.removeItem("ledgererp_store"); } catch {}
    }
  }, [storesRes.isSuccess, storesRes.isFetching, serverStore, createdStore]);

  const myStore = createdStore || serverStore;

  /* Invoices */
  const merchantInvRes = useQuery({
    queryKey: ["invoices", "merchant", myStore ? myStore.id : ""],
    queryFn: function() { return api.get("/api/invoices?storeId=" + myStore!.id + "&page=1&limit=100", piUid).then(function(r) { return r.json(); }); },
    enabled: !!myStore && !!myStore.id,
    staleTime: 30_000,
  });
  const customerInvRes = useQuery({
    queryKey: ["invoices", "customer", piUid],
    queryFn: function() { return api.get("/api/invoices?customerPiUid=" + piUid + "&page=1&limit=100", piUid).then(function(r) { return r.json(); }); },
    staleTime: 30_000,
  });

  /* Payment status polling */
  useEffect(function() {
    const merchantInvoices = ((merchantInvRes.data as Record<string, unknown>)?.data || []) as InvoiceData[];
    const hasActiveInvoices = merchantInvoices.some(function(inv) {
      return inv.status === "pending" || inv.status === "paid_escrow" || inv.status === "shipped" || inv.status === "delivered";
    });
    const intervalMs = hasActiveInvoices ? 15_000 : 60_000;
    const interval = setInterval(function() {
      qc.invalidateQueries({ queryKey: ["invoices"] });
    }, intervalMs);
    return function() { clearInterval(interval); };
  }, [merchantInvRes.data, qc]);

  /* Products */
  const productsRes = useQuery({
    queryKey: ["products", myStore ? myStore.id : ""],
    queryFn: function() { return api.get("/api/products?storeId=" + myStore!.id + "&page=1&limit=100", piUid).then(function(r) { return r.json(); }); },
    enabled: !!myStore && !!myStore.id,
    staleTime: 30_000,
  });
  const products = ((productsRes.data as Record<string, unknown>)?.data || []) as ProductData[];

  /* Categories */
  const categoriesRes = useQuery({
    queryKey: ["categories"],
    queryFn: function() { return api.get("/api/categories?active=true", piUid).then(function(r) { return r.json(); }); },
    staleTime: 60_000,
  });
  const categories = ((categoriesRes.data as Record<string, unknown>)?.data || []) as CategoryData[];

  /* Inventory */
  const inventoryRes = useQuery({
    queryKey: ["inventory", myStore ? myStore.id : ""],
    queryFn: function() { return api.get("/api/inventory?storeId=" + myStore!.id + "&limit=200", piUid).then(function(r) { return r.json(); }); },
    enabled: !!myStore && !!myStore.id,
    staleTime: 30_000,
  });
  const inventory = ((inventoryRes.data as Record<string, unknown>)?.data || []) as InventoryData[];

  /* Customers */
  const customersRes = useQuery({
    queryKey: ["customers", myStore ? myStore.id : ""],
    queryFn: function() { return api.get("/api/customers?storeId=" + myStore!.id + "&limit=200", piUid).then(function(r) { return r.json(); }); },
    enabled: !!myStore && !!myStore.id,
    staleTime: 30_000,
  });
  const customers = ((customersRes.data as Record<string, unknown>)?.data || []) as CustomerData[];

  /* Local Sales */
  const localSalesRes = useQuery({
    queryKey: ["localSales", myStore ? myStore.id : ""],
    queryFn: function() { return api.get("/api/local-sales?storeId=" + myStore!.id + "&limit=200", piUid).then(function(r) { return r.json(); }); },
    enabled: !!myStore && !!myStore.id,
    staleTime: 30_000,
  });
  const localSales = ((localSalesRes.data as Record<string, unknown>)?.data || []) as LocalSaleData[];

  /* Expenses */
  const expensesRes = useQuery({
    queryKey: ["expenses", myStore ? myStore.id : ""],
    queryFn: function() { return api.get("/api/expenses?storeId=" + myStore!.id + "&limit=200", piUid).then(function(r) { return r.json(); }); },
    enabled: !!myStore && !!myStore.id,
    staleTime: 30_000,
  });
  const expenses = ((expensesRes.data as Record<string, unknown>)?.data || []) as ExpenseData[];

  /* Expenses Stats */
  const expensesStatsRes = useQuery({
    queryKey: ["expenses-stats", myStore ? myStore.id : ""],
    queryFn: function() { return api.get("/api/expenses?storeId=" + myStore!.id + "&stats=true", piUid).then(function(r) { return r.json(); }); },
    enabled: !!myStore && !!myStore.id,
    staleTime: 30_000,
  });

  /* Transaction Logs */
  const txLogsRes = useQuery({
    queryKey: ["transaction-logs", myStore ? myStore.id : ""],
    queryFn: function() { return api.get("/api/transaction-logs?storeId=" + myStore!.id + "&limit=20", piUid).then(function(r) { return r.json(); }); },
    enabled: !!myStore && !!myStore.id,
    staleTime: 30_000,
  });
  const transactionLogs = ((txLogsRes.data as Record<string, unknown>)?.data || []) as TransactionLogData[];

  /* Mutations */
  const createStoreMut = useMutation({
    mutationFn: function(data: { piUid: string; name: string; description: string; avatar?: string; source?: string; piAppUrl?: string; products?: { name: string; price: number; description: string }[] }) {
      return api.post("/api/stores", data, piUid).then(function(r) { return r.json(); });
    },
    onSuccess: function(data) { setCreatedStore(data); qc.invalidateQueries({ queryKey: ["stores"] }); const imported = (data as Record<string, unknown>)._importedProducts as number || 0; toast({ title: imported > 0 ? "تم إنشاء المتجر واستيراد " + imported + " منتج" : "تم إنشاء المتجر بنجاح" }); try { localStorage.setItem("ledgererp_store", JSON.stringify(data)); } catch {} },
    onError: function(err) { toast({ title: "فشل إنشاء المتجر", description: apiErrorMessage(err), variant: "destructive" }); },
  });

  /* Connect existing Pi store */
  const handleConnectStore = useCallback(function(data: ConnectStoreData) {
    createStoreMut.mutate({
      piUid: piUid,
      name: data.name,
      description: data.description,
      avatar: data.avatar,
      source: "pi_connected",
      piAppUrl: data.piAppUrl,
      products: data.products,
    });
  }, [createStoreMut, piUid]);

  const updateStoreMut = useMutation({
    mutationFn: function(data: { id: string; name?: string; description?: string; avatar?: string }) {
      return api.patch("/api/stores", data, piUid).then(function(r) { return r.json(); });
    },
    onSuccess: function(data) { setCreatedStore(function(prev) { return prev ? Object.assign({}, prev, data) : (data as StoreData); }); qc.invalidateQueries({ queryKey: ["stores"] }); toast({ title: "تم تحديث المتجر" }); },
    onError: function(err) { toast({ title: "فشل التحديث", description: apiErrorMessage(err), variant: "destructive" }); },
  });

  const deleteStoreMut = useMutation({
    mutationFn: function(id: string) {
      return api.delete("/api/stores", { id: id }, piUid).then(function(r) { return r.json(); });
    },
    onSuccess: function() { setCreatedStore(null); try { localStorage.removeItem("ledgererp_store"); } catch {} qc.invalidateQueries({ queryKey: ["stores"] }); toast({ title: "تم حذف المتجر" }); },
    onError: function(err) { toast({ title: "فشل الحذف", description: apiErrorMessage(err), variant: "destructive" }); },
  });

  /* Session expiry: when ANY request returns 401, the Pi access token is no
     longer valid. Reload the page — Pi SDK auto-authenticates with a fresh
     token on load, so the session recovers without user action. */
  useEffect(function() {
    let reloading = false;
    function onSessionExpired() {
      if (reloading) return;
      reloading = true;
      toast({ title: "انتهت صلاحية الجلسة", description: "جارٍ إعادة الاتصال بشبكة Pi..." });
      setTimeout(function() { window.location.reload(); }, 1200);
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
    return function() { window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired); };
  }, [toast]);

  const updateInvoiceMut = useMutation({
    mutationFn: function(data: { id: string; status: string; paymentTxId?: string; releaseTxId?: string }) {
      return api.patch("/api/invoices", data, piUid).then(function(r) { return r.json(); });
    },
    onSuccess: function() { qc.invalidateQueries({ queryKey: ["invoices"] }); },
  });

  /* Stats — Enhanced with all new data */
  const stats = useMemo(function() {
    const mi = ((merchantInvRes.data as Record<string, unknown>)?.data || []) as InvoiceData[];
    const ci = ((customerInvRes.data as Record<string, unknown>)?.data || []) as InvoiceData[];
    const escrowed = mi.filter(function(inv) { return ["paid_escrow", "shipped", "delivered"].indexOf(inv.status) !== -1; });
    const completedPi = roundPi(mi.filter(function(inv) { return inv.status === "completed"; }).reduce(function(s, inv) { return s + inv.subtotal; }, 0));
    const localSalesRevenue = roundPi(localSales.reduce(function(s, sale) { return s + sale.total; }, 0));
    const totalExpenses = roundPi(expenses.reduce(function(s, exp) { return s + exp.amount; }, 0));
    const lowStockCount = inventory.filter(function(inv) { return inv.isLowStock; }).length;

    return {
      totalInvoices: mi.length,
      totalProducts: products.length,
      escrowedPi: roundPi(escrowed.reduce(function(s, inv) { return s + inv.total; }, 0)),
      completedPi: completedPi,
      localSalesRevenue: localSalesRevenue,
      totalExpenses: totalExpenses,
      totalCustomers: customers.length,
      lowStockCount: lowStockCount,
      myOrders: ci.length,
      disputedCount: mi.filter(function(inv) { return inv.status === "disputed"; }).length,
      cancelledCount: mi.filter(function(inv) { return inv.status === "cancelled"; }).length,
      recentOrders: mi.slice(0, 5),
    };
  }, [merchantInvRes.data, customerInvRes.data, products, localSales, expenses, customers, inventory]);

  /* Pay with Pi (U2A) */
  const payWithPi = useCallback(function(invoice: InvoiceData) {
    const callbacks: PiPaymentCallbacks = {
      onReadyForServerApproval: function(paymentId) {
        api.post("/api/pi_payment/approve", { paymentId: paymentId, invoiceId: invoice.id }, piUid).catch(function() { toast({ title: "فشل الموافقة على الدفعة", variant: "destructive" }); });
      },
      onReadyForServerCompletion: function(paymentId, txid) {
        api.post("/api/pi_payment/complete", { paymentId: paymentId, txid: txid, invoiceId: invoice.id }, piUid).then(function() {
          qc.invalidateQueries({ queryKey: ["invoices"] });
          toast({ title: "تم الدفع بنجاح! الأموال في الضمان" });
        }).catch(function() { toast({ title: "فشل إكمال الدفعة", variant: "destructive" }); });
      },
      onCancel: function() { qc.invalidateQueries({ queryKey: ["invoices"] }); toast({ title: "تم إلغاء الدفع" }); },
      onError: function() { qc.invalidateQueries({ queryKey: ["invoices"] }); toast({ title: "خطأ في الدفع", variant: "destructive" }); },
    };
    const paymentData: PiPaymentData = {
      amount: invoice.total,
      memo: "فاتورة " + invoice.invoiceNumber + " — " + (invoice.store ? invoice.store.name : "Ledgererp"),
      metadata: { invoiceId: invoice.id, invoiceNumber: invoice.invoiceNumber },
    };
    createPiPayment(paymentData, callbacks);
  }, [qc, toast, piUid]);

  /* A2U Release Pi to seller */
  const handleRelease = useCallback(function(invoice: InvoiceData) {
    if (!myStore) return;
    toast({ title: "جارٍ إطلاق الأموال..." });
    api.post("/api/pi/a2u", {
      amount: String(invoice.subtotal),
      uid: myStore.piUid,
      memo: "إطلاق ضمان فاتورة " + invoice.invoiceNumber,
      metadata: { invoiceId: invoice.id, type: "escrow_release" },
      invoiceId: invoice.id,
    }, piUid).then(function(res) {
      if (res.ok) {
        qc.invalidateQueries({ queryKey: ["invoices"] });
        toast({ title: "تم إطلاق الأموال للبائع بنجاح ✅" });
      } else {
        return res.json().catch(function() { return {}; });
      }
    }).then(function(err) {
      if (err && err.error) toast({ title: "فشل الإطلاق", description: err.error, variant: "destructive" });
    }).catch(function(err) { toast({ title: "خطأ", description: apiErrorMessage(err), variant: "destructive" }); });
  }, [myStore, qc, toast, piUid]);

  const handleShip = useCallback(function(inv: InvoiceData) { updateInvoiceMut.mutate({ id: inv.id, status: "shipped" }); toast({ title: "تم تحديث الحالة: تم الشحن" }); }, [updateInvoiceMut, toast]);
  const handleConfirm = useCallback(function(inv: InvoiceData) {
    api.post("/api/invoices/buyer-action", { invoiceId: inv.id, action: "confirmDelivery" }, piUid).then(function(res) {
      if (res.ok) { qc.invalidateQueries({ queryKey: ["invoices"] }); toast({ title: "تم تأكيد التسليم ✅" }); }
      else { res.json().catch(function() { return {}; }).then(function(err) { toast({ title: "فشل تأكيد التسليم", description: err.error || "خطأ غير معروف", variant: "destructive" }); }); }
    }).catch(function(err) { toast({ title: "خطأ", description: apiErrorMessage(err), variant: "destructive" }); });
  }, [qc, toast, piUid]);
  const handleDispute = useCallback(function(inv: InvoiceData) {
    api.post("/api/invoices/buyer-action", { invoiceId: inv.id, action: "dispute", reason: "" }, piUid).then(function(res) {
      if (res.ok) { qc.invalidateQueries({ queryKey: ["invoices"] }); toast({ title: "تم فتح نزاع" }); }
      else { res.json().catch(function() { return {}; }).then(function(err) { toast({ title: "فشل فتح النزاع", description: err.error || "", variant: "destructive" }); }); }
    }).catch(function(err) { toast({ title: "خطأ", description: apiErrorMessage(err), variant: "destructive" }); });
  }, [qc, toast, piUid]);
  const handleCancel = useCallback(function(inv: InvoiceData) { updateInvoiceMut.mutate({ id: inv.id, status: "cancelled" }); toast({ title: "تم إلغاء الطلب" }); }, [updateInvoiceMut, toast]);

  /* ── 12 Tabs ── */
  const allTabList = [
    ["dashboard", BarChart3, "الرئيسية"],
    ["products", Package, "المنتجات"],
    ["inventory", Warehouse, "المخزون"],
    ["sales", FileText, "المبيعات"],
    ["orders", ShoppingCart, "الطلبات"],
    ["customers", Users, "الزبائن"],
    ["expenses", TrendingDown, "المصروفات"],
    ["finance", Wallet, "المالية"],
    ["payments", CreditCard, "المعاملات"],
    ["reports", PieChart, "التقارير"],
    ["backup", HardDrive, "النسخ"],
    ["shop", ShoppingBag, "تسوق"],
    ["settings", Settings, "الإعدادات"],
    ["pisetup", Zap, "إعداد Pi"],
  ] as const;

  /* Cashier can only see: sales, orders, customers, shop */
  const cashierAllowedTabs = ["sales", "orders", "customers", "shop"];
  const tabList = role === "cashier"
    ? allTabList.filter(function(t) { return cashierAllowedTabs.indexOf(t[0] as string) !== -1; })
    : allTabList;

  /* ── Render ────────────────────────────────────────── */
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:right-2 focus:z-50 focus:px-3 focus:py-1.5 focus:bg-emerald-600 focus:text-white focus:rounded-md focus:text-sm">
        تخطي إلى المحتوى
      </a>
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
              <Shield className="h-4 w-4 text-white" />
            </div>
            <h1 className="font-bold text-base tracking-tight">Ledgererp</h1>
          </div>
          <div className="flex items-center gap-2">
            {/* Active invoices notification bell */}
            {role === "manager" && function() {
              const mi = ((merchantInvRes.data as Record<string, unknown>)?.data || []) as InvoiceData[];
              const activeCount = mi.filter(function(inv) { return inv.status === "paid_escrow" || inv.status === "shipped" || inv.status === "delivered"; }).length;
              return activeCount > 0 ? (
                <button className="relative p-1.5 rounded-md hover:bg-muted" onClick={function() { setTab("orders"); }} aria-label={activeCount + " طلبات نشطة"}>
                  <Bell className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="absolute -top-0.5 -left-0.5 w-4 h-4 rounded-full bg-emerald-500 text-[9px] text-white flex items-center justify-center font-bold">{activeCount > 9 ? "9+" : activeCount}</span>
                </button>
              ) : null;
            }()}
            {/* Role Badge / Switcher */}
            <button
              onClick={function() {
                setPendingRole(role === "manager" ? "cashier" : "manager");
                setShowRoleConfirm(true);
              }}
              className={"flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-all hover:opacity-80 " + (
                role === "manager"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600"
                  : "bg-amber-500/10 border-amber-500/30 text-amber-600"
              )}
              aria-label={"الدور الحالي: " + (role === "manager" ? "مدير" : "كاشير") + " — اضغط للتبديل"}
            >
              <UserCog className="h-3.5 w-3.5" />
              <span className="text-xs font-bold">{role === "manager" ? "مدير" : "كاشير"}</span>
            </button>
            <Badge variant="outline" className="text-xs gap-1.5 bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
              <CircleDot className="h-3 w-3" />{username}
            </Badge>
            {role === "manager" && (
              <button className="p-1.5 rounded-md hover:bg-muted" onClick={function() { setTheme(theme === "dark" ? "light" : "dark"); }} aria-label="تبديل المظهر">
                {/* Both icons rendered on server & client — CSS picks the visible one via the
                    `.dark` class next-themes sets on <html>. Zero hydration mismatch. */}
                <Sun className="hidden h-3.5 w-3.5 text-muted-foreground dark:block" />
                <Moon className="h-3.5 w-3.5 text-muted-foreground dark:hidden" />
              </button>
            )}
            <button className="p-1.5 rounded-md hover:bg-muted" onClick={function() { copyText(piUid, toast, "تم نسخ المعرف"); }} aria-label="نسخ المعرف">
              <Copy className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
            <button className="p-1.5 rounded-md hover:bg-muted" onClick={function() { try { localStorage.removeItem("ledgererp_store"); } catch {} window.location.reload(); }} aria-label="تسجيل الخروج">
              <LogOut className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </div>
        </div>
      </header>

      {/* Offline Banner */}
      <OfflineIndicator />

      {/* Data error banner — never show empty data as if it were real */}
      {storesRes.isError && (
        <div className="sticky top-14 z-40 w-full bg-red-50 dark:bg-red-950/40 border-b border-red-200 dark:border-red-900">
          <div className="max-w-5xl mx-auto px-4 py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
              <span className="text-xs sm:text-sm text-red-700 dark:text-red-300 truncate">
                تعذر تحميل بيانات المتجر — {apiErrorMessage(storesRes.error)}
              </span>
            </div>
            <Button variant="outline" size="sm" onClick={function() { storesRes.refetch(); }} className="h-7 text-xs shrink-0 border-red-300 text-red-700 hover:bg-red-100 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/40">
              إعادة المحاولة
            </Button>
          </div>
        </div>
      )}

      {/* Pi Ad Network — Banner Ad (top of page) */}
      {role === "manager" && myStore && <PiBannerAd position="top" />}

      {/* Main */}
      <main id="main-content" className="flex-1 max-w-5xl mx-auto w-full px-4 py-5 space-y-5">
        {storesRes.isLoading && !myStore ? (
          <div className="space-y-3"><Skeleton className="h-6 w-32" /><Skeleton className="h-40 w-full rounded-xl" /></div>
        ) : !myStore ? (
          <StoreSetup
            onCreate={function(n, d, a) { createStoreMut.mutate({ piUid: piUid, name: n, description: d, avatar: a, source: "ledgererp" }); }}
            onConnect={handleConnectStore}
            loading={createStoreMut.isPending}
            username={username}
            existingStores={stores.filter(function(s) { return s && s.piUid === piUid; })}
            onSelectStore={function(s: StoreData) { setCreatedStore(s); }}
            storesState={storesRes.isError ? "error" : storesRes.isSuccess ? "ready" : "loading"}
            onRetryStores={function() { storesRes.refetch(); }}
          />
        ) : role === "cashier" ? (
          /* ═══ Cashier POS View ═══ */
          <CashierPOSView
            store={myStore}
            products={products}
            piUid={piUid}
            customers={customers}
            inventory={inventory}
            localSales={localSales}
          />
        ) : (
          /* ═══ Manager Tabbed View ═══ */
          <Tabs value={tab} onValueChange={function(newTab: string) { setTab(newTab); /* Pi Ad: show interstitial on tab transitions (respects cooldown) */ triggerPiAd(); }} className="space-y-5">
            <TabsList className={"grid w-full h-auto p-1 bg-muted/50 " + (tabList.length <= 4 ? "grid-cols-" + tabList.length : "grid-cols-4 sm:grid-cols-" + tabList.length)}>
              {tabList.map(function(t) {
                const Ic = t[1] as React.ElementType;
                return (
                  <TabsTrigger key={t[0] as string} value={t[0] as string} className="text-[11px] py-2 data-[state=active]:bg-emerald-600 data-[state=active]:text-white gap-1">
                    <Ic className="h-3.5 w-3.5" /><span className="hidden sm:inline">{t[2] as string}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {/* 1. Dashboard */}
            <TabsContent value="dashboard">
              <DashboardView stats={stats} store={myStore} transactionLogs={transactionLogs} inventory={inventory} />
            </TabsContent>

            {/* 2. Products */}
            <TabsContent value="products">
              <ProductsView products={products} storeId={myStore.id} piUid={piUid} categories={categories} inventory={inventory} />
            </TabsContent>

            {/* 3. Inventory */}
            <TabsContent value="inventory">
              <InventoryView storeId={myStore.id} piUid={piUid} />
            </TabsContent>

            {/* 4. Sales (merged Pi invoices + local sales) */}
            <TabsContent value="sales">
              <SalesView store={myStore} products={products} piUid={piUid} customers={customers} localSales={localSales} inventory={inventory} />
            </TabsContent>

            {/* 5. Orders */}
            <TabsContent value="orders">
              <OrdersView
                merchantInvoices={((merchantInvRes.data as Record<string, unknown>)?.data || []) as InvoiceData[]}
                customerInvoices={((customerInvRes.data as Record<string, unknown>)?.data || []) as InvoiceData[]}
                store={myStore} customerUid={piUid}
                onPay={payWithPi} onShip={handleShip}
                onConfirmDelivery={handleConfirm} onRelease={handleRelease}
                onDispute={handleDispute} onCancel={handleCancel}
                onRefresh={function() { qc.invalidateQueries({ queryKey: ["invoices"] }); }}
              />
            </TabsContent>

            {/* 6. Customers */}
            <TabsContent value="customers">
              <CustomersView storeId={myStore.id} piUid={piUid} />
            </TabsContent>

            {/* 7. Expenses */}
            <TabsContent value="expenses">
              <ExpensesView storeId={myStore.id} piUid={piUid} />
            </TabsContent>

            {/* 8. Finance */}
            <TabsContent value="finance">
              <FinancialView storeId={myStore.id} piUid={piUid} store={myStore} />
            </TabsContent>

            {/* 9. Payments */}
            <TabsContent value="payments">
              <PaymentsView storeId={myStore.id} piUid={piUid} />
            </TabsContent>

            {/* 10. Reports */}
            <TabsContent value="reports">
              <ReportsView storeId={myStore.id} piUid={piUid} />
            </TabsContent>

            {/* 11. Backup */}
            <TabsContent value="backup">
              <BackupView piUid={piUid} />
            </TabsContent>

            {/* 12. Shop */}
            <TabsContent value="shop">
              <MerchantBuyerView
                buyerPiUid={piUid}
                buyerName={username}
                ownStoreId={myStore.id}
                onPay={payWithPi}
                onViewOrders={function() { setTab("orders"); }}
              />
            </TabsContent>

            {/* 10. Settings */}
            <TabsContent value="settings">
              <SettingsView store={myStore} onUpdate={function(d) { updateStoreMut.mutate(d); }} onDelete={function() { deleteStoreMut.mutate(myStore.id); }} updating={updateStoreMut.isPending} deleting={deleteStoreMut.isPending} piUid={piUid} />
            </TabsContent>

            {/* 11. Pi Setup */}
            <TabsContent value="pisetup">
              <PiSetupView piUid={piUid} />
              {/* Pi Ad Network Status & Controls */}
              <div className="mt-4">
                <PiAdNetworkStatus />
              </div>
              <div className="mt-3 flex items-center gap-3">
                <PiRewardedAdButton
                  label="شاهد إعلان واحصل على مكافأة"
                  rewardDescription="0.01π"
                  onReward={function(r) { toast({ title: "تم الحصول على مكافأة! 🎉", description: r.type + ": " + r.amount }); }}
                />
              </div>
            </TabsContent>
          </Tabs>
        )}
      </main>

      {/* ═══ Role Switch Confirmation Dialog ═══ */}
      <Dialog open={showRoleConfirm} onOpenChange={setShowRoleConfirm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              تبديل الدور
            </DialogTitle>
            <DialogDescription className="text-xs">
              {pendingRole === "cashier"
                ? "سيتم التبديل إلى وضع الكاشير. لن تتمكن من رؤية البيانات المالية أو إدارة المنتجات أو الإعدادات."
                : "سيتم التبديل إلى وضع المدير. سيكون لديك صلاحية الوصول الكامل لجميع الأقسام والبيانات المالية."}
            </DialogDescription>
          </DialogHeader>
          <div className="py-3">
            <div className={"flex items-center gap-2 p-3 rounded-lg border " + (
              pendingRole === "cashier"
                ? "bg-amber-500/5 border-amber-500/30"
                : "bg-emerald-500/5 border-emerald-500/30"
            )}>
              <UserCog className={"h-5 w-5 " + (pendingRole === "cashier" ? "text-amber-500" : "text-emerald-500")} />
              <div>
                <p className="font-bold text-sm">{pendingRole === "cashier" ? "كاشير" : "مدير"}</p>
                <p className="text-[10px] text-muted-foreground">
                  {pendingRole === "cashier" ? "نقطة بيع — مبيعات وزبائن فقط" : "جميع الصلاحيات — إدارة كاملة"}
                </p>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={function() { setShowRoleConfirm(false); }}>إلغاء</Button>
            <Button size="sm" onClick={function() {
              setRole(pendingRole);
              if (pendingRole === "cashier") setTab("sales");
              else setTab("dashboard");
              setShowRoleConfirm(false);
            }} className={"gap-1.5 " + (pendingRole === "cashier" ? "bg-amber-600 hover:bg-amber-700" : "bg-emerald-600 hover:bg-emerald-700")}>
              <UserCog className="h-3.5 w-3.5" />
              تبديل إلى {pendingRole === "cashier" ? "كاشير" : "مدير"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Footer */}
      <EnhancedFooter />
    </div>
  );
}

/* ═══ Enhanced Footer — v3.1, PWA badge, online/offline, GitHub ═══ */
function EnhancedFooter() {
  const [isOnline, setIsOnline] = useState(function() {
    if (typeof window !== "undefined") return navigator.onLine;
    return true;
  });
  const [swRegistered, setSwRegistered] = useState(false);

  useEffect(function() {
    const onOnline = function() { setIsOnline(true); };
    const onOffline = function() { setIsOnline(false); };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    // Check if service worker is registered
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistration().then(function(reg) {
        setSwRegistered(!!reg);
      }).catch(function() {});
    }

    return function() {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  return (
    <footer className="border-t mt-auto py-3 bg-muted/30">
      <div className="max-w-5xl mx-auto px-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <Shield className="h-3 w-3 text-emerald-500" />
            Ledgererp — منصة الفواتير والضمان الآمن
          </span>
          <span className="text-muted-foreground/50">|</span>
          <span className="font-mono">v3.1</span>
          {swRegistered && (
            <>
              <span className="text-muted-foreground/50">|</span>
              <Badge variant="outline" className="h-4 px-1.5 text-[9px] gap-1 bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-bold">
                <Zap className="h-2.5 w-2.5" />PWA
              </Badge>
            </>
          )}
        </div>
        <div className="flex items-center gap-3">
          {/* Online/Offline indicator */}
          <span className="flex items-center gap-1.5">
            <span className={"w-1.5 h-1.5 rounded-full " + (isOnline ? "bg-emerald-500" : "bg-red-500")} />
            <span>{isOnline ? "متصل" : "غير متصل"}</span>
          </span>
          <span className="text-muted-foreground/50">|</span>
          <a
            href="https://github.com/Mirxou/Ledgererp"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-primary transition-colors flex items-center gap-1"
          >
            GitHub
            <svg className="w-2.5 h-2.5 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
          <span className="text-muted-foreground/50">|</span>
          <span className="flex items-center gap-1">
            <span className="text-emerald-500 font-bold">π</span>
            Pi Network
          </span>
        </div>
      </div>
    </footer>
  );
}

export default function LedgererpApp() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <LedgererpAppInner />
    </Suspense>
  );
}
