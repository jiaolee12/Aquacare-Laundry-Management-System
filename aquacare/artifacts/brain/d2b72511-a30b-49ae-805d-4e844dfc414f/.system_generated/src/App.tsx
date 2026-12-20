import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Bike,
  CheckCircle2,
  ClipboardList,
  Cpu,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Package,
  Plus,
  PlusCircle,
  ScanLine,
  SearchCheck,
  ShieldCheck,
  Tags,
  Users,
  Wallet,
  X,
  AlertCircle,
} from 'lucide-react';
import { Language, TRANSLATIONS } from './i18n/translations';
import {
  AddOnId,
  CustomerProfile,
  FulfillmentMode,
  NotificationRecord,
  NotificationType,
  Order,
  PayMethodId,
  RIDERS,
  SPEEDS,
  ServiceId,
  ShopEngine,
  ShopPricingConfig,
  ShopSnapshot,
  TemperatureId,
  User,
  defaultDeliveryDateTime,
  getActiveTimeZone,
  orderBalanceDue,
  orderNumber,
  peso,
  processingStepLabel,
  setActiveTimeZone,
} from './engine/shopEngine';
import { apiFetch } from './engine/apiClient';
import { AquaLogo } from './components/AquaLogo';
import {
  LanguageSelector,
  LiveDateTimeBadge,
  ThemeMode,
  ThemeToggle,
} from './components/Controls';
import { LoginView } from './components/LoginView';
import {
  AddCustomerModal,
  ChangePasswordModal,
  ConfirmModal,
  CustomerInfoModal,
  DeliveryScheduleModal,
  OwnerRecoveryModal,
  PaymentModal,
  ReceiptModal,
  ScanTicketModal,
} from './components/Modals';
import { DashboardPage, NavTab, NewOrderPage } from './components/DashboardAndOrderPages';
import { InventoryPage } from './components/InventoryPage';
import { DeliveriesPage } from './components/DeliveriesPage';
import { ExpensesPage } from './components/ExpensesPage';
import { PriceListPage } from './components/PriceListPage';
import { StaffUsersPage } from './components/StaffUsersPage';
import { OrderTrackingPage } from './components/OrderTrackingPage';
import { NotificationsPage, SmsGatewayStatus } from './components/NotificationsPage';
import {
  CustomersPage,
  MachinesPage,
  OrdersPage,
  ReportsPage,
} from './components/OperationsPages';

type ToastState = { message: string; isError: boolean } | null;

type PaymentRequest = {
  order: Order;
  title: string;
  allowLater: boolean;
  requireFullPayment?: boolean;
  afterSuccess: 'receipt_and_machines' | 'deliver' | 'refresh';
  verifiedPickup?: boolean;
};

type ConfirmRequest =
  | { kind: 'void'; order: Order }
  | { kind: 'reset' }
  | { kind: 'logout' };

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('aquacare_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage access issues
    }
    return 'light';
  });

  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('aquacare_lang');
      if (saved === 'en' || saved === 'tl' || saved === 'ceb') return saved;
    } catch {
      // ignore storage access issues
    }
    return 'en';
  });

  const [timeZone] = useState<string>(() => getActiveTimeZone());

  const [user, setUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('aquacare_auth_token');
    } catch {
      return null;
    }
  });
  const [restoringSession, setRestoringSession] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem('aquacare_auth_token'));
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTab] = useState<NavTab>('Dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const shopRef = useRef<ShopEngine>(new ShopEngine());
  const shop = shopRef.current;
  const [tickVersion, setTickVersion] = useState(0);

  const [paymentModal, setPaymentModal] = useState<PaymentRequest | null>(null);
  const [receiptModal, setReceiptModal] = useState<{
    order: Order;
    tab: 'receipt' | 'tags';
  } | null>(null);
  const [deliveryModalOrder, setDeliveryModalOrder] = useState<Order | null>(null);
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [changePwOpen, setChangePwOpen] = useState(false);
  const [recoveryCodeOpen, setRecoveryCodeOpen] = useState(false);
  const [recoveryConfigured, setRecoveryConfigured] = useState(true);
  const [addCustomerOpen, setAddCustomerOpen] = useState(false);
  const [viewingCustomer, setViewingCustomer] = useState<CustomerProfile | null>(null);
  const [prefillCustomer, setPrefillCustomer] = useState<{
    name: string;
    contact: string;
    address: string;
  } | null>(null);
  const [notifTarget, setNotifTarget] = useState<{
    orderId: number | null;
    type: NotificationType;
  } | null>(null);
  const [confirmModal, setConfirmModal] = useState<ConfirmRequest | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const [smsStatus, setSmsStatus] = useState<SmsGatewayStatus>({
    configured: false,
    provider: 'none',
    senderLabel: '',
  });
  const [serverNotifications, setServerNotifications] = useState<NotificationRecord[]>([]);
  const [dbEngine, setDbEngine] = useState<'sqlite' | 'mysql'>('sqlite');
  const [autoSmsOnReady, setAutoSmsOnReady] = useState<boolean>(true);
  const autoSentReadyIdsRef = useRef<Set<number>>(new Set());
  const shopHydratedRef = useRef<boolean>(false);
  const saveDirtyRef = useRef<boolean>(false);
  const saveTimerRef = useRef<number | null>(null);
  const lastTickSaveRef = useRef<number>(0);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('aquacare_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('aquacare_lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    setActiveTimeZone(timeZone);
    forceRefresh();
  }, [timeZone]);

  useEffect(() => {
    if (!authToken || user) {
      setRestoringSession(false);
      return;
    }
    let cancelled = false;
    void apiFetch('api/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: User } | null) => {
        if (cancelled) return;
        if (data?.user) {
          setUser(data.user);
        } else {
          try {
            localStorage.removeItem('aquacare_auth_token');
          } catch {
            // ignore
          }
          setAuthToken(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          try {
            localStorage.removeItem('aquacare_auth_token');
          } catch {
            // ignore
          }
          setAuthToken(null);
        }
      })
      .finally(() => {
        if (!cancelled) setRestoringSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, user]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(id);
  }, [toast]);

  const anyModalOpen = Boolean(
    paymentModal ||
      receiptModal ||
      deliveryModalOrder ||
      scanModalOpen ||
      changePwOpen ||
      recoveryCodeOpen ||
      addCustomerOpen ||
      viewingCustomer ||
      confirmModal
  );

  const flushShopState = async (tokenOverride?: string, useKeepalive = false) => {
    const activeToken = tokenOverride ?? authToken;
    if (!activeToken || !shopHydratedRef.current) return;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    saveDirtyRef.current = false;
    lastTickSaveRef.current = Date.now();
    try {
      await apiFetch('api/shop/state', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify(shop.exportSnapshot()),
        keepalive: useKeepalive,
      });
    } catch {
      saveDirtyRef.current = true;
    }
  };

  const scheduleShopSave = (immediate = false) => {
    if (!authToken || !shopHydratedRef.current) return;
    saveDirtyRef.current = true;
    if (immediate) {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        void flushShopState();
      }, 60);
      return;
    }
    const elapsed = Date.now() - lastTickSaveRef.current;
    if (elapsed >= 15000 && saveTimerRef.current === null) {
      saveTimerRef.current = window.setTimeout(() => {
        void flushShopState();
      }, 500);
    }
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!shop.paused && !anyModalOpen) {
        shop.tick(SPEEDS[shop.speedIdx]);
        setTickVersion((v) => v + 1);
        scheduleShopSave(false);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [shop, anyModalOpen, authToken]);

  useEffect(() => {
    const flushNow = () => {
      if (saveDirtyRef.current && authToken && shopHydratedRef.current) {
        void flushShopState(authToken, true);
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushNow();
      }
    };
    window.addEventListener('pagehide', flushNow);
    window.addEventListener('beforeunload', flushNow);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      window.removeEventListener('beforeunload', flushNow);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [authToken]);

  const notify = (message: string, isError = false) => {
    setToast({ message, isError });
  };

  const forceRefresh = () => setTickVersion((v) => v + 1);

  useEffect(() => {
    if (!authToken) {
      shopHydratedRef.current = false;
      saveDirtyRef.current = false;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      setSmsStatus({ configured: false, provider: 'none', senderLabel: '' });
      setServerNotifications([]);
      return;
    }
    let cancelled = false;
    const headers = { Authorization: `Bearer ${authToken}` };

    void apiFetch('api/shop/state', { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { engine?: string; snapshot?: Partial<ShopSnapshot> } | null) => {
        if (!cancelled && data?.snapshot) {
          shop.loadSnapshot(data.snapshot);
          if (data.engine === 'mysql' || data.engine === 'sqlite') {
            setDbEngine(data.engine);
          }
          shopHydratedRef.current = true;
          lastTickSaveRef.current = Date.now();
          forceRefresh();
        } else if (!cancelled) {
          shopHydratedRef.current = true;
        }
      })
      .catch(() => {
        if (!cancelled) {
          shopHydratedRef.current = true;
        }
      });

    void apiFetch('api/sms/status', { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data.configured === 'boolean') {
          setSmsStatus(data as SmsGatewayStatus);
        }
      })
      .catch(() => {
        // ignore transient errors
      });

    void apiFetch('api/notifications', { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.notifications)) {
          const parsed = (data.notifications as Array<Record<string, unknown>>).map((n) => ({
            id: Number(n.id),
            orderId: Number(n.orderId),
            orderNo: String(n.orderNo || ''),
            customerName: String(n.customerName || ''),
            contact: String(n.contact || ''),
            type: (n.type as NotificationType) || 'READY_FOR_PICKUP',
            channel: (n.channel as NotificationRecord['channel']) || 'LOG_ONLY',
            status: (n.status as NotificationRecord['status']) || 'LOGGED',
            provider: (n.provider as NotificationRecord['provider']) || 'none',
            errorReason: typeof n.errorReason === 'string' ? n.errorReason : undefined,
            message: String(n.message || ''),
            sentBy: String(n.sentBy || ''),
            sentAt: new Date(String(n.sentAt || new Date().toISOString())),
          }));
          setServerNotifications(parsed);
        }
      })
      .catch(() => {
        // ignore transient errors
      });

    void apiFetch('api/auth/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { recoveryConfigured?: boolean } | null) => {
        if (!cancelled && data && typeof data.recoveryConfigured === 'boolean') {
          setRecoveryConfigured(data.recoveryConfigured);
        }
      })
      .catch(() => {
        // ignore transient errors
      });

    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const dispatchOrderSms = async (params: {
    order: Order;
    type: NotificationType;
    message: string;
    mode: 'GATEWAY' | 'PHONE_SMS' | 'LOG_ONLY';
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!authToken) {
      shop.sendNotification({
        order: params.order,
        type: params.type,
        message: params.message,
        sentBy: user?.displayName || 'Staff',
        channel: params.mode === 'PHONE_SMS' ? 'PHONE_SMS' : 'LOG_ONLY',
        status: params.mode === 'PHONE_SMS' ? 'OPENED_IN_PHONE' : 'LOGGED',
      });
      forceRefresh();
      return { ok: true };
    }

    try {
      const resp = await apiFetch('api/sms/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          orderId: params.order.id,
          orderNo: orderNumber(params.order),
          customerName: params.order.customerName,
          to: params.order.contact,
          type: params.type,
          message: params.message,
          mode: params.mode,
        }),
      });
      const data = (await resp.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        details?: string;
        notification?: Record<string, unknown>;
      } | null;

      if (data?.notification) {
        const n = data.notification;
        const rec: NotificationRecord = {
          id: Number(n.id),
          orderId: Number(n.orderId),
          orderNo: String(n.orderNo || ''),
          customerName: String(n.customerName || ''),
          contact: String(n.contact || ''),
          type: (n.type as NotificationType) || params.type,
          channel: (n.channel as NotificationRecord['channel']) || 'LOG_ONLY',
          status: (n.status as NotificationRecord['status']) || 'LOGGED',
          provider: (n.provider as NotificationRecord['provider']) || 'none',
          errorReason: typeof n.errorReason === 'string' ? n.errorReason : undefined,
          message: String(n.message || params.message),
          sentBy: String(n.sentBy || user?.displayName || 'Staff'),
          sentAt: new Date(String(n.sentAt || new Date().toISOString())),
        };
        setServerNotifications((prev) => [rec, ...prev]);
        shop.sendNotification({
          order: params.order,
          type: rec.type,
          message: rec.message,
          sentBy: rec.sentBy,
          channel: rec.channel,
          status: rec.status,
          provider: rec.provider,
          errorReason: rec.errorReason,
        });
        forceRefresh();
      }

      if (!resp.ok) {
        return { ok: false, error: data?.details || data?.error || 'Request failed' };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
    }
  };

  useEffect(() => {
    if (!authToken || !smsStatus.configured || !autoSmsOnReady) return;
    for (const o of shop.orders) {
      if (o.state === 'READY' && !autoSentReadyIdsRef.current.has(o.id)) {
        autoSentReadyIdsRef.current.add(o.id);
        const dueAmt = orderBalanceDue(o);
        const amountStr =
          !o.paid && o.amountPaid > 0
            ? `${peso(o.total)} (${t.balanceDueInline(peso(dueAmt))})`
            : peso(o.total);
        const readyText = t.notifTemplateReady(
          orderNumber(o),
          o.customerName,
          amountStr,
          o.paid
        );
        void dispatchOrderSms({
          order: o,
          type: 'READY_FOR_PICKUP',
          message: readyText,
          mode: 'GATEWAY',
        }).then((res) => {
          if (res.ok) {
            notify(t.smsAutoReadySuccess(orderNumber(o), o.contact));
          }
        });
      }
    }
  }, [tickVersion, authToken, smsStatus.configured, autoSmsOnReady]);

  const handleLogin = (loggedUser: User, token: string) => {
    try {
      localStorage.setItem('aquacare_auth_token', token);
    } catch {
      // ignore
    }
    setUser(loggedUser);
    setAuthToken(token);
    setActiveTab('Dashboard');
    setMobileNavOpen(false);
  };

  const handleLogout = () => {
    const tokenToRevoke = authToken;
    if (tokenToRevoke) {
      if (saveDirtyRef.current && shopHydratedRef.current) {
        void flushShopState(tokenToRevoke, true);
      }
      void apiFetch('api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenToRevoke}` },
      }).catch(() => {
        // ignore network errors during client logout
      });
    }
    try {
      localStorage.removeItem('aquacare_auth_token');
    } catch {
      // ignore
    }
    shopHydratedRef.current = false;
    saveDirtyRef.current = false;
    shop.reset(false);
    setUser(null);
    setAuthToken(null);
    setServerNotifications([]);
    autoSentReadyIdsRef.current.clear();
    setPaymentModal(null);
    setReceiptModal(null);
    setDeliveryModalOrder(null);
    setScanModalOpen(false);
    setChangePwOpen(false);
    setRecoveryCodeOpen(false);
    setAddCustomerOpen(false);
    setViewingCustomer(null);
    setPrefillCustomer(null);
    setNotifTarget(null);
    setConfirmModal(null);
    setToast(null);
  };

  const handleCreateOrder = (params: {
    customerName: string;
    contact: string;
    serviceId: ServiceId;
    temperature: TemperatureId;
    weightKg: number;
    itemCount: number;
    addOns?: AddOnId[];
    notes: string;
    fulfillment: FulfillmentMode;
    address: string;
    rider: string;
    deliveryTime: string;
  }) => {
    const order = shop.addOrder(params);
    scheduleShopSave(true);
    forceRefresh();
    setPaymentModal({
      order,
      title: t.collectPaymentTitle,
      allowLater: true,
      afterSuccess: 'receipt_and_machines',
    });
  };

  const handlePaymentConfirm = (method: PayMethodId, amountPaid: number, msg: string) => {
    if (!paymentModal) return;
    const { order, afterSuccess, verifiedPickup } = paymentModal;
    shop.recordPayment(order, method, amountPaid);
    setPaymentModal(null);
    notify(msg);

    if (afterSuccess === 'receipt_and_machines') {
      setReceiptModal({ order, tab: 'receipt' });
      setActiveTab('Machines');
    } else if (afterSuccess === 'deliver') {
      shop.deliver(order, Boolean(verifiedPickup));
      notify(t.infoDelivered(orderNumber(order), order.customerName));
    }
    scheduleShopSave(true);
    forceRefresh();
  };

  const handlePaymentDismiss = () => {
    if (!paymentModal) return;
    const { order, afterSuccess } = paymentModal;
    setPaymentModal(null);
    if (afterSuccess === 'receipt_and_machines') {
      setReceiptModal({ order, tab: 'receipt' });
      setActiveTab('Machines');
    } else if (afterSuccess === 'deliver') {
      notify(t.errDeliveryCancelled, true);
    }
    forceRefresh();
  };

  const handleMarkDelivered = (order: Order, verifiedPickup = false) => {
    if (!order.paid) {
      setPaymentModal({
        order,
        title: t.finalPaymentTitle,
        allowLater: false,
        requireFullPayment: true,
        afterSuccess: 'deliver',
        verifiedPickup,
      });
      return;
    }
    shop.deliver(order, verifiedPickup);
    notify(t.infoDelivered(orderNumber(order), order.customerName));
    scheduleShopSave(true);
    forceRefresh();
  };

  const handleUpdateProcessingStep = (
    order: Order,
    step: 'RECEIVED' | 'WASHING' | 'DRYING' | 'IRONING' | 'READY'
  ) => {
    shop.setProcessingStep(order, step);
    notify(t.processingUpdatedMsg(orderNumber(order), processingStepLabel(step, t)));
    scheduleShopSave(true);
    forceRefresh();
  };

  const openNotificationsForOrder = (order: Order, type?: NotificationType) => {
    const resolvedType: NotificationType =
      type || (order.fulfillment === 'PICKUP_DELIVERY' ? 'DELIVERY_UPDATE' : 'READY_FOR_PICKUP');
    setNotifTarget({ orderId: order.id, type: resolvedType });
    setActiveTab('Notifications');
    setMobileNavOpen(false);
  };

  const handleConfirmAction = () => {
    if (!confirmModal) return;
    if (confirmModal.kind === 'void') {
      shop.voidOrder(confirmModal.order);
      setConfirmModal(null);
      scheduleShopSave(true);
      forceRefresh();
    } else if (confirmModal.kind === 'reset') {
      shop.reset(true);
      setConfirmModal(null);
      notify(t.infoDataCleared);
      scheduleShopSave(true);
      forceRefresh();
    } else if (confirmModal.kind === 'logout') {
      setConfirmModal(null);
      handleLogout();
    }
  };

  if (restoringSession) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] text-slate-600 dark:bg-[#0B1120] dark:text-slate-300 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <AquaLogo size={56} />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        t={t}
        lang={lang}
        onLangChange={setLang}
        timeZone={timeZone}
        theme={theme}
        onThemeToggle={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        onLogin={handleLogin}
      />
    );
  }

  const lowStockCount = shop.lowStockItems().length;
  const activeDeliveryCount = shop.orders.filter(
    (o) =>
      o.fulfillment === 'PICKUP_DELIVERY' &&
      o.state !== 'VOID' &&
      o.dispatchStatus !== 'DELIVERED'
  ).length;

  type NavItem = {
    id: NavTab;
    label: string;
    icon: React.ReactNode;
    adminOnly?: boolean;
    badge?: number;
  };

  const readyOrdersCount = shop.orders.filter((o) => o.state === 'READY').length;

  const operationsNav: NavItem[] = [
    { id: 'Dashboard', label: t.navDashboard, icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'New Order', label: t.navNewOrder, icon: <PlusCircle className="h-4 w-4" /> },
    { id: 'Orders', label: t.navOrders, icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'Tracking', label: t.navTracking, icon: <SearchCheck className="h-4 w-4" /> },
    { id: 'Machines', label: t.navMachines, icon: <Cpu className="h-4 w-4" /> },
    { id: 'Customers', label: t.navCustomers, icon: <Users className="h-4 w-4" /> },
    {
      id: 'Notifications',
      label: t.navNotifications,
      icon: <Bell className="h-4 w-4" />,
      badge: readyOrdersCount,
    },
  ];

  const managementNav: NavItem[] = [
    {
      id: 'Deliveries',
      label: t.navDeliveries,
      icon: <Bike className="h-4 w-4" />,
      badge: activeDeliveryCount,
    },
    {
      id: 'Inventory',
      label: t.navInventory,
      icon: <Package className="h-4 w-4" />,
      badge: lowStockCount,
    },
    { id: 'Expenses', label: t.navExpenses, icon: <Wallet className="h-4 w-4" /> },
    { id: 'Price List', label: t.navPriceList, icon: <Tags className="h-4 w-4" /> },
    { id: 'Users', label: t.navUsers, icon: <ShieldCheck className="h-4 w-4" />, adminOnly: true },
    { id: 'Reports', label: t.navReports, icon: <BarChart3 className="h-4 w-4" />, adminOnly: true },
  ];

  const allNavItems = [...operationsNav, ...managementNav];
  const currentTabLabel =
    allNavItems.find((n) => n.id === activeTab)?.label || t.navDashboard;
  const userDisplay = user.displayName;
  const userRoleLabel = user.role === 'Admin' ? t.roleAdmin : t.roleStaff;

  const renderNavButton = (item: NavItem) => {
    const locked = Boolean(item.adminOnly && user.role !== 'Admin');
    const active = !locked && activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        aria-disabled={locked || undefined}
        onClick={() => {
          if (locked) {
            notify(t.adminOnlyLockedMsg, true);
            return;
          }
          setActiveTab(item.id);
          setMobileNavOpen(false);
        }}
        className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors whitespace-nowrap ${
          locked
            ? 'font-medium text-slate-400 hover:bg-slate-50 dark:text-slate-500 dark:hover:bg-slate-800/40 cursor-not-allowed'
            : active
            ? 'bg-sky-50 font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 cursor-pointer'
            : 'font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70 cursor-pointer'
        }`}
      >
        <span
          className={
            locked
              ? 'text-slate-400 dark:text-slate-600'
              : active
              ? 'text-sky-600 dark:text-sky-400'
              : 'text-slate-500 dark:text-slate-400'
          }
        >
          {item.icon}
        </span>
        <span className="truncate flex-1 text-left">{item.label}</span>
        {locked ? (
          <Lock
            className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-600"
            aria-hidden="true"
          />
        ) : (
          item.badge !== undefined &&
          item.badge > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-amber-100 px-1.5 text-[11px] font-bold text-amber-800 tabular-nums dark:bg-amber-950/80 dark:text-amber-300">
              {item.badge}
            </span>
          )
        )}
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      <div className="flex items-center gap-3 px-5 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800/80">
        <AquaLogo size={44} className="shrink-0" />
        <div className="min-w-0">
          <p className="font-display text-base font-bold text-sky-700 dark:text-sky-400 truncate">
            {t.business}
          </p>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
            Laundry System
          </p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto" aria-label="Primary Navigation">
        <div className="space-y-1">{operationsNav.map(renderNavButton)}</div>

        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <p className="px-3.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {t.navManagementSection}
          </p>
          <div className="space-y-1">{managementNav.map(renderNavButton)}</div>
        </div>
      </nav>

      <div className="border-t border-slate-200 p-4 space-y-3 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-600 font-display text-sm font-bold text-white dark:bg-sky-500 dark:text-slate-950">
            {userDisplay.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{userDisplay}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{userRoleLabel}</p>
          </div>
        </div>

        <div className="space-y-2">
          {!user.isEnvManaged && authToken && (
            <button
              type="button"
              onClick={() => setChangePwOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>{t.changePwBtn}</span>
            </button>
          )}

          {user.role === 'Admin' && authToken && (
            <button
              type="button"
              onClick={() => setRecoveryCodeOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              <span className="truncate">{t.manageRecoveryBtn}</span>
              {!recoveryConfigured && (
                <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setConfirmModal({ kind: 'logout' })}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t.logOut}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-slate-800 dark:bg-[#0B1120] dark:text-slate-100 flex transition-colors">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 no-print">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] h-full border-r border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label={t.closeBtn}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-5 py-3 dark:border-slate-800 dark:bg-slate-900 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="md:hidden rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 truncate">
              {currentTabLabel}
            </h1>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 min-w-0">
            <ThemeToggle
              theme={theme}
              onToggle={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              t={t}
            />
            <LanguageSelector lang={lang} onChange={setLang} t={t} />
            <LiveDateTimeBadge timeZone={timeZone} className="hidden lg:inline-flex" />
            <button
              type="button"
              onClick={() => setScanModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ScanLine className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              <span>{t.scanTicketBtn}</span>
            </button>
            {activeTab !== 'New Order' && (
              <button
                type="button"
                onClick={() => setActiveTab('New Order')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.newOrderAction.replace(/^\+\s*/, '')}</span>
              </button>
            )}
          </div>
        </header>

        {toast && (
          <div className="px-5 pt-4 no-print">
            <div
              role="status"
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
                toast.isError
                  ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {toast.isError ? (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                <span>{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label={t.closeBtn}
                className="rounded-md p-1 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-5 sm:p-7 max-w-[1400px] w-full mx-auto">
          {activeTab === 'Dashboard' && (
            <DashboardPage
              shop={shop}
              tickVersion={tickVersion}
              t={t}
              onNavigate={setActiveTab}
              onInspectOrder={(o) => setReceiptModal({ order: o, tab: 'receipt' })}
            />
          )}

          {activeTab === 'New Order' && (
            <NewOrderPage
              shop={shop}
              t={t}
              prefillCustomer={prefillCustomer}
              onConsumePrefill={() => setPrefillCustomer(null)}
              onCreateOrder={handleCreateOrder}
              onNotify={notify}
            />
          )}

          {activeTab === 'Orders' && (
            <OrdersPage
              shop={shop}
              user={user}
              tickVersion={tickVersion}
              t={t}
              onCollectPayment={(o) =>
                setPaymentModal({
                  order: o,
                  title: t.collectPaymentTitle,
                  allowLater: false,
                  afterSuccess: 'refresh',
                })
              }
              onMarkDelivered={(o) => handleMarkDelivered(o, false)}
              onUpdateProcessingStep={handleUpdateProcessingStep}
              onViewReceipt={(o, tab = 'receipt') => setReceiptModal({ order: o, tab })}
              onScheduleDelivery={(o) => setDeliveryModalOrder(o)}
              onNotifyCustomer={(o) => openNotificationsForOrder(o)}
              onRequestVoid={(o) => setConfirmModal({ kind: 'void', order: o })}
              onOpenScanModal={() => setScanModalOpen(true)}
              onNotify={notify}
            />
          )}

          {activeTab === 'Tracking' && (
            <OrderTrackingPage
              shop={shop}
              tickVersion={tickVersion}
              t={t}
              onOpenScanModal={() => setScanModalOpen(true)}
              onViewReceipt={(o, tab = 'receipt') => setReceiptModal({ order: o, tab })}
              onNotifyOrder={(o) => openNotificationsForOrder(o)}
              onUpdateStep={handleUpdateProcessingStep}
              onMarkDelivered={(o) => handleMarkDelivered(o, false)}
            />
          )}

          {activeTab === 'Machines' && (
            <MachinesPage
              shop={shop}
              tickVersion={tickVersion}
              t={t}
              onTogglePause={() => {
                shop.paused = !shop.paused;
                scheduleShopSave(true);
                forceRefresh();
              }}
              onChangeSpeed={(idx) => {
                shop.speedIdx = idx;
                scheduleShopSave(true);
                forceRefresh();
              }}
            />
          )}

          {activeTab === 'Customers' && (
            <CustomersPage
              shop={shop}
              tickVersion={tickVersion}
              t={t}
              onAddCustomer={() => setAddCustomerOpen(true)}
              onViewCustomer={(profile) => setViewingCustomer(profile)}
            />
          )}

          {activeTab === 'Deliveries' && (
            <DeliveriesPage
              shop={shop}
              tickVersion={tickVersion}
              t={t}
              onEditSchedule={(o) => setDeliveryModalOrder(o)}
              onDispatchRider={(o) => {
                shop.dispatchRider(o);
                notify(t.infoRiderDispatched(orderNumber(o), o.rider));
                scheduleShopSave(true);
                forceRefresh();
              }}
              onMarkDelivered={(o) => handleMarkDelivered(o, false)}
              onSendDeliveryUpdate={(o) => openNotificationsForOrder(o, 'DELIVERY_UPDATE')}
              onOpenScanModal={() => setScanModalOpen(true)}
              onNotify={notify}
            />
          )}

          {activeTab === 'Notifications' && (
            <NotificationsPage
              shop={shop}
              tickVersion={tickVersion}
              preselectedOrderId={notifTarget?.orderId ?? null}
              preselectedType={notifTarget?.type}
              t={t}
              smsStatus={smsStatus}
              history={authToken ? serverNotifications : shop.notificationsNewestFirst()}
              autoSmsOnReady={autoSmsOnReady}
              onToggleAutoSmsOnReady={setAutoSmsOnReady}
              onDispatchSms={dispatchOrderSms}
              onNotify={notify}
            />
          )}

          {activeTab === 'Inventory' && (
            <InventoryPage
              shop={shop}
              tickVersion={tickVersion}
              t={t}
              onRestock={(id, amount) => {
                shop.restockSupply(id, amount);
                scheduleShopSave(true);
                forceRefresh();
              }}
              onUpdateThreshold={(id, threshold) => {
                shop.updateSupplyThreshold(id, threshold);
                scheduleShopSave(true);
                forceRefresh();
              }}
              onNotify={notify}
            />
          )}

          {activeTab === 'Expenses' && (
            <ExpensesPage
              shop={shop}
              user={user}
              tickVersion={tickVersion}
              t={t}
              onAddExpense={(params) => {
                shop.addExpense(params);
                scheduleShopSave(true);
                forceRefresh();
              }}
              onDeleteExpense={(id, desc) => {
                if (shop.deleteExpense(id)) {
                  notify(t.expDeletedMsg(desc));
                  scheduleShopSave(true);
                  forceRefresh();
                }
              }}
              onNotify={notify}
            />
          )}

          {activeTab === 'Price List' && (
            <PriceListPage
              shop={shop}
              user={user}
              tickVersion={tickVersion}
              t={t}
              onSavePricing={(next: ShopPricingConfig) => {
                shop.updatePricing(next, user.displayName);
                scheduleShopSave(true);
                forceRefresh();
              }}
              onResetPricing={() => {
                shop.resetPricing(user.displayName);
                scheduleShopSave(true);
                forceRefresh();
              }}
              onNotify={notify}
            />
          )}

          {activeTab === 'Users' && user.role === 'Admin' && authToken && (
            <StaffUsersPage
              currentUser={user}
              token={authToken}
              t={t}
              onLogAction={(fmt) => {
                shop.recordUserLog(fmt);
                forceRefresh();
              }}
              onNotify={notify}
            />
          )}

          {activeTab === 'Reports' && user.role === 'Admin' && (
            <ReportsPage
              shop={shop}
              tickVersion={tickVersion}
              token={authToken}
              dbEngine={dbEngine}
              t={t}
              onRestoreSnapshot={(snapshot) => {
                shop.loadSnapshot(snapshot);
                shopHydratedRef.current = true;
                lastTickSaveRef.current = Date.now();
                forceRefresh();
              }}
              onRequestReset={() => setConfirmModal({ kind: 'reset' })}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {paymentModal && (
        <PaymentModal
          order={paymentModal.order}
          title={paymentModal.title}
          allowLater={paymentModal.allowLater}
          requireFullPayment={paymentModal.requireFullPayment}
          t={t}
          onConfirm={handlePaymentConfirm}
          onClose={handlePaymentDismiss}
        />
      )}

      {receiptModal && (
        <ReceiptModal
          order={receiptModal.order}
          initialTab={receiptModal.tab}
          t={t}
          onClose={() => setReceiptModal(null)}
        />
      )}

      {deliveryModalOrder && (
        <DeliveryScheduleModal
          order={deliveryModalOrder}
          t={t}
          defaultTime={defaultDeliveryDateTime()}
          riders={RIDERS}
          onSave={(params) => {
            shop.scheduleDelivery(deliveryModalOrder, params);
            notify(t.infoDeliveryScheduled(orderNumber(deliveryModalOrder), params.rider));
            setDeliveryModalOrder(null);
            scheduleShopSave(true);
            forceRefresh();
          }}
          onClose={() => setDeliveryModalOrder(null)}
        />
      )}

      {scanModalOpen && (
        <ScanTicketModal
          shop={shop}
          t={t}
          onDeliverOrder={(order, verifiedPickup) => {
            setScanModalOpen(false);
            handleMarkDelivered(order, Boolean(verifiedPickup));
          }}
          onViewReceipt={(order) => {
            setScanModalOpen(false);
            setReceiptModal({ order, tab: 'receipt' });
          }}
          onClose={() => setScanModalOpen(false)}
        />
      )}

      {changePwOpen && authToken && (
        <ChangePasswordModal
          token={authToken}
          user={user}
          t={t}
          onSuccess={(newToken, updatedUser) => {
            try {
              localStorage.setItem('aquacare_auth_token', newToken);
            } catch {
              // ignore
            }
            setAuthToken(newToken);
            setUser(updatedUser);
            setChangePwOpen(false);
            notify(t.changePwSuccess);
          }}
          onClose={() => setChangePwOpen(false)}
        />
      )}

      {recoveryCodeOpen && authToken && user.role === 'Admin' && (
        <OwnerRecoveryModal
          token={authToken}
          user={user}
          recoveryConfigured={recoveryConfigured}
          t={t}
          onSaved={() => {
            setRecoveryConfigured(true);
            setRecoveryCodeOpen(false);
            notify(t.manageRecoverySavedMsg);
          }}
          onClose={() => setRecoveryCodeOpen(false)}
        />
      )}

      {addCustomerOpen && (
        <AddCustomerModal
          t={t}
          onSave={(params) => {
            const res = shop.addCustomer(params);
            if (!res.created) return false;
            setAddCustomerOpen(false);
            notify(t.customerAddedMsg(res.customer.name));
            scheduleShopSave(true);
            forceRefresh();
            return true;
          }}
          onClose={() => setAddCustomerOpen(false)}
        />
      )}

      {viewingCustomer && (
        <CustomerInfoModal
          profile={viewingCustomer}
          t={t}
          onStartNewOrder={(profile) => {
            setPrefillCustomer({
              name: profile.name,
              contact: profile.contact,
              address: profile.address,
            });
            setViewingCustomer(null);
            setActiveTab('New Order');
          }}
          onViewOrderReceipt={(order) => {
            setViewingCustomer(null);
            setReceiptModal({ order, tab: 'receipt' });
          }}
          onClose={() => setViewingCustomer(null)}
        />
      )}

      {confirmModal && (
        <ConfirmModal
          title={
            confirmModal.kind === 'void'
              ? t.voidConfirmTitle
              : confirmModal.kind === 'logout'
              ? t.logoutConfirmTitle
              : t.resetConfirmTitle
          }
          body={
            confirmModal.kind === 'void'
              ? t.voidConfirmBody(
                  orderNumber(confirmModal.order),
                  confirmModal.order.customerName,
                  confirmModal.order.amountPaid > 0
                )
              : confirmModal.kind === 'logout'
              ? t.logoutConfirmBody
              : t.resetConfirmBody
          }
          confirmLabel={
            confirmModal.kind === 'void'
              ? t.confirmYesVoid
              : confirmModal.kind === 'logout'
              ? t.confirmYesLogout
              : t.confirmYesReset
          }
          cancelLabel={t.cancelBtn}
          onConfirm={handleConfirmAction}
          onCancel={() => setConfirmModal(null)}
        />
      )}
    </div>
  );
}
