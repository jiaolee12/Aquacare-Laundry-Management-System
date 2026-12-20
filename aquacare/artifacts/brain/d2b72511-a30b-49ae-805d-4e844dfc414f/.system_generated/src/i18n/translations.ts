export type Language = 'en' | 'tl' | 'ceb';

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: 'English',
  tl: 'Tagalog',
  ceb: 'Bisaya',
};

export interface Translations {
  // Brand & Shell
  business: string;
  tagline: string;
  simClock: string;
  dayPrefix: string;
  newOrderAction: string;
  logOut: string;
  lightMode: string;
  nightMode: string;
  languageLabel: string;
  timeZoneLabel: string;
  dateTimeLabel: string;

  // Navigation
  navDashboard: string;
  navNewOrder: string;
  navOrders: string;
  navTracking: string;
  navMachines: string;
  navCustomers: string;
  navDeliveries: string;
  navNotifications: string;
  navInventory: string;
  navExpenses: string;
  navPriceList: string;
  navUsers: string;
  navReports: string;
  navManagementSection: string;
  adminOnlyLockedMsg: string;

  // Roles & Auth
  roleAdmin: string;
  roleStaff: string;
  userAdminDisplay: string;
  userStaffDisplay: string;
  signInTitle: string;
  signInSubtitle: string;
  username: string;
  password: string;
  signInBtn: string;
  errWrongCreds: string;
  errAccountDisabled: string;
  errLockout: string;
  errServerError: string;
  setupTitle: string;
  setupSubtitle: string;
  setupDisplayNamePlaceholder: string;
  setupConfirmPassword: string;
  setupCreateAdminBtn: string;
  setupErrPasswordMismatch: string;
  setupErrPasswordMin: string;
  setupErrUsernameFormat: string;
  envAdminNotice: string;
  setupRecoveryLabel: string;
  setupRecoveryPlaceholder: string;
  setupRecoveryHint: string;
  setupGenerateBtn: string;
  setupCopyBtn: string;
  setupCopiedBtn: string;
  setupErrRecoveryMin: string;
  forgotCredsLink: string;
  recoveryTitle: string;
  recoverySubtitle: string;
  recoveryCodeLabel: string;
  recoveryCodePlaceholder: string;
  recoveryNewUsernameLabel: string;
  recoveryNewPasswordLabel: string;
  recoveryConfirmPasswordLabel: string;
  recoverySubmitBtn: string;
  recoveryBackToLogin: string;
  recoveryErrInvalidCode: string;
  recoveryErrNotConfigured: string;
  recoveryErrUsernameTaken: string;
  recoveryNotConfiguredHint: string;
  manageRecoveryBtn: string;
  manageRecoveryTitle: string;
  manageRecoveryDesc: string;
  manageRecoveryConfigured: string;
  manageRecoveryMissing: string;
  manageRecoveryCurrentPwLabel: string;
  manageRecoveryNewCodeLabel: string;
  manageRecoverySaveBtn: string;
  manageRecoverySavedMsg: string;

  // Stages & Machines
  stageWash: string;
  stageDry: string;
  stageIron: string;
  machineWasher: string;
  machineDryer: string;
  machineIron: string;
  washersPlural: string;
  dryersPlural: string;
  ironingPlural: string;

  // Services
  svcWashOnly: string;
  svcDryOnly: string;
  svcIronOnly: string;
  svcWashDry: string;
  svcWashDryIron: string;
  svcFull: string;
  svcFullPerks: string;

  // Temperatures & Payment Methods
  tempCold: string;
  tempWarm: string;
  tempHot: string;
  payCash: string;
  payCard: string;
  payEwallet: string;

  // Statuses
  statusOpen: string;
  statusReady: string;
  statusDelivered: string;
  statusVoid: string;
  paidLabel: string;
  unpaidLabel: string;
  dueSuffix: string;

  // Dashboard
  ordersToday: string;
  inProcess: string;
  readyForPickup: string;
  collectedToday: string;
  recentOrders: string;
  machinesRightNow: string;
  ofBusy: (busy: number, total: number) => string;
  machinesNote: (w: number, d: number, i: number) => string;
  noOrdersYet: string;
  createFirstOrder: string;

  // New Order
  newOrderHeading: string;
  newOrderSubtitle: string;
  customerName: string;
  customerNamePlaceholder: string;
  contactNumber: string;
  contactPlaceholder: string;
  serviceLabel: string;
  washTempLabel: string;
  weightKgLabel: string;
  itemCountLabel: string;
  notesOptional: string;
  notesPlaceholder: string;
  estimatedTotal: string;
  clearBtn: string;
  createAndPayBtn: string;
  errMissingNameContact: string;
  errShortContact: string;
  errZeroLoad: string;

  // Orders Page
  searchOrdersPlaceholder: string;
  exportCsv: string;
  printBtn: string;
  filterAll: string;
  filterOpen: string;
  filterReady: string;
  filterDelivered: string;
  filterVoid: string;
  periodToday: string;
  periodThisMonth: string;
  periodAllTime: string;
  colOrder: string;
  colCustomer: string;
  colDate: string;
  colTotal: string;
  colBalance: string;
  colStatus: string;
  collectPaymentBtn: string;
  markDeliveredBtn: string;
  viewReceiptBtn: string;
  voidOrderBtn: string;
  orderCountText: (n: number) => string;
  noMatchingOrders: string;
  errSelectOrderFirst: string;
  errOrderVoided: string;
  infoAlreadyPaid: (orderNo: string) => string;
  errOnlyReadyDeliver: (status: string) => string;
  errDeliveryCancelled: string;
  infoDelivered: (orderNo: string, customer: string) => string;
  errCannotVoid: string;
  voidConfirmTitle: string;
  voidConfirmBody: (orderNo: string, customer: string, paid: boolean) => string;
  confirmYesVoid: string;
  cancelBtn: string;

  // Machines Page
  simulationSpeed: string;
  minPerSec: (n: number) => string;
  pauseBtn: string;
  resumeBtn: string;
  waitingSummary: (w: number, d: number, i: number, r: number) => string;
  idleAvailable: string;
  idleLast: (last: string) => string;
  freeLabel: string;
  minLeft: (m: number) => string;
  ordersInShopTitle: string;
  colCurrentStep: string;
  colTimePos: string;
  stepProgress: (stage: string, cur: number, total: number) => string;
  runningOn: (machine: string) => string;
  waitingFor: (machine: string) => string;
  queuePos: (pos: number) => string;
  allStepsDone: string;
  readyPickupLabel: string;
  paidDeliverHint: string;
  unpaidPayHint: string;
  noActiveQueue: string;
  activityLogTitle: string;

  // Customers Page
  searchCustomersPlaceholder: string;
  colContact: string;
  colOrders: string;
  colTotalSpent: string;
  colLastOrder: string;
  noCustomersYet: string;

  // Reports Page
  totalOrders: string;
  deliveredCount: string;
  collectedAmount: string;
  stillToCollect: string;
  salesByService: string;
  colService: string;
  colSales: string;
  collectedByMethod: string;
  colPayMethod: string;
  colAmountCollected: string;
  resetAllData: string;
  resetNoteFresh: string;
  resetConfirmTitle: string;
  resetConfirmBody: string;
  confirmYesReset: string;
  logoutConfirmTitle: string;
  logoutConfirmBody: string;
  confirmYesLogout: string;
  infoDataCleared: string;

  // Payment & Receipt Modals
  collectPaymentTitle: string;
  finalPaymentTitle: string;
  amountDue: string;
  paymentMethodLabel: string;
  cashReceivedLabel: string;
  changeLabel: string;
  confirmPaymentBtn: string;
  payAtPickupBtn: string;
  payModeFullBtn: string;
  payModeDepositBtn: string;
  payDepositAmountLabel: string;
  payHalfBtn: string;
  alreadyPaidLabel: string;
  balanceDueLabel: string;
  remainingAfterPayLabel: string;
  partialStatusLabel: string;
  depositPaidSummary: (paid: string) => string;
  balanceDueInline: (due: string) => string;
  errInvalidDepositAmount: (due: string) => string;
  errEnterCash: string;
  errInsufficientCash: (due: string) => string;
  paymentReceivedMsg: (method: string, change?: string, amountPaid?: string, remainingDue?: string) => string;
  receiptModalTitle: string;
  receiptHeader: string;
  receiptOrderNo: string;
  receiptCustomer: string;
  receiptContact: string;
  receiptService: string;
  receiptSteps: string;
  receiptIncludes: string;
  receiptTemp: string;
  receiptWeight: string;
  receiptItems: string;
  receiptNotes: string;
  receiptReceived: string;
  receiptTotal: string;
  receiptAmountPaid: string;
  receiptBalanceDue: string;
  receiptStatus: string;
  receiptPayment: string;
  receiptPaidVia: (method: string) => string;
  receiptPartialPaid: (paid: string, due: string) => string;
  receiptUnpaidPickup: string;
  receiptFooter: string;
  closeBtn: string;
  okBtn: string;

  // Log events
  logCleanStart: string;
  logOrderReceived: (orderNo: string, customer: string, steps: string) => string;
  logOrderPaid: (orderNo: string, method: string) => string;
  logPartialPayment: (orderNo: string, paid: string, balance: string, method: string) => string;
  logOrderDelivered: (orderNo: string, customer: string) => string;
  logOrderVoided: (orderNo: string) => string;
  logOrderReady: (orderNo: string, customer: string, contact: string) => string;
  logFinishedStage: (orderNo: string, doneStage: string, nextStage: string) => string;
  logStartedStage: (orderNo: string, stage: string, machine: string, mins: number) => string;
  logResetAdmin: string;

  // Inventory
  invHeading: string;
  invSubtitle: string;
  invDetergent: string;
  invSoftener: string;
  invBags: string;
  invUnitMl: string;
  invUnitPcs: string;
  invCurrentStock: string;
  invMinThreshold: string;
  invTotalUsed: string;
  invStatusOk: string;
  invStatusLow: string;
  invStatusEmpty: string;
  invRestockBtn: string;
  invRestockPlaceholder: string;
  invSetThresholdBtn: string;
  invLowStockBanner: (items: string) => string;
  invManageInventory: string;
  invEstimatedUsage: (det: number, soft: number, bags: number) => string;
  invLowStockWarningNewOrder: (items: string) => string;
  invRestockedMsg: (item: string, amount: number, unit: string) => string;
  invThresholdUpdated: (item: string, threshold: number, unit: string) => string;
  invUsageRulesTitle: string;
  invUsageRulesDesc: string;
  invLastRestocked: string;
  invNeverRestocked: string;
  logLowStock: (item: string, remaining: number, unit: string) => string;
  logRestocked: (item: string, amount: number, unit: string) => string;

  // Pick-up & Delivery Scheduling
  fulfillmentLabel: string;
  fulfillmentWalkIn: string;
  fulfillmentPickupDelivery: string;
  customerAddressLabel: string;
  customerAddressPlaceholder: string;
  assignedRiderLabel: string;
  customRiderOption: string;
  customRiderPlaceholder: string;
  deliveryTimeLabel: string;
  errMissingDeliveryDetails: string;
  delHeading: string;
  delSubtitle: string;
  delScheduledCount: string;
  delEnRouteCount: string;
  delCompletedCount: string;
  delActiveRiders: string;
  delFilterAllRiders: string;
  delStatusScheduled: string;
  delStatusEnRoute: string;
  delStatusDelivered: string;
  colAddress: string;
  colRider: string;
  colDeliveryTime: string;
  colDispatch: string;
  scheduleDeliveryBtn: string;
  editScheduleBtn: string;
  dispatchRiderBtn: string;
  completeDeliveryBtn: string;
  noScheduledDeliveries: string;
  delModalTitle: string;
  delModalSave: string;
  infoDeliveryScheduled: (orderNo: string, rider: string) => string;
  infoRiderDispatched: (orderNo: string, rider: string) => string;
  receiptAddress: string;
  receiptRider: string;
  receiptDeliveryTime: string;
  logDeliveryScheduled: (orderNo: string, rider: string, time: string) => string;
  logRiderDispatched: (orderNo: string, rider: string, address: string) => string;

  // Bag Barcode / QR Tags & Claim Ticket Scanner
  bagTagTitle: string;
  bagOfTotal: (bag: number, total: number) => string;
  bagCountShort: (count: number) => string;
  claimTicketBarcode: string;
  receiptTabReceipt: string;
  receiptTabBagTags: string;
  receiptBagsTagged: string;
  scanTicketBtn: string;
  scanModalTitle: string;
  scanModalSubtitle: string;
  scanInputPlaceholder: string;
  scanLookupBtn: string;
  scanCameraStart: string;
  scanCameraStop: string;
  scanCameraUnsupported: string;
  scanCameraDenied: string;
  scanQuickTestLabel: string;
  scanNoActiveOrders: string;
  scanMatchedTitle: string;
  scanBagMatchedBadge: (bag: number, total: number, tagCode: string) => string;
  scanErrNotFound: (code: string) => string;
  scanCompletePickupBtn: string;
  scanCollectAndDeliverBtn: string;
  scanAlreadyDelivered: string;
  scanOrderVoided: string;
  scanNotReadyWarning: (status: string) => string;
  scanViewReceiptBtn: string;

  // Expense Tracking & Profit
  expHeading: string;
  expSubtitle: string;
  expCatUtilities: string;
  expCatSupplies: string;
  expCatWages: string;
  expCatOther: string;
  expCollectedSales: string;
  expGrossSales: string;
  expTotalExpenses: string;
  expNetProfit: string;
  expProfitMargin: (pct: number) => string;
  expBreakdownTitle: string;
  expFormTitle: string;
  expQuickPresetsLabel: string;
  expPresetElectricity: string;
  expPresetWater: string;
  expPresetSupplies: string;
  expPresetWages: string;
  expPresetRider: string;
  expCategoryLabel: string;
  expDescriptionLabel: string;
  expDescriptionPlaceholder: string;
  expAmountLabel: string;
  expDateLabel: string;
  expNotesPlaceholder: string;
  expAddBtn: string;
  expSearchPlaceholder: string;
  expColCategory: string;
  expColDescription: string;
  expColAmount: string;
  expColRecordedBy: string;
  expDeleteBtn: string;
  expNoExpenses: string;
  expCountText: (n: number) => string;
  expErrMissingDesc: string;
  expErrInvalidAmount: string;
  expAddedMsg: (desc: string, amount: string) => string;
  expDeletedMsg: (desc: string) => string;
  expReportsSummaryTitle: string;
  expShareOfTotal: (pct: number) => string;
  dashNetProfit: string;
  dashExpensesLabel: string;
  dashProfitMarginLabel: string;
  dashOpenExpenses: string;
  logExpenseAdded: (category: string, desc: string, amount: string) => string;
  logExpenseDeleted: (desc: string, amount: string) => string;

  // Staff & Roles Management
  usersHeading: string;
  usersSubtitle: string;
  usersTotalCount: string;
  usersAdminCount: string;
  usersStaffCount: string;
  usersAddFormTitle: string;
  usersDisplayNameLabel: string;
  usersPasswordMinHint: string;
  usersAddBtn: string;
  usersColAccount: string;
  usersColRole: string;
  usersColStatus: string;
  usersColActions: string;
  usersStatusActive: string;
  usersStatusDisabled: string;
  usersEnableBtn: string;
  usersDisableBtn: string;
  usersResetPwBtn: string;
  usersDeleteBtn: string;
  usersYouLabel: string;
  usersEnvManagedNote: string;
  usersAddedMsg: (name: string, role: string) => string;
  usersUpdatedMsg: (name: string) => string;
  usersRemovedMsg: (name: string) => string;
  usersResetPwTitle: string;
  usersNewPwLabel: string;
  usersSavePwBtn: string;
  usersRemoveConfirmTitle: string;
  usersRemoveConfirmBody: (name: string, username: string) => string;
  usersConfirmYesRemove: string;
  usersErrUsernameTaken: string;
  usersErrLastAdmin: string;
  usersErrSelfAction: string;
  usersErrEnvLocked: string;
  logUserAdded: (username: string, role: string) => string;
  logUserUpdated: (username: string) => string;
  logUserRemoved: (username: string) => string;

  // Staff Self-Service Change Password
  changePwBtn: string;
  changePwTitle: string;
  changePwCurrentLabel: string;
  changePwNewLabel: string;
  changePwConfirmLabel: string;
  changePwSaveBtn: string;
  changePwSuccess: string;
  changePwErrWrongCurrent: string;

  // Granular Processing & Statuses
  stepReceived: string;
  stepWashing: string;
  stepDrying: string;
  stepIroning: string;
  stepReady: string;
  stepDelivered: string;
  processingHeading: string;
  markReceivedBtn: string;
  markWashingBtn: string;
  markDryingBtn: string;
  markIroningBtn: string;
  markReadyBtn: string;
  processingUpdatedMsg: (orderNo: string, stage: string) => string;
  logProcessingUpdated: (orderNo: string, stage: string) => string;

  // Customer Management (Add / View Info)
  addCustomerBtn: string;
  addCustomerTitle: string;
  customerAddressOptLabel: string;
  customerNotesOptLabel: string;
  customerNotesPlaceholder: string;
  saveCustomerBtn: string;
  customerAddedMsg: (name: string) => string;
  errCustomerExists: string;
  viewCustomerBtn: string;
  customerInfoTitle: string;
  customerOrdersHeading: string;
  customerNoOrdersYet: string;
  customerNewOrderBtn: string;
  selectSavedCustomerLabel: string;
  selectSavedCustomerPlaceholder: string;
  logCustomerAdded: (name: string, contact: string) => string;

  // Payment & Claim Ticket Explicit Actions
  generateClaimTicketBtn: string;
  colPaymentStatus: string;

  // Order Tracking
  trackHeading: string;
  trackSubtitle: string;
  trackSearchPlaceholder: string;
  trackCheckBtn: string;
  trackScanQrBtn: string;
  trackCurrentStatusTitle: string;
  trackStepTimelineTitle: string;
  trackRecentTicketsLabel: string;
  trackNoMatch: (query: string) => string;
  trackEmptyPrompt: string;
  trackQueuePosLabel: string;
  trackMachineLabel: string;
  trackCreatedLabel: string;
  trackPaidLabel: string;
  trackDeliveredLabel: string;
  trackNotPaidYet: string;

  // Notifications & Real SMS
  notifHeading: string;
  notifSubtitle: string;
  notifTypeReady: string;
  notifTypeReminder: string;
  notifTypeDelivery: string;
  notifSelectOrderLabel: string;
  notifTypeLabel: string;
  notifMessageLabel: string;
  notifSendBtn: string;
  notifCopyBtn: string;
  notifCopiedMsg: string;
  notifSentSuccess: (orderNo: string, customer: string) => string;
  notifHistoryTitle: string;
  notifNoHistory: string;
  notifColTime: string;
  notifColType: string;
  notifColMessage: string;
  notifColSentBy: string;
  notifColDeliveryStatus: string;
  notifyCustomerBtn: string;
  sendDeliveryUpdateBtn: string;
  notifTemplateReady: (orderNo: string, customer: string, total: string, paid: boolean) => string;
  notifTemplateReminder: (orderNo: string, customer: string, total: string, paid: boolean) => string;
  notifTemplateDelivery: (
    orderNo: string,
    customer: string,
    rider: string,
    time: string,
    address: string
  ) => string;
  logNotificationSent: (type: string, orderNo: string, customer: string) => string;

  // Real SMS & Pick-up Reminders
  smsGatewayStatusLabel: string;
  smsGatewayConnected: (provider: string, sender: string) => string;
  smsGatewayNotConfigured: string;
  smsGatewaySetupHint: string;
  smsSendRealBtn: string;
  smsSendingBtn: string;
  smsOpenPhoneBtn: string;
  smsRecordOnlyBtn: string;
  smsCharCount: (chars: number, segments: number) => string;
  smsSentRealSuccess: (phone: string, provider: string) => string;
  smsFailedErr: (reason: string) => string;
  smsPhoneOpenedMsg: (phone: string) => string;
  smsInvalidPhoneErr: string;
  smsAutoOnReadyLabel: string;
  smsAutoOnReadyHint: string;
  smsAutoReadySuccess: (orderNo: string, phone: string) => string;
  pickupRemindersTitle: string;
  pickupRemindersSubtitle: string;
  pickupRemindersEmpty: string;
  pickupRemindersSendBtn: string;
  pickupRemindersSentCount: (count: number) => string;
  notifStatusSent: (provider: string) => string;
  notifStatusFailed: string;
  notifStatusPhone: string;
  notifStatusLogged: string;

  // Pickup Verification
  scanVerifyChecklistLabel: (customer: string, bags: number) => string;
  scanVerifyErrCheck: string;
  logPickupVerified: (orderNo: string, customer: string) => string;

  // Add-ons
  addOnsLabel: string;
  addOnsHint: string;
  addOnSoftener: string;
  addOnExtraRinse: string;
  addOnStainTreatment: string;
  addOnScentBooster: string;
  baseLaundryLabel: string;
  addOnsSubtotalLabel: string;
  receiptAddOns: string;

  // Database & XAMPP PHP
  dbSectionTitle: string;
  dbSectionSubtitle: string;
  dbConnectedLabel: string;
  dbEngineSqlite: string;
  dbEngineMysql: string;
  dbExportSqlBtn: string;
  dbExportingSqlBtn: string;
  dbExportSqlSuccess: string;
  dbExportSqlError: string;
  dbXamppStepsTitle: string;
  dbXamppStep1: string;
  dbXamppStep2: string;
  dbXamppStep3: string;
  dbXamppStep4: string;
  dbExportZipBtn: string;
  dbExportingZipBtn: string;
  dbExportZipSuccess: string;
  dbExportZipError: string;
  dbBackupsTitle: string;
  dbBackupsSubtitle: string;
  dbCreateBackupBtn: string;
  dbCreatingBackupBtn: string;
  dbImportBackupBtn: string;
  dbImportingBackupBtn: string;
  dbDownloadBackupBtn: string;
  dbRestoreBackupBtn: string;
  dbRestoringBackupBtn: string;
  dbBackupCreatedMsg: string;
  dbBackupCreateErr: string;
  dbBackupRestoreSuccess: string;
  dbBackupRestoreErr: string;
  dbBackupDownloadErr: string;
  dbNoBackupsYet: string;
  dbBackupKindAuto: string;
  dbBackupKindManual: string;
  dbBackupKindSafety: string;
  dbRecordsSummary: (orders: number, customers: number, expenses: number) => string;
  dbRestoreConfirmTitle: string;
  dbRestoreConfirmBody: (when: string, orders: number) => string;
  dbConfirmRestoreBtn: string;

  // Price List
  priceListHeading: string;
  priceListSubtitle: string;
  priceServicesTitle: string;
  priceServicesSubtitle: string;
  priceAddOnsTitle: string;
  priceAddOnsSubtitle: string;
  priceColService: string;
  priceColStages: string;
  priceColCurrentRate: string;
  priceColRatePerKg: string;
  priceColSampleLoad: string;
  priceColAddOn: string;
  priceColCurrentFee: string;
  priceColFlatFee: string;
  priceEstimatorTitle: string;
  priceEstimatorWeightLabel: string;
  priceEstimatorBase: string;
  priceEstimatorExtras: string;
  priceEstimatorTotal: string;
  priceSaveBtn: string;
  priceResetBtn: string;
  priceSavedMsg: string;
  priceResetMsg: string;
  priceInvalidErr: string;
  priceUnsavedBadge: string;
  priceNoteExistingOrders: string;
  priceAdminOnlyNote: string;
  logPriceListUpdated: (by: string) => string;

  // Reports by Day, Week & Month, Charts & Busiest Hours
  repPeriodDay: string;
  repPeriodWeek: string;
  repPeriodMonth: string;
  repPeriodAll: string;
  repJumpToday: string;
  repJumpThisWeek: string;
  repJumpThisMonth: string;
  repPrevPeriod: string;
  repNextPeriod: string;
  repScopeShowing: (label: string, orders: number) => string;
  repGrossSales: string;
  repAvgOrder: string;
  repTrendTitle: string;
  repTrendDailyLabel: string;
  repTrendWeeklyLabel: string;
  repTrendMonthlyLabel: string;
  repLegendSales: string;
  repLegendCollected: string;
  repLegendExpenses: string;
  repNoPeriodOrders: string;
  repBusiestHoursTitle: string;
  repBusiestHoursSubtitle: string;
  repPeakHourLabel: string;
  repPeakDayLabel: string;
  repRushWindowLabel: string;
  repOrdersCountShort: (count: number) => string;
  repServiceMixTitle: string;
  repExportCsvBtn: string;
  repClickBarHint: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    business: 'AquaCare',
    tagline: 'Laundry Management System',
    simClock: 'Simulation clock',
    dayPrefix: 'Day',
    newOrderAction: '+ New Order',
    logOut: 'Log out',
    lightMode: 'Light mode',
    nightMode: 'Night mode',
    languageLabel: 'Language',
    timeZoneLabel: 'Time zone',
    dateTimeLabel: 'Date & time',

    navDashboard: 'Dashboard',
    navNewOrder: 'New Order',
    navOrders: 'Orders',
    navTracking: 'Order Tracking',
    navMachines: 'Machines',
    navCustomers: 'Customers',
    navDeliveries: 'Deliveries',
    navNotifications: 'Notifications',
    navInventory: 'Inventory',
    navExpenses: 'Expenses',
    navPriceList: 'Price List',
    navUsers: 'Staff & Roles',
    navReports: 'Reports',
    navManagementSection: 'Management',
    adminOnlyLockedMsg: 'Administrator access is required for this section.',

    roleAdmin: 'Admin',
    roleStaff: 'Staff',
    userAdminDisplay: 'Store Admin',
    userStaffDisplay: 'Counter Staff',
    signInTitle: 'Sign in to continue',
    signInSubtitle: 'Enter your staff or administrator credentials',
    username: 'Username',
    password: 'Password',
    signInBtn: 'Sign in',
    errWrongCreds: 'Wrong username or password.',
    errAccountDisabled: 'This account has been disabled by an administrator.',
    errLockout: 'Too many attempts. Please wait 5 seconds.',
    errServerError: 'Unable to complete request. Please try again.',
    setupTitle: 'Create administrator account',
    setupSubtitle: 'No administrator account exists yet. Set up your initial store admin credentials to get started.',
    setupDisplayNamePlaceholder: 'e.g. Store Admin',
    setupConfirmPassword: 'Confirm password',
    setupCreateAdminBtn: 'Create admin & sign in',
    setupErrPasswordMismatch: 'Passwords do not match.',
    setupErrPasswordMin: 'Password must be at least 6 characters.',
    setupErrUsernameFormat: 'Username must be 3–32 characters (letters, numbers, ., _, -).',
    envAdminNotice: 'Sign in with your configured admin or staff credentials.',
    setupRecoveryLabel: 'Owner recovery code',
    setupRecoveryPlaceholder: 'e.g. AQUA-XXXX-XXXX (min. 6 characters)',
    setupRecoveryHint: 'Save this secret code safely. You can use it to reset your admin username or password if you ever forget them.',
    setupGenerateBtn: 'Generate',
    setupCopyBtn: 'Copy',
    setupCopiedBtn: 'Copied',
    setupErrRecoveryMin: 'Owner recovery code must be at least 6 characters.',
    forgotCredsLink: 'Forgot username or password?',
    recoveryTitle: 'Reset admin username & password',
    recoverySubtitle: 'Enter your Owner Recovery Code to set a new administrator username and password.',
    recoveryCodeLabel: 'Owner recovery code',
    recoveryCodePlaceholder: 'Enter your saved recovery code',
    recoveryNewUsernameLabel: 'New admin username',
    recoveryNewPasswordLabel: 'New password',
    recoveryConfirmPasswordLabel: 'Confirm new password',
    recoverySubmitBtn: 'Reset & sign in',
    recoveryBackToLogin: 'Back to sign in',
    recoveryErrInvalidCode: 'Invalid owner recovery code.',
    recoveryErrNotConfigured: 'No owner recovery code is configured yet. Sign in as Admin to set one, or set ADMIN_PASSCODE on your server.',
    recoveryErrUsernameTaken: 'That username is already used by another account.',
    recoveryNotConfiguredHint: 'Tip: If no recovery code was saved earlier, you can still use your server ADMIN_PASSCODE if configured.',
    manageRecoveryBtn: 'Owner recovery code',
    manageRecoveryTitle: 'Owner recovery code',
    manageRecoveryDesc: 'Set or replace the secret recovery code used on the login screen to reset a forgotten admin username or password.',
    manageRecoveryConfigured: 'Recovery code is configured',
    manageRecoveryMissing: 'No recovery code set yet',
    manageRecoveryCurrentPwLabel: 'Current admin password',
    manageRecoveryNewCodeLabel: 'New recovery code',
    manageRecoverySaveBtn: 'Save recovery code',
    manageRecoverySavedMsg: 'Owner recovery code saved. Keep a copy in a safe place.',

    stageWash: 'Washing',
    stageDry: 'Drying',
    stageIron: 'Ironing',
    machineWasher: 'Washer',
    machineDryer: 'Dryer',
    machineIron: 'Ironing Station',
    washersPlural: 'Washers',
    dryersPlural: 'Dryers',
    ironingPlural: 'Ironing Stations',

    svcWashOnly: 'Wash Only',
    svcDryOnly: 'Dry Only',
    svcIronOnly: 'Iron Only',
    svcWashDry: 'Wash & Dry',
    svcWashDryIron: 'Wash, Dry & Iron',
    svcFull: 'Full Service (Premium)',
    svcFullPerks: 'Premium detergent + softener, folded & packed',

    tempCold: 'Cold',
    tempWarm: 'Warm',
    tempHot: 'Hot',
    payCash: 'Cash',
    payCard: 'Card',
    payEwallet: 'E-Wallet',

    statusOpen: 'Open',
    statusReady: 'Ready',
    statusDelivered: 'Delivered',
    statusVoid: 'Void',
    paidLabel: 'Paid',
    unpaidLabel: 'Unpaid',
    dueSuffix: 'due',

    ordersToday: 'Orders today',
    inProcess: 'In process',
    readyForPickup: 'Ready for pick-up',
    collectedToday: 'Collected today',
    recentOrders: 'Recent orders',
    machinesRightNow: 'Machines right now',
    ofBusy: (busy, total) => `${busy} of ${total} busy`,
    machinesNote: (w, d, i) =>
      `${w} washers, ${d} dryers, ${i} ironing stations. First-come-first-served queue for each stage.`,
    noOrdersYet: 'No orders yet. Create a new order to see live queue activity.',
    createFirstOrder: 'Create first order',

    newOrderHeading: 'New order',
    newOrderSubtitle: 'Fill in the customer and laundry details',
    customerName: 'Customer name',
    customerNamePlaceholder: 'e.g. Maria Santos',
    contactNumber: 'Contact number',
    contactPlaceholder: 'e.g. 0917 123 4567',
    serviceLabel: 'Service',
    washTempLabel: 'Wash temperature',
    weightKgLabel: 'Weight (kg)',
    itemCountLabel: 'Item count',
    notesOptional: 'Notes (optional)',
    notesPlaceholder: 'Special detergent requests, delicate fabrics, stain notes...',
    estimatedTotal: 'Estimated total',
    clearBtn: 'Clear',
    createAndPayBtn: 'Create order and take payment',
    errMissingNameContact: 'Please enter the customer name and contact number.',
    errShortContact: 'The contact number needs at least 7 digits.',
    errZeroLoad: 'Please enter a weight or an item count.',

    searchOrdersPlaceholder: 'Search order no. / customer / contact',
    exportCsv: 'Export CSV',
    printBtn: 'Print',
    filterAll: 'All',
    filterOpen: 'Open',
    filterReady: 'Ready',
    filterDelivered: 'Delivered',
    filterVoid: 'Void',
    periodToday: 'Today',
    periodThisMonth: 'This month',
    periodAllTime: 'All time',
    colOrder: 'Order',
    colCustomer: 'Customer',
    colDate: 'Date',
    colTotal: 'Total',
    colBalance: 'Balance',
    colStatus: 'Status',
    collectPaymentBtn: 'Collect payment',
    markDeliveredBtn: 'Mark delivered',
    viewReceiptBtn: 'View receipt',
    voidOrderBtn: 'Void order',
    orderCountText: (n) => `${n} ${n === 1 ? 'order' : 'orders'}`,
    noMatchingOrders: 'No orders match your current filters.',
    errSelectOrderFirst: 'Select an order from the list first.',
    errOrderVoided: 'This order was voided.',
    infoAlreadyPaid: (orderNo) => `${orderNo} is already paid.`,
    errOnlyReadyDeliver: (status) => `Only orders marked Ready can be delivered. This order is: ${status}.`,
    errDeliveryCancelled: 'Delivery cancelled: payment was not completed.',
    infoDelivered: (orderNo, customer) => `${orderNo} delivered to ${customer}. Thank you!`,
    errCannotVoid: 'A delivered or already-voided order cannot be voided.',
    voidConfirmTitle: 'Void order',
    voidConfirmBody: (orderNo, customer, paid) =>
      `Void ${orderNo} for ${customer}?${paid ? ' It was already paid, so remember to refund the customer.' : ''}`,
    confirmYesVoid: 'Void order',
    cancelBtn: 'Cancel',

    simulationSpeed: 'Simulation speed',
    minPerSec: (n) => `${n} min / sec`,
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    waitingSummary: (w, d, i, r) => `Waiting: Washing ${w} · Drying ${d} · Ironing ${i} · Ready ${r}`,
    idleAvailable: 'Idle - available',
    idleLast: (last) => `Idle - last: ${last}`,
    freeLabel: 'free',
    minLeft: (m) => `${m} min left`,
    ordersInShopTitle: 'Orders in the shop (waiting, in machines, or ready) — first-come-first-served, no priority',
    colCurrentStep: 'Current step',
    colTimePos: 'Time / position',
    stepProgress: (stage, cur, total) => `${stage} (${cur} of ${total})`,
    runningOn: (machine) => `Running on ${machine}`,
    waitingFor: (machine) => `Waiting for ${machine}`,
    queuePos: (pos) => `Queue #${pos}`,
    allStepsDone: 'All steps done',
    readyPickupLabel: 'Ready for pick-up',
    paidDeliverHint: 'Paid - deliver in Orders',
    unpaidPayHint: 'Unpaid - pay in Orders',
    noActiveQueue: 'No active orders in the queue right now.',
    activityLogTitle: 'Activity log and notifications',

    searchCustomersPlaceholder: 'Search customer / contact',
    colContact: 'Contact',
    colOrders: 'Orders',
    colTotalSpent: 'Total spent',
    colLastOrder: 'Last order',
    noCustomersYet: 'No customer records found yet.',

    totalOrders: 'Total orders',
    deliveredCount: 'Delivered',
    collectedAmount: 'Collected',
    stillToCollect: 'Still to collect',
    salesByService: 'Sales by service',
    colService: 'Service',
    colSales: 'Sales',
    collectedByMethod: 'Collected by payment method',
    colPayMethod: 'Payment method',
    colAmountCollected: 'Amount collected',
    resetAllData: 'Reset all data',
    resetNoteFresh: 'Orders and shop data are saved automatically between runs and backed up. Create or download a backup before resetting.',
    resetConfirmTitle: 'Reset all data',
    resetConfirmBody: 'Delete all orders and reports and start again from order 1? This cannot be undone.',
    confirmYesReset: 'Reset everything',
    logoutConfirmTitle: 'Log out',
    logoutConfirmBody: 'Are you sure you want to log out?',
    confirmYesLogout: 'Log out',
    infoDataCleared: 'All data cleared. The next order will be number 1.',

    collectPaymentTitle: 'Collect payment',
    finalPaymentTitle: 'Final payment',
    amountDue: 'Amount due',
    paymentMethodLabel: 'Payment method',
    cashReceivedLabel: 'Cash received (₱)',
    changeLabel: 'Change',
    confirmPaymentBtn: 'Confirm payment',
    payAtPickupBtn: 'Pay at pick-up',
    payModeFullBtn: 'Full balance',
    payModeDepositBtn: 'Deposit / Partial',
    payDepositAmountLabel: 'Deposit / partial amount (₱)',
    payHalfBtn: '50%',
    alreadyPaidLabel: 'Already paid',
    balanceDueLabel: 'Balance due',
    remainingAfterPayLabel: 'Remaining balance after payment',
    partialStatusLabel: 'Partial',
    depositPaidSummary: (paid) => `${paid} paid`,
    balanceDueInline: (due) => `Bal: ${due}`,
    errInvalidDepositAmount: (due) => `Enter an amount greater than ₱0.00 and up to ${due}.`,
    errEnterCash: 'Enter the cash amount received.',
    errInsufficientCash: (due) => `Cash received is less than the amount to pay (${due}).`,
    paymentReceivedMsg: (method, change, amountPaid, remainingDue) => {
      if (remainingDue) {
        return change
          ? `Deposit ${amountPaid} received via ${method}. Change: ${change} · Balance due: ${remainingDue}`
          : `Deposit ${amountPaid} received via ${method}. Balance due: ${remainingDue}`;
      }
      return change
        ? `Payment received via ${method}. Change: ${change}`
        : `Payment received via ${method}.`;
    },
    receiptModalTitle: 'Receipt / Claim Ticket',
    receiptHeader: 'RECEIPT / CLAIM TICKET',
    receiptOrderNo: 'Order No',
    receiptCustomer: 'Customer',
    receiptContact: 'Contact',
    receiptService: 'Service',
    receiptSteps: 'Steps',
    receiptIncludes: 'Includes',
    receiptTemp: 'Wash temp',
    receiptWeight: 'Weight',
    receiptItems: 'Items',
    receiptNotes: 'Notes',
    receiptReceived: 'Received',
    receiptTotal: 'TOTAL',
    receiptAmountPaid: 'Paid',
    receiptBalanceDue: 'Balance  ',
    receiptStatus: 'Status',
    receiptPayment: 'Payment',
    receiptPaidVia: (method) => `PAID (${method})`,
    receiptPartialPaid: (paid, due) => `PARTIAL (${paid} paid · ${due} due)`,
    receiptUnpaidPickup: 'UNPAID - pay at pick-up',
    receiptFooter: 'Please show this order number when claiming your laundry. Thank you!',
    closeBtn: 'Close',
    okBtn: 'OK',

    logCleanStart: 'Clean start - no old data',
    logOrderReceived: (orderNo, customer, steps) => `${orderNo} received (${customer}) - ${steps}`,
    logOrderPaid: (orderNo, method) => `${orderNo} paid via ${method}`,
    logPartialPayment: (orderNo, paid, balance, method) =>
      `${orderNo} deposit ${paid} via ${method} (balance due: ${balance})`,
    logOrderDelivered: (orderNo, customer) => `${orderNo} delivered to ${customer}`,
    logOrderVoided: (orderNo) => `${orderNo} VOIDED`,
    logOrderReady: (orderNo, customer, contact) =>
      `${orderNo} is READY - customer notified (simulated): ${customer} (${contact})`,
    logFinishedStage: (orderNo, doneStage, nextStage) =>
      `${orderNo} finished ${doneStage}, waiting for ${nextStage}`,
    logStartedStage: (orderNo, stage, machine, mins) =>
      `${orderNo} started ${stage} on ${machine} (${mins} min)`,
    logResetAdmin: 'All data reset by admin',

    invHeading: 'Supply Inventory',
    invSubtitle: 'Detergent, softener, and laundry bags automatically deduct as orders are created',
    invDetergent: 'Laundry Detergent',
    invSoftener: 'Fabric Softener',
    invBags: 'Laundry Bags',
    invUnitMl: 'mL',
    invUnitPcs: 'pcs',
    invCurrentStock: 'Current stock',
    invMinThreshold: 'Low-stock warning at',
    invTotalUsed: 'Used so far',
    invStatusOk: 'In stock',
    invStatusLow: 'Low stock',
    invStatusEmpty: 'Out of stock',
    invRestockBtn: 'Add stock',
    invRestockPlaceholder: 'Custom qty',
    invSetThresholdBtn: 'Save alert level',
    invLowStockBanner: (items) => `Low-stock warning: ${items} need restocking.`,
    invManageInventory: 'Open Inventory',
    invEstimatedUsage: (det, soft, bags) =>
      `Estimated supply usage: ${det} mL detergent · ${soft} mL softener · ${bags} ${bags === 1 ? 'bag' : 'bags'}`,
    invLowStockWarningNewOrder: (items) => `Warning: low stock on ${items}.`,
    invRestockedMsg: (item, amount, unit) => `Added +${amount} ${unit} to ${item}.`,
    invThresholdUpdated: (item, threshold, unit) =>
      `Low-stock alert for ${item} updated to ${threshold} ${unit}.`,
    invUsageRulesTitle: 'Automatic Supply Consumption Rules',
    invUsageRulesDesc:
      'Orders with a Wash stage consume 15 mL detergent and 10 mL softener per kg (22 mL / 15 mL for Full Service Premium). Every order uses at least 1 laundry bag per 6 kg.',
    invLastRestocked: 'Last restocked',
    invNeverRestocked: 'Initial stock',
    logLowStock: (item, remaining, unit) => `LOW STOCK ALERT: ${item} is down to ${remaining} ${unit}`,
    logRestocked: (item, amount, unit) => `Restocked ${item} (+${amount} ${unit})`,

    fulfillmentLabel: 'Fulfillment',
    fulfillmentWalkIn: 'Walk-in (Counter)',
    fulfillmentPickupDelivery: 'Pick-up & Delivery',
    customerAddressLabel: 'Customer address',
    customerAddressPlaceholder: 'House/Unit no., Street, Barangay, Landmark',
    assignedRiderLabel: 'Assigned rider',
    customRiderOption: 'Custom rider...',
    customRiderPlaceholder: 'Enter rider full name',
    deliveryTimeLabel: 'Delivery date & time',
    errMissingDeliveryDetails: 'Please enter the customer address, rider, and delivery time.',
    delHeading: 'Pick-up & Delivery Schedule',
    delSubtitle: 'Assign riders, manage customer addresses, and track scheduled delivery times',
    delScheduledCount: 'Scheduled',
    delEnRouteCount: 'Out for delivery',
    delCompletedCount: 'Delivered',
    delActiveRiders: 'Active riders',
    delFilterAllRiders: 'All riders',
    delStatusScheduled: 'Scheduled',
    delStatusEnRoute: 'Out for delivery',
    delStatusDelivered: 'Delivered',
    colAddress: 'Address',
    colRider: 'Rider',
    colDeliveryTime: 'Delivery time',
    colDispatch: 'Dispatch',
    scheduleDeliveryBtn: 'Schedule delivery',
    editScheduleBtn: 'Edit schedule',
    dispatchRiderBtn: 'Dispatch rider',
    completeDeliveryBtn: 'Complete delivery',
    noScheduledDeliveries: 'No pick-up & delivery orders scheduled yet.',
    delModalTitle: 'Schedule Pick-up & Delivery',
    delModalSave: 'Save schedule',
    infoDeliveryScheduled: (orderNo, rider) => `Delivery scheduled for ${orderNo} with rider ${rider}.`,
    infoRiderDispatched: (orderNo, rider) => `${rider} is now out for delivery with ${orderNo}.`,
    receiptAddress: 'Address',
    receiptRider: 'Rider',
    receiptDeliveryTime: 'Delivery',
    logDeliveryScheduled: (orderNo, rider, time) =>
      `${orderNo} delivery scheduled (${rider} at ${time})`,
    logRiderDispatched: (orderNo, rider, address) =>
      `${orderNo} dispatched with ${rider} to ${address}`,

    bagTagTitle: 'Laundry Bag Tags',
    bagOfTotal: (bag, total) => `Bag ${bag} of ${total}`,
    bagCountShort: (count) => `${count} ${count === 1 ? 'bag' : 'bags'}`,
    claimTicketBarcode: 'Claim Ticket Code',
    receiptTabReceipt: 'Receipt & Ticket',
    receiptTabBagTags: 'Bag Tags (QR & Barcode)',
    receiptBagsTagged: 'Bag tags',
    scanTicketBtn: 'Scan Ticket',
    scanModalTitle: 'Scan Claim Ticket / Bag Tag',
    scanModalSubtitle: 'Scan or enter a claim ticket barcode/QR or individual laundry bag tag at pick-up',
    scanInputPlaceholder: 'e.g. AC-2026-00001 or AC-2026-00001-B1',
    scanLookupBtn: 'Verify code',
    scanCameraStart: 'Use camera scanner',
    scanCameraStop: 'Stop camera',
    scanCameraUnsupported: 'Camera barcode detection is unavailable in this browser. Type/paste a code or use a USB scanner.',
    scanCameraDenied: 'Camera access was denied or unavailable. Type a code or pick an order below.',
    scanQuickTestLabel: 'Quick-scan active bag tags & tickets',
    scanNoActiveOrders: 'No active orders with tags yet. Create an order first.',
    scanMatchedTitle: 'Verified Order',
    scanBagMatchedBadge: (bag, total, tagCode) => `Matched Bag ${bag} of ${total} (${tagCode})`,
    scanErrNotFound: (code) => `No order or bag tag matched "${code}".`,
    scanCompletePickupBtn: 'Complete pick-up (Mark delivered)',
    scanCollectAndDeliverBtn: 'Collect payment & complete pick-up',
    scanAlreadyDelivered: 'This order has already been picked up / delivered.',
    scanOrderVoided: 'This order was voided and cannot be released.',
    scanNotReadyWarning: (status) => `Order is currently ${status} — wait until Ready before releasing.`,
    scanViewReceiptBtn: 'View receipt & bag tags',

    expHeading: 'Expenses & Profit',
    expSubtitle: 'Track utilities, supplies, and staff wages alongside sales to monitor net profit',
    expCatUtilities: 'Utilities',
    expCatSupplies: 'Supplies',
    expCatWages: 'Wages',
    expCatOther: 'Other',
    expCollectedSales: 'Collected sales',
    expGrossSales: 'Gross sales (active)',
    expTotalExpenses: 'Total expenses',
    expNetProfit: 'Net profit',
    expProfitMargin: (pct) => `Margin: ${pct}%`,
    expBreakdownTitle: 'Expense breakdown by category',
    expFormTitle: 'Record new expense',
    expQuickPresetsLabel: 'Quick fill',
    expPresetElectricity: 'Electricity bill',
    expPresetWater: 'Water bill',
    expPresetSupplies: 'Detergent & supplies',
    expPresetWages: 'Staff daily wage',
    expPresetRider: 'Rider allowance',
    expCategoryLabel: 'Category',
    expDescriptionLabel: 'Description',
    expDescriptionPlaceholder: 'e.g. Monthly electric bill, detergent refill, staff shift',
    expAmountLabel: 'Amount (₱)',
    expDateLabel: 'Date',
    expNotesPlaceholder: 'Invoice no., supplier, or shift details...',
    expAddBtn: 'Add expense',
    expSearchPlaceholder: 'Search description / notes / staff',
    expColCategory: 'Category',
    expColDescription: 'Description',
    expColAmount: 'Amount',
    expColRecordedBy: 'Recorded by',
    expDeleteBtn: 'Remove',
    expNoExpenses: 'No expenses recorded yet. Add utilities, supplies, or wages to compute net profit.',
    expCountText: (n) => `${n} ${n === 1 ? 'expense' : 'expenses'}`,
    expErrMissingDesc: 'Please enter a description for this expense.',
    expErrInvalidAmount: 'Please enter an amount greater than 0.',
    expAddedMsg: (desc, amount) => `Recorded expense: ${desc} (${amount}).`,
    expDeletedMsg: (desc) => `Removed expense "${desc}".`,
    expReportsSummaryTitle: 'Expenses & net profit',
    expShareOfTotal: (pct) => `${pct}% of expenses`,
    dashNetProfit: 'Net profit',
    dashExpensesLabel: 'Total expenses',
    dashProfitMarginLabel: 'Profit margin',
    dashOpenExpenses: 'Track expenses',
    logExpenseAdded: (category, desc, amount) => `Expense recorded [${category}]: ${desc} (${amount})`,
    logExpenseDeleted: (desc, amount) => `Expense removed: ${desc} (${amount})`,

    usersHeading: 'Staff & Role Access',
    usersSubtitle: 'Create, update, disable, or remove staff and administrator logins with hashed server credentials',
    usersTotalCount: 'Total accounts',
    usersAdminCount: 'Administrators',
    usersStaffCount: 'Staff accounts',
    usersAddFormTitle: 'Add staff or admin account',
    usersDisplayNameLabel: 'Full / display name',
    usersPasswordMinHint: 'Minimum 6 characters',
    usersAddBtn: 'Create account',
    usersColAccount: 'Account',
    usersColRole: 'Role',
    usersColStatus: 'Status',
    usersColActions: 'Actions',
    usersStatusActive: 'Active',
    usersStatusDisabled: 'Disabled',
    usersEnableBtn: 'Enable',
    usersDisableBtn: 'Disable',
    usersResetPwBtn: 'Password',
    usersDeleteBtn: 'Remove',
    usersYouLabel: 'Current session',
    usersEnvManagedNote: 'Managed via server passcode',
    usersAddedMsg: (name, role) => `Created ${role} account for ${name}.`,
    usersUpdatedMsg: (name) => `Updated account settings for ${name}.`,
    usersRemovedMsg: (name) => `Removed account for ${name}.`,
    usersResetPwTitle: 'Reset account password',
    usersNewPwLabel: 'New password (min 6 characters)',
    usersSavePwBtn: 'Update password',
    usersRemoveConfirmTitle: 'Remove user account',
    usersRemoveConfirmBody: (name, username) =>
      `Remove ${name} (@${username})? Their access will end immediately and cannot be undone.`,
    usersConfirmYesRemove: 'Remove user',
    usersErrUsernameTaken: 'That username is already in use.',
    usersErrLastAdmin: 'At least one active Admin account is required.',
    usersErrSelfAction: 'You cannot disable or remove the account you are signed in with.',
    usersErrEnvLocked: 'This account is controlled by the server ADMIN_PASSCODE setting.',
    logUserAdded: (username, role) => `Added ${role} login: @${username}`,
    logUserUpdated: (username) => `Updated login settings for @${username}`,
    logUserRemoved: (username) => `Removed login: @${username}`,

    changePwBtn: 'Change Password',
    changePwTitle: 'Change your password',
    changePwCurrentLabel: 'Current password',
    changePwNewLabel: 'New password (min 6 characters)',
    changePwConfirmLabel: 'Confirm new password',
    changePwSaveBtn: 'Update password',
    changePwSuccess: 'Your password has been updated.',
    changePwErrWrongCurrent: 'Your current password is incorrect.',

    stepReceived: 'Received',
    stepWashing: 'Washing',
    stepDrying: 'Drying',
    stepIroning: 'Ironing',
    stepReady: 'Ready for pickup',
    stepDelivered: 'Delivered',
    processingHeading: 'Update processing status',
    markReceivedBtn: 'Mark as Received',
    markWashingBtn: 'Mark as Washing',
    markDryingBtn: 'Mark as Drying',
    markIroningBtn: 'Mark as Ironing',
    markReadyBtn: 'Mark as Ready for Pickup',
    processingUpdatedMsg: (orderNo, stage) => `Order ${orderNo} marked as ${stage}.`,
    logProcessingUpdated: (orderNo, stage) => `Updated ${orderNo} processing status to ${stage}`,

    addCustomerBtn: '+ Add Customer',
    addCustomerTitle: 'Add new customer',
    customerAddressOptLabel: 'Default address (optional)',
    customerNotesOptLabel: 'Customer preferences / notes (optional)',
    customerNotesPlaceholder: 'Preferred detergent, folding request, landmark...',
    saveCustomerBtn: 'Save customer',
    customerAddedMsg: (name) => `Saved customer profile for ${name}.`,
    errCustomerExists: 'A customer with this name and contact already exists.',
    viewCustomerBtn: 'View info',
    customerInfoTitle: 'Customer Information',
    customerOrdersHeading: 'Order History',
    customerNoOrdersYet: 'No laundry orders recorded for this customer yet.',
    customerNewOrderBtn: '+ New Order for Customer',
    selectSavedCustomerLabel: 'Select saved customer (optional)',
    selectSavedCustomerPlaceholder: 'Enter new customer or choose saved...',
    logCustomerAdded: (name, contact) => `Added customer: ${name} (${contact})`,

    generateClaimTicketBtn: 'Generate Claim Ticket',
    colPaymentStatus: 'Payment',

    trackHeading: 'Order Tracking',
    trackSubtitle: 'Search by claim number or bag tag to check current laundry status',
    trackSearchPlaceholder: 'Enter claim number (e.g. AC-2026-00001 or #1)',
    trackCheckBtn: 'Check Status',
    trackScanQrBtn: 'Scan QR Code',
    trackCurrentStatusTitle: 'Current Order Status',
    trackStepTimelineTitle: 'Laundry Processing Timeline',
    trackRecentTicketsLabel: 'Recent claim numbers',
    trackNoMatch: (query) => `No order found matching claim number "${query}".`,
    trackEmptyPrompt: 'Enter a claim number above or select a recent ticket to inspect progress.',
    trackQueuePosLabel: 'Queue position',
    trackMachineLabel: 'Assigned machine',
    trackCreatedLabel: 'Received',
    trackPaidLabel: 'Paid at',
    trackDeliveredLabel: 'Picked up / Delivered',
    trackNotPaidYet: 'Unpaid',

    notifHeading: 'Customer Notifications',
    notifSubtitle: 'Send real SMS alerts, pick-up reminders, and delivery updates',
    notifTypeReady: 'Ready-for-Pickup',
    notifTypeReminder: 'Pick-up Reminder',
    notifTypeDelivery: 'Delivery Update',
    notifSelectOrderLabel: 'Order / Claim Number',
    notifTypeLabel: 'Notification type',
    notifMessageLabel: 'SMS Message (editable)',
    notifSendBtn: 'Log Only',
    notifCopyBtn: 'Copy',
    notifCopiedMsg: 'Notification message copied to clipboard.',
    notifSentSuccess: (orderNo, customer) => `Notification recorded for ${orderNo} (${customer}).`,
    notifHistoryTitle: 'SMS & Notification History',
    notifNoHistory: 'No notifications or SMS messages sent yet.',
    notifColTime: 'Sent At',
    notifColType: 'Type',
    notifColMessage: 'Message',
    notifColSentBy: 'Sent By',
    notifColDeliveryStatus: 'SMS Status',
    notifyCustomerBtn: 'Notify / SMS',
    sendDeliveryUpdateBtn: 'Delivery Update',
    notifTemplateReady: (orderNo, customer, total, paid) =>
      `Hi ${customer}, your AquaCare laundry (${orderNo}) is now READY FOR PICKUP. Total: ${total} (${paid ? 'Paid' : 'Pay on pickup'}).`,
    notifTemplateReminder: (orderNo, _customer, total, paid) =>
      `Reminder from AquaCare: Your laundry (${orderNo}) is ready and waiting for pick-up. Total: ${total} (${paid ? 'Paid' : 'Pay on pickup'}). Please claim at your earliest convenience.`,
    notifTemplateDelivery: (orderNo, customer, rider, time, address) =>
      `Hi ${customer}, delivery update for AquaCare order ${orderNo}: Rider ${rider || 'assigned'} is scheduled for ${time || 'today'} to ${address || 'your address'}.`,
    logNotificationSent: (type, orderNo, customer) => `Sent ${type} notification for ${orderNo} (${customer})`,

    smsGatewayStatusLabel: 'SMS Gateway',
    smsGatewayConnected: (provider, sender) => `Connected (${provider} · ${sender})`,
    smsGatewayNotConfigured: 'Not configured on server',
    smsGatewaySetupHint: 'Set SEMAPHORE_API_KEY or TWILIO_ACCOUNT_SID/TWILIO_AUTH_TOKEN/TWILIO_FROM_NUMBER in server Secrets to send automatic SMS, or use Open Phone SMS below.',
    smsSendRealBtn: 'Send Real SMS',
    smsSendingBtn: 'Sending SMS...',
    smsOpenPhoneBtn: 'Open Phone SMS',
    smsRecordOnlyBtn: 'Log Only',
    smsCharCount: (chars, segments) => `${chars} chars · ${segments} SMS`,
    smsSentRealSuccess: (phone, provider) => `Real SMS sent to ${phone} via ${provider}.`,
    smsFailedErr: (reason) => `SMS delivery failed: ${reason}`,
    smsPhoneOpenedMsg: (phone) => `Opened device SMS app for ${phone}.`,
    smsInvalidPhoneErr: 'Enter a valid customer mobile number (at least 7 digits).',
    smsAutoOnReadyLabel: 'Auto-send SMS when Ready',
    smsAutoOnReadyHint: 'Automatically send Ready-for-Pickup SMS when an order finishes',
    smsAutoReadySuccess: (orderNo, phone) => `Auto-SMS sent for ${orderNo} to ${phone}.`,
    pickupRemindersTitle: 'Pending Pick-up Reminders',
    pickupRemindersSubtitle: 'Unclaimed orders marked Ready for Pick-up',
    pickupRemindersEmpty: 'No unclaimed Ready orders waiting for pick-up right now.',
    pickupRemindersSendBtn: 'Send Reminder',
    pickupRemindersSentCount: (count) => `${count} ${count === 1 ? 'reminder' : 'reminders'} sent`,
    notifStatusSent: (provider) => `SMS Sent (${provider})`,
    notifStatusFailed: 'SMS Failed',
    notifStatusPhone: 'Phone SMS App',
    notifStatusLogged: 'Logged',

    scanVerifyChecklistLabel: (customer, bags) =>
      `Verified customer identity (${customer}) and all ${bags} tagged bag(s)`,
    scanVerifyErrCheck: 'Please check the customer pickup verification box first.',
    logPickupVerified: (orderNo, customer) => `Verified customer pickup for ${orderNo} (${customer})`,

    addOnsLabel: 'Add-ons (optional)',
    addOnsHint: 'Select extras to include in this order',
    addOnSoftener: 'Fabric Softener',
    addOnExtraRinse: 'Extra Rinse',
    addOnStainTreatment: 'Stain Treatment',
    addOnScentBooster: 'Scent Booster',
    baseLaundryLabel: 'Base service',
    addOnsSubtotalLabel: 'Add-ons',
    receiptAddOns: 'Add-ons  ',

    dbSectionTitle: 'Database & XAMPP PHP',
    dbSectionSubtitle: 'Live shop records persist in SQLite here and export directly for XAMPP MySQL / MariaDB.',
    dbConnectedLabel: 'Active database',
    dbEngineSqlite: 'SQLite (Local Server)',
    dbEngineMysql: 'MySQL / MariaDB (XAMPP PHP)',
    dbExportSqlBtn: 'Download MySQL (.sql)',
    dbExportingSqlBtn: 'Preparing .sql...',
    dbExportSqlSuccess: 'Downloaded aquacare_mysql.sql for phpMyAdmin.',
    dbExportSqlError: 'Could not export MySQL database file.',
    dbXamppStepsTitle: 'Run on XAMPP (Apache + MySQL + PHP)',
    dbXamppStep1: 'Start Apache and MySQL in the XAMPP Control Panel.',
    dbXamppStep2: 'Open phpMyAdmin and import aquacare_mysql.sql to create aquacare_db.',
    dbXamppStep3: 'Build the frontend (npm run build) and copy dist/ + xampp-php/ into C:\\xampp\\htdocs\\aquacare\\.',
    dbXamppStep4: 'Open http://localhost/aquacare/ in your browser.',
    dbExportZipBtn: 'Download XAMPP Bundle (.zip)',
    dbExportingZipBtn: 'Building ZIP...',
    dbExportZipSuccess: 'Downloaded aquacare_xampp_php.zip — extract into C:\\xampp\\htdocs\\.',
    dbExportZipError: 'Could not build XAMPP PHP bundle.',
    dbBackupsTitle: 'Saved Data & Backups',
    dbBackupsSubtitle: 'Orders, customers, and expenses are kept between runs and automatically backed up.',
    dbCreateBackupBtn: 'Create Backup Now',
    dbCreatingBackupBtn: 'Creating backup...',
    dbImportBackupBtn: 'Restore from File (.json)',
    dbImportingBackupBtn: 'Restoring...',
    dbDownloadBackupBtn: 'Download',
    dbRestoreBackupBtn: 'Restore',
    dbRestoringBackupBtn: 'Restoring...',
    dbBackupCreatedMsg: 'Backup snapshot saved.',
    dbBackupCreateErr: 'Could not create backup snapshot.',
    dbBackupRestoreSuccess: 'Backup restored successfully.',
    dbBackupRestoreErr: 'Could not restore backup file.',
    dbBackupDownloadErr: 'Could not download backup file.',
    dbNoBackupsYet: 'No backups yet. Backups are created automatically when orders are saved, or click Create Backup Now.',
    dbBackupKindAuto: 'Auto',
    dbBackupKindManual: 'Manual',
    dbBackupKindSafety: 'Safety',
    dbRecordsSummary: (orders, customers, expenses) =>
      `${orders} orders · ${customers} customers · ${expenses} expenses`,
    dbRestoreConfirmTitle: 'Restore backup',
    dbRestoreConfirmBody: (when, orders) =>
      `Replace current live data with the backup from ${when} (${orders} orders)? A safety backup of your current data will be saved first.`,
    dbConfirmRestoreBtn: 'Restore backup',

    priceListHeading: 'Laundry Price List',
    priceListSubtitle: 'Update per-kilogram service rates and flat add-on fees used for new orders.',
    priceServicesTitle: 'Laundry Services (Per Kilogram)',
    priceServicesSubtitle: 'Set the price per kg for each service package. Unweighed items estimate at 0.3 kg per piece.',
    priceAddOnsTitle: 'Add-Ons & Extras (Per Order)',
    priceAddOnsSubtitle: 'Flat fees added once per order whenever selected.',
    priceColService: 'Service',
    priceColStages: 'Steps',
    priceColCurrentRate: 'Active Rate',
    priceColRatePerKg: 'Rate (₱ / kg)',
    priceColSampleLoad: '5 kg Sample',
    priceColAddOn: 'Add-On',
    priceColCurrentFee: 'Active Fee',
    priceColFlatFee: 'Flat Fee (₱)',
    priceEstimatorTitle: 'Live Order Price Preview',
    priceEstimatorWeightLabel: 'Test weight (kg)',
    priceEstimatorBase: 'Service base',
    priceEstimatorExtras: 'Selected extras',
    priceEstimatorTotal: 'Estimated total',
    priceSaveBtn: 'Save Price List',
    priceResetBtn: 'Reset to Defaults',
    priceSavedMsg: 'Laundry price list saved and applied to new orders.',
    priceResetMsg: 'Price list restored to default rates.',
    priceInvalidErr: 'Enter valid prices (₱0 or higher) for all services and add-ons.',
    priceUnsavedBadge: 'Unsaved changes',
    priceNoteExistingOrders: 'Price changes take effect immediately for new orders. Existing orders keep their recorded totals.',
    priceAdminOnlyNote: 'Only Store Admins can edit prices. You are viewing the active rate card.',
    logPriceListUpdated: (by) => `${by} updated the laundry price list`,

    repPeriodDay: 'By Day',
    repPeriodWeek: 'By Week',
    repPeriodMonth: 'By Month',
    repPeriodAll: 'All Time',
    repJumpToday: 'Today',
    repJumpThisWeek: 'This Week',
    repJumpThisMonth: 'This Month',
    repPrevPeriod: 'Previous',
    repNextPeriod: 'Next',
    repScopeShowing: (label, orders) => `${label} · ${orders} orders (Asia/Manila PHT)`,
    repGrossSales: 'Gross sales',
    repAvgOrder: 'Avg order',
    repTrendTitle: 'Revenue & Expenses Trend',
    repTrendDailyLabel: 'Daily (14 days)',
    repTrendWeeklyLabel: 'Weekly (8 weeks)',
    repTrendMonthlyLabel: 'Monthly (12 months)',
    repLegendSales: 'Sales',
    repLegendCollected: 'Collected',
    repLegendExpenses: 'Expenses',
    repNoPeriodOrders: 'No orders recorded in this time range.',
    repBusiestHoursTitle: 'Busiest Hours',
    repBusiestHoursSubtitle: 'Order drop-offs by hour of day (Asia/Manila PHT)',
    repPeakHourLabel: 'Peak hour',
    repPeakDayLabel: 'Busiest day',
    repRushWindowLabel: 'Rush window',
    repOrdersCountShort: (count) => `${count} ${count === 1 ? 'order' : 'orders'}`,
    repServiceMixTitle: 'Service Mix Share',
    repExportCsvBtn: 'Export Period CSV',
    repClickBarHint: 'Click any bar to jump to that period',
  },

  tl: {
    business: 'AquaCare',
    tagline: 'Sistema sa Pamamahala ng Labahan',
    simClock: 'Oras ng simulasyon',
    dayPrefix: 'Araw',
    newOrderAction: '+ Bagong Order',
    logOut: 'Mag-log out',
    lightMode: 'Maliwanag',
    nightMode: 'Madilim',
    languageLabel: 'Wika',
    timeZoneLabel: 'Time zone',
    dateTimeLabel: 'Petsa at oras',

    navDashboard: 'Dashboard',
    navNewOrder: 'Bagong Order',
    navOrders: 'Mga Order',
    navTracking: 'Pagsubaybay ng Order',
    navMachines: 'Mga Makina',
    navCustomers: 'Mga Kliyente',
    navDeliveries: 'Mga Delivery',
    navNotifications: 'Mga Abiso',
    navInventory: 'Imbentaryo',
    navExpenses: 'Mga Gastos',
    navPriceList: 'Listahan ng Presyo',
    navUsers: 'Tauhan at Role',
    navReports: 'Mga Ulat',
    navManagementSection: 'Pamamahala',
    adminOnlyLockedMsg: 'Kailangan ng admin account para buksan ito.',

    roleAdmin: 'Admin',
    roleStaff: 'Kawani',
    userAdminDisplay: 'Tagapamahala',
    userStaffDisplay: 'Kawani sa Counter',
    signInTitle: 'Mag-sign in upang magpatuloy',
    signInSubtitle: 'Ilagay ang iyong username at password',
    username: 'Username',
    password: 'Password',
    signInBtn: 'Pumasok',
    errWrongCreds: 'Maling username o password.',
    errAccountDisabled: 'Hindi pinagana ng admin ang account na ito.',
    errLockout: 'Masyadong maraming pagsubok. Maghintay ng 5 segundo.',
    errServerError: 'Hindi nakumpleto ang hiling. Subukan muli.',
    setupTitle: 'Gumawa ng administrator account',
    setupSubtitle: 'Wala pang admin account. Itakda ang unang tagapamahala upang makapagsimula.',
    setupDisplayNamePlaceholder: 'hal. Tagapamahala',
    setupConfirmPassword: 'Kumpirmahin ang password',
    setupCreateAdminBtn: 'Gumawa ng admin at pumasok',
    setupErrPasswordMismatch: 'Hindi magkatugma ang mga password.',
    setupErrPasswordMin: 'Ang password ay dapat hindi bababa sa 6 na karakter.',
    setupErrUsernameFormat: 'Ang username ay dapat 3–32 karakter (titik, numero, ., _, -).',
    envAdminNotice: 'Mag-sign in gamit ang iyong admin o staff account.',
    setupRecoveryLabel: 'Owner recovery code',
    setupRecoveryPlaceholder: 'hal. AQUA-XXXX-XXXX (hindi bababa sa 6 karakter)',
    setupRecoveryHint: 'Itabi nang maayos ang code na ito. Magagamit mo ito upang ma-reset ang admin username o password kung makalimutan.',
    setupGenerateBtn: 'Gumawa',
    setupCopyBtn: 'Kopyahin',
    setupCopiedBtn: 'Nakopya',
    setupErrRecoveryMin: 'Ang recovery code ay dapat hindi bababa sa 6 na karakter.',
    forgotCredsLink: 'Nakalimutan ang username o password?',
    recoveryTitle: 'I-reset ang admin username at password',
    recoverySubtitle: 'Ilagay ang iyong Owner Recovery Code upang magtakda ng bagong administrator username at password.',
    recoveryCodeLabel: 'Owner recovery code',
    recoveryCodePlaceholder: 'Ilagay ang naka-save na recovery code',
    recoveryNewUsernameLabel: 'Bagong admin username',
    recoveryNewPasswordLabel: 'Bagong password',
    recoveryConfirmPasswordLabel: 'Kumpirmahin ang bagong password',
    recoverySubmitBtn: 'I-reset at pumasok',
    recoveryBackToLogin: 'Bumalik sa sign in',
    recoveryErrInvalidCode: 'Maling owner recovery code.',
    recoveryErrNotConfigured: 'Wala pang naitakdang owner recovery code. Mag-sign in bilang Admin upang maglagay, o itakda ang ADMIN_PASSCODE sa server.',
    recoveryErrUsernameTaken: 'Ginagamit na ng ibang account ang username na iyon.',
    recoveryNotConfiguredHint: 'Paalala: Kung walang na-save na recovery code dati, maaaring gamitin ang ADMIN_PASSCODE kung naka-set sa server.',
    manageRecoveryBtn: 'Owner recovery code',
    manageRecoveryTitle: 'Owner recovery code',
    manageRecoveryDesc: 'Magtakda o magpalit ng secret recovery code na magagamit sa login screen kung makalimutan ang admin username o password.',
    manageRecoveryConfigured: 'Naka-set na ang recovery code',
    manageRecoveryMissing: 'Wala pang naka-set na recovery code',
    manageRecoveryCurrentPwLabel: 'Kasalukuyang admin password',
    manageRecoveryNewCodeLabel: 'Bagong recovery code',
    manageRecoverySaveBtn: 'I-save ang recovery code',
    manageRecoverySavedMsg: 'Na-save na ang owner recovery code. Itabi ito nang ligtas.',

    stageWash: 'Paglalaba',
    stageDry: 'Pagpapatuyo',
    stageIron: 'Pamamalantsa',
    machineWasher: 'Washer',
    machineDryer: 'Dryer',
    machineIron: 'Istasyon ng Plantsa',
    washersPlural: 'Mga Washer',
    dryersPlural: 'Mga Dryer',
    ironingPlural: 'Mga Plantsahan',

    svcWashOnly: 'Laba Lang',
    svcDryOnly: 'Patuyo Lang',
    svcIronOnly: 'Plantsa Lang',
    svcWashDry: 'Laba at Patuyo',
    svcWashDryIron: 'Laba, Patuyo at Plantsa',
    svcFull: 'Buong Serbisyo (Premium)',
    svcFullPerks: 'Premium na sabon + pampalambot, tiklop at balot',

    tempCold: 'Malamig',
    tempWarm: 'Maligamgam',
    tempHot: 'Mainit',
    payCash: 'Cash',
    payCard: 'Card',
    payEwallet: 'E-Wallet',

    statusOpen: 'Nakabukas',
    statusReady: 'Handa na',
    statusDelivered: 'Naibigay na',
    statusVoid: 'Kinansela',
    paidLabel: 'Bayad na',
    unpaidLabel: 'Hindi pa bayad',
    dueSuffix: 'kulang',

    ordersToday: 'Mga order ngayon',
    inProcess: 'Pinoproseso',
    readyForPickup: 'Handa nang kunin',
    collectedToday: 'Nakolekta ngayon',
    recentOrders: 'Mga kamakailang order',
    machinesRightNow: 'Mga makina ngayon',
    ofBusy: (busy, total) => `${busy} sa ${total} ang abala`,
    machinesNote: (w, d, i) =>
      `${w} washer, ${d} dryer, ${i} plantsahan. Pila base sa unang dumating sa bawat yugto.`,
    noOrdersYet: 'Wala pang order. Gumawa ng bagong order upang makita ang daloy ng pila.',
    createFirstOrder: 'Gumawa ng unang order',

    newOrderHeading: 'Bagong order',
    newOrderSubtitle: 'Punan ang detalye ng kliyente at labahan',
    customerName: 'Pangalan ng kliyente',
    customerNamePlaceholder: 'hal. Maria Santos',
    contactNumber: 'Numero ng telepono',
    contactPlaceholder: 'hal. 0917 123 4567',
    serviceLabel: 'Serbisyo',
    washTempLabel: 'Temperatura ng laba',
    weightKgLabel: 'Timbang (kg)',
    itemCountLabel: 'Bilang ng piraso',
    notesOptional: 'Mga tala (opsyonal)',
    notesPlaceholder: 'Espesyal na sabon, maselang tela, mantsa...',
    estimatedTotal: 'Tinatayang kabuuan',
    clearBtn: 'Burahin',
    createAndPayBtn: 'Gumawa ng order at magbayad',
    errMissingNameContact: 'Pakilagay ang pangalan at numero ng kliyente.',
    errShortContact: 'Kailangan ng hindi bababa sa 7 numero sa contact.',
    errZeroLoad: 'Maglagay ng timbang o bilang ng piraso.',

    searchOrdersPlaceholder: 'Hanapin order no. / kliyente / numero',
    exportCsv: 'I-export sa CSV',
    printBtn: 'I-print',
    filterAll: 'Lahat',
    filterOpen: 'Nakabukas',
    filterReady: 'Handa na',
    filterDelivered: 'Naibigay',
    filterVoid: 'Kinansela',
    periodToday: 'Ngayon',
    periodThisMonth: 'Buwang ito',
    periodAllTime: 'Lahat ng oras',
    colOrder: 'Order',
    colCustomer: 'Kliyente',
    colDate: 'Petsa',
    colTotal: 'Kabuuan',
    colBalance: 'Balanse',
    colStatus: 'Katayuan',
    collectPaymentBtn: 'Kunin ang bayad',
    markDeliveredBtn: 'Markahang naibigay',
    viewReceiptBtn: 'Tingnan ang resibo',
    voidOrderBtn: 'Kanselahin ang order',
    orderCountText: (n) => `${n} ${n === 1 ? 'order' : 'mga order'}`,
    noMatchingOrders: 'Walang order na tugma sa napiling filter.',
    errSelectOrderFirst: 'Pumili muna ng order sa listahan.',
    errOrderVoided: 'Kinansela na ang order na ito.',
    infoAlreadyPaid: (orderNo) => `Bayad na ang ${orderNo}.`,
    errOnlyReadyDeliver: (status) =>
      `Ang mga order na Handa na lamang ang maaaring ibigay. Status ngayon: ${status}.`,
    errDeliveryCancelled: 'Nakansela ang pagbibigay: hindi nakumpleto ang bayad.',
    infoDelivered: (orderNo, customer) => `Naibigay na ang ${orderNo} kay ${customer}. Salamat!`,
    errCannotVoid: 'Hindi na maaaring kanselahin ang naibigay o nakansela nang order.',
    voidConfirmTitle: 'Kanselahin ang order',
    voidConfirmBody: (orderNo, customer, paid) =>
      `Kanselahin ang ${orderNo} para kay ${customer}?${paid ? ' Bayad na ito kaya tandaang ibalik ang bayad sa kliyente.' : ''}`,
    confirmYesVoid: 'Oo, kanselahin',
    cancelBtn: 'Huwag',

    simulationSpeed: 'Bilis ng simulasyon',
    minPerSec: (n) => `${n} min / seg`,
    pauseBtn: 'Ihinto',
    resumeBtn: 'Ipagpatuloy',
    waitingSummary: (w, d, i, r) => `Naghihintay: Laba ${w} · Patuyo ${d} · Plantsa ${i} · Handa ${r}`,
    idleAvailable: 'Bakante - handa',
    idleLast: (last) => `Bakante - huli: ${last}`,
    freeLabel: 'bakante',
    minLeft: (m) => `${m} min natitira`,
    ordersInShopTitle: 'Mga order sa shop (naghihintay, nasa makina, o handa) — unang dumating, unang pagsisilbihan',
    colCurrentStep: 'Kasalukuyang hakbang',
    colTimePos: 'Oras / posisyon',
    stepProgress: (stage, cur, total) => `${stage} (${cur} sa ${total})`,
    runningOn: (machine) => `Tumatakbo sa ${machine}`,
    waitingFor: (machine) => `Naghihintay ng ${machine}`,
    queuePos: (pos) => `Pila #${pos}`,
    allStepsDone: 'Tapos na lahat',
    readyPickupLabel: 'Handa nang kunin',
    paidDeliverHint: 'Bayad na - ibigay sa Mga Order',
    unpaidPayHint: 'Hindi pa bayad - bayaran sa Mga Order',
    noActiveQueue: 'Walang aktibong order sa pila ngayon.',
    activityLogTitle: 'Talaan ng aktibidad at abiso',

    searchCustomersPlaceholder: 'Hanapin kliyente / numero',
    colContact: 'Telepono',
    colOrders: 'Mga Order',
    colTotalSpent: 'Kabuuang gastos',
    colLastOrder: 'Huling order',
    noCustomersYet: 'Wala pang rekord ng kliyente.',

    totalOrders: 'Kabuuang order',
    deliveredCount: 'Naibigay na',
    collectedAmount: 'Nakolekta',
    stillToCollect: 'Kailangang kolektahin',
    salesByService: 'Benta ayon sa serbisyo',
    colService: 'Serbisyo',
    colSales: 'Benta',
    collectedByMethod: 'Nakolekta ayon sa paraan ng bayad',
    colPayMethod: 'Paraan ng bayad',
    colAmountCollected: 'Halagang nakolekta',
    resetAllData: 'I-reset lahat ng data',
    resetNoteFresh: 'Awtomatikong naka-save at naka-backup ang mga order at tala sa bawat paggamit. Gumawa o mag-download ng backup bago mag-reset.',
    resetConfirmTitle: 'I-reset lahat ng data',
    resetConfirmBody: 'Burahin lahat ng order at ulat at magsimula muli sa order 1? Hindi na ito maibabalik.',
    confirmYesReset: 'I-reset lahat',
    logoutConfirmTitle: 'Mag-log out',
    logoutConfirmBody: 'Sigurado ka bang gusto mong mag-log out?',
    confirmYesLogout: 'Mag-log out',
    infoDataCleared: 'Nabura lahat ng data. Ang susunod na order ay numero 1.',

    collectPaymentTitle: 'Kunin ang bayad',
    finalPaymentTitle: 'Huling pagbabayad',
    amountDue: 'Halagang babayaran',
    paymentMethodLabel: 'Paraan ng pagbabayad',
    cashReceivedLabel: 'Natanggap na cash (₱)',
    changeLabel: 'Sukli',
    confirmPaymentBtn: 'Kumpirmahin ang bayad',
    payAtPickupBtn: 'Bayad pagkuha',
    payModeFullBtn: 'Buong balanse',
    payModeDepositBtn: 'Deposito / Bahagi',
    payDepositAmountLabel: 'Halaga ng deposito / paunang bayad (₱)',
    payHalfBtn: '50%',
    alreadyPaidLabel: 'Nabayaran na',
    balanceDueLabel: 'Natitirang balanse',
    remainingAfterPayLabel: 'Matitirang balanse pagkatapos magbayad',
    partialStatusLabel: 'Paunang bayad',
    depositPaidSummary: (paid) => `Nabayad: ${paid}`,
    balanceDueInline: (due) => `Balanse: ${due}`,
    errInvalidDepositAmount: (due) => `Maglagay ng halagang higit sa ₱0.00 at hanggang ${due}.`,
    errEnterCash: 'Ilagay ang halaga ng cash na natanggap.',
    errInsufficientCash: (due) => `Mas mababa ang natanggap na cash sa babayaran (${due}).`,
    paymentReceivedMsg: (method, change, amountPaid, remainingDue) => {
      if (remainingDue) {
        return change
          ? `Natanggap ang depositong ${amountPaid} gamit ang ${method}. Sukli: ${change} · Natitirang balanse: ${remainingDue}`
          : `Natanggap ang depositong ${amountPaid} gamit ang ${method}. Natitirang balanse: ${remainingDue}`;
      }
      return change
        ? `Natanggap ang bayad gamit ang ${method}. Sukli: ${change}`
        : `Natanggap ang bayad gamit ang ${method}.`;
    },
    receiptModalTitle: 'Resibo / Claim Ticket',
    receiptHeader: 'RESIBO / CLAIM TICKET',
    receiptOrderNo: 'Order No',
    receiptCustomer: 'Kliyente',
    receiptContact: 'Telepono',
    receiptService: 'Serbisyo',
    receiptSteps: 'Mga Hakbang',
    receiptIncludes: 'Kasama',
    receiptTemp: 'Temperatura',
    receiptWeight: 'Timbang',
    receiptItems: 'Piraso',
    receiptNotes: 'Tala',
    receiptReceived: 'Natanggap',
    receiptTotal: 'KABUUAN',
    receiptAmountPaid: 'Nabayad ',
    receiptBalanceDue: 'Balanse ',
    receiptStatus: 'Katayuan',
    receiptPayment: 'Pagbabayad',
    receiptPaidVia: (method) => `BAYAD (${method})`,
    receiptPartialPaid: (paid, due) => `PAUNANG BAYAD (${paid} bayad · ${due} balanse)`,
    receiptUnpaidPickup: 'HINDI PA BAYAD - bayad pagkuha',
    receiptFooter: 'Ipakita ang order number na ito kapag kukunin ang labahan. Salamat!',
    closeBtn: 'Isara',
    okBtn: 'OK',

    logCleanStart: 'Malinis na simula - walang lumang data',
    logOrderReceived: (orderNo, customer, steps) => `Natanggap ang ${orderNo} (${customer}) - ${steps}`,
    logOrderPaid: (orderNo, method) => `Nabayaran ang ${orderNo} gamit ang ${method}`,
    logPartialPayment: (orderNo, paid, balance, method) =>
      `${orderNo} paunang bayad ${paid} gamit ang ${method} (balanse: ${balance})`,
    logOrderDelivered: (orderNo, customer) => `Naibigay ang ${orderNo} kay ${customer}`,
    logOrderVoided: (orderNo) => `KINANSELA ang ${orderNo}`,
    logOrderReady: (orderNo, customer, contact) =>
      `HANDA NA ang ${orderNo} - inabisuhan ang kliyente (simulasyon): ${customer} (${contact})`,
    logFinishedStage: (orderNo, doneStage, nextStage) =>
      `Tapos na ang ${orderNo} sa ${doneStage}, naghihintay ng ${nextStage}`,
    logStartedStage: (orderNo, stage, machine, mins) =>
      `Nagsimula ang ${orderNo} sa ${stage} gamit ang ${machine} (${mins} min)`,
    logResetAdmin: 'Ni-reset ng admin ang lahat ng data',

    invHeading: 'Imbentaryo ng Gamit',
    invSubtitle: 'Awtomatikong nababawas ang sabon, pampalambot, at bag sa bawat bagong order',
    invDetergent: 'Sabon Panlaba',
    invSoftener: 'Fabric Softener',
    invBags: 'Mga Laundry Bag',
    invUnitMl: 'mL',
    invUnitPcs: 'piraso',
    invCurrentStock: 'Natitirang stock',
    invMinThreshold: 'Babala kapag bumaba sa',
    invTotalUsed: 'Nagamit na',
    invStatusOk: 'Sapat pa',
    invStatusLow: 'Paubos na',
    invStatusEmpty: 'Ubos na',
    invRestockBtn: 'Magdagdag',
    invRestockPlaceholder: 'Bilang',
    invSetThresholdBtn: 'I-save ang babala',
    invLowStockBanner: (items) => `Babala sa mababang stock: Kailangang dagdagan ang ${items}.`,
    invManageInventory: 'Buksan ang Imbentaryo',
    invEstimatedUsage: (det, soft, bags) =>
      `Tinatayang gamit: ${det} mL sabon · ${soft} mL pampalambot · ${bags} ${bags === 1 ? 'bag' : 'mga bag'}`,
    invLowStockWarningNewOrder: (items) => `Babala: paubos na ang ${items}.`,
    invRestockedMsg: (item, amount, unit) => `Nadagdagan ng +${amount} ${unit} ang ${item}.`,
    invThresholdUpdated: (item, threshold, unit) =>
      `Na-update sa ${threshold} ${unit} ang babala para sa ${item}.`,
    invUsageRulesTitle: 'Awtomatikong Pagbawas ng Stock',
    invUsageRulesDesc:
      'Ang mga order na may Paglalaba ay gumagamit ng 15 mL sabon at 10 mL pampalambot kada kg (22 mL / 15 mL sa Full Service Premium). Bawat order ay gumagamit ng hindi bababa sa 1 bag kada 6 kg.',
    invLastRestocked: 'Huling dinagdagan',
    invNeverRestocked: 'Unang stock',
    logLowStock: (item, remaining, unit) => `BABALA SA STOCK: ${item} ay nasa ${remaining} ${unit} na lang`,
    logRestocked: (item, amount, unit) => `Dinagdagan ang ${item} (+${amount} ${unit})`,

    fulfillmentLabel: 'Paraan ng pagkuha',
    fulfillmentWalkIn: 'Walk-in (Counter)',
    fulfillmentPickupDelivery: 'Pick-up at Delivery',
    customerAddressLabel: 'Address ng kliyente',
    customerAddressPlaceholder: 'Numero ng bahay, Kalye, Barangay, Palatandaan',
    assignedRiderLabel: 'Naka-assign na rider',
    customRiderOption: 'Ibang rider...',
    customRiderPlaceholder: 'Ilagay ang pangalan ng rider',
    deliveryTimeLabel: 'Petsa at oras ng delivery',
    errMissingDeliveryDetails: 'Pakilagay ang address, rider, at oras ng delivery.',
    delHeading: 'Iskedyul ng Pick-up at Delivery',
    delSubtitle: 'Mag-assign ng rider, pamahalaan ang address ng kliyente, at subaybayan ang oras ng delivery',
    delScheduledCount: 'Naka-iskedyul',
    delEnRouteCount: 'Papunta na',
    delCompletedCount: 'Naideliver na',
    delActiveRiders: 'Mga aktibong rider',
    delFilterAllRiders: 'Lahat ng rider',
    delStatusScheduled: 'Naka-iskedyul',
    delStatusEnRoute: 'Papunta na',
    delStatusDelivered: 'Naideliver',
    colAddress: 'Address',
    colRider: 'Rider',
    colDeliveryTime: 'Oras ng delivery',
    colDispatch: 'Paghatid',
    scheduleDeliveryBtn: 'I-iskedyul ang delivery',
    editScheduleBtn: 'I-edit ang iskedyul',
    dispatchRiderBtn: 'Ipadala ang rider',
    completeDeliveryBtn: 'Tapusin ang delivery',
    noScheduledDeliveries: 'Wala pang naka-iskedyul na pick-up at delivery.',
    delModalTitle: 'I-iskedyul ang Pick-up at Delivery',
    delModalSave: 'I-save ang iskedyul',
    infoDeliveryScheduled: (orderNo, rider) => `Naka-iskedyul ang delivery ng ${orderNo} kay ${rider}.`,
    infoRiderDispatched: (orderNo, rider) => `Papunta na si ${rider} upang ihatid ang ${orderNo}.`,
    receiptAddress: 'Address',
    receiptRider: 'Rider',
    receiptDeliveryTime: 'Delivery',
    logDeliveryScheduled: (orderNo, rider, time) =>
      `Naka-iskedyul ang delivery ng ${orderNo} (${rider} sa ${time})`,
    logRiderDispatched: (orderNo, rider, address) =>
      `Ipinadala ang ${orderNo} kasama si ${rider} sa ${address}`,

    bagTagTitle: 'Mga Tag ng Laundry Bag',
    bagOfTotal: (bag, total) => `Bag ${bag} sa ${total}`,
    bagCountShort: (count) => `${count} ${count === 1 ? 'bag' : 'mga bag'}`,
    claimTicketBarcode: 'Claim Ticket Code',
    receiptTabReceipt: 'Resibo at Ticket',
    receiptTabBagTags: 'Mga Bag Tag (QR at Barcode)',
    receiptBagsTagged: 'Mga bag tag',
    scanTicketBtn: 'I-scan ang Ticket',
    scanModalTitle: 'I-scan ang Claim Ticket / Bag Tag',
    scanModalSubtitle: 'I-scan o ilagay ang barcode/QR ng claim ticket o bag tag sa pagkuha',
    scanInputPlaceholder: 'hal. AC-2026-00001 o AC-2026-00001-B1',
    scanLookupBtn: 'Suriin',
    scanCameraStart: 'Gamitin ang camera',
    scanCameraStop: 'Itigil ang camera',
    scanCameraUnsupported: 'Hindi suportado ang camera barcode scanner sa browser na ito. Mag-type o gumamit ng USB scanner.',
    scanCameraDenied: 'Walang access sa camera. Mag-type ng code o pumili ng order sa ibaba.',
    scanQuickTestLabel: 'Mabilisang pag-scan ng mga aktibong bag tag',
    scanNoActiveOrders: 'Wala pang aktibong order na may tag. Gumawa muna ng order.',
    scanMatchedTitle: 'Naberipikang Order',
    scanBagMatchedBadge: (bag, total, tagCode) => `Tugmang Bag ${bag} sa ${total} (${tagCode})`,
    scanErrNotFound: (code) => `Walang order o bag tag na tugma sa "${code}".`,
    scanCompletePickupBtn: 'Kumpletuhin ang pagkuha (Markahang naibigay)',
    scanCollectAndDeliverBtn: 'Kunin ang bayad at kumpletuhin ang pagkuha',
    scanAlreadyDelivered: 'Nakuha o naideliver na ang order na ito.',
    scanOrderVoided: 'Kinansela ang order na ito at hindi maaaring ilabas.',
    scanNotReadyWarning: (status) => `Kasalukuyang ${status} ang order — maghintay hanggang Handa na bago ibigay.`,
    scanViewReceiptBtn: 'Tingnan ang resibo at mga bag tag',

    expHeading: 'Mga Gastos at Kita',
    expSubtitle: 'Subaybayan ang kuryente/tubig, gamit, at sahod kasama ng benta para makita ang netong kita',
    expCatUtilities: 'Kuryente at Tubig',
    expCatSupplies: 'Mga Gamit',
    expCatWages: 'Sahod',
    expCatOther: 'Iba pa',
    expCollectedSales: 'Nakolektang benta',
    expGrossSales: 'Kabuuang benta',
    expTotalExpenses: 'Kabuuang gastos',
    expNetProfit: 'Netong kita',
    expProfitMargin: (pct) => `Margin: ${pct}%`,
    expBreakdownTitle: 'Pagkakahati ng gastos ayon sa kategorya',
    expFormTitle: 'Magtala ng bagong gastos',
    expQuickPresetsLabel: 'Mabilisang lagay',
    expPresetElectricity: 'Bayad sa kuryente',
    expPresetWater: 'Bayad sa tubig',
    expPresetSupplies: 'Sabon at gamit',
    expPresetWages: 'Arawang sahod ng staff',
    expPresetRider: 'Allowance ng rider',
    expCategoryLabel: 'Kategorya',
    expDescriptionLabel: 'Paglalarawan',
    expDescriptionPlaceholder: 'hal. Bayad sa kuryente, dagdag sabon, sahod sa shift',
    expAmountLabel: 'Halaga (₱)',
    expDateLabel: 'Petsa',
    expNotesPlaceholder: 'Numero ng resibo, supplier, o detalye...',
    expAddBtn: 'Idagdag ang gastos',
    expSearchPlaceholder: 'Hanapin paglalarawan / tala / staff',
    expColCategory: 'Kategorya',
    expColDescription: 'Paglalarawan',
    expColAmount: 'Halaga',
    expColRecordedBy: 'Nagtala',
    expDeleteBtn: 'Alisin',
    expNoExpenses: 'Wala pang naitalang gastos. Magdagdag ng utilities, gamit, o sahod upang makita ang netong kita.',
    expCountText: (n) => `${n} ${n === 1 ? 'gastos' : 'mga gastos'}`,
    expErrMissingDesc: 'Pakilagay ang paglalarawan ng gastos.',
    expErrInvalidAmount: 'Maglagay ng halagang higit sa 0.',
    expAddedMsg: (desc, amount) => `Naitala ang gastos: ${desc} (${amount}).`,
    expDeletedMsg: (desc) => `Inalis ang gastos na "${desc}".`,
    expReportsSummaryTitle: 'Mga gastos at netong kita',
    expShareOfTotal: (pct) => `${pct}% ng gastos`,
    dashNetProfit: 'Netong kita',
    dashExpensesLabel: 'Kabuuang gastos',
    dashProfitMarginLabel: 'Profit margin',
    dashOpenExpenses: 'Tingnan ang gastos',
    logExpenseAdded: (category, desc, amount) => `Naitala ang gastos [${category}]: ${desc} (${amount})`,
    logExpenseDeleted: (desc, amount) => `Inalis ang gastos: ${desc} (${amount})`,

    usersHeading: 'Mga Tauhan at Role',
    usersSubtitle: 'Magdagdag, mag-update, o mag-alis ng mga account ng kawani at admin na naka-hash sa server',
    usersTotalCount: 'Kabuuang account',
    usersAdminCount: 'Mga Admin',
    usersStaffCount: 'Mga Kawani',
    usersAddFormTitle: 'Magdagdag ng bagong account',
    usersDisplayNameLabel: 'Pangalan',
    usersPasswordMinHint: 'Hindi bababa sa 6 na karakter',
    usersAddBtn: 'Gumawa ng account',
    usersColAccount: 'Account',
    usersColRole: 'Role',
    usersColStatus: 'Katayuan',
    usersColActions: 'Mga Aksyon',
    usersStatusActive: 'Aktibo',
    usersStatusDisabled: 'Hindi aktibo',
    usersEnableBtn: 'I-enable',
    usersDisableBtn: 'I-disable',
    usersResetPwBtn: 'Password',
    usersDeleteBtn: 'Alisin',
    usersYouLabel: 'Kasalukuyang gamit',
    usersEnvManagedNote: 'Pinamamahalaan ng server passcode',
    usersAddedMsg: (name, role) => `Nagawa ang ${role} account para kay ${name}.`,
    usersUpdatedMsg: (name) => `Na-update ang account ni ${name}.`,
    usersRemovedMsg: (name) => `Inalis ang account ni ${name}.`,
    usersResetPwTitle: 'Baguhin ang password',
    usersNewPwLabel: 'Bagong password (min 6 karakter)',
    usersSavePwBtn: 'I-update ang password',
    usersRemoveConfirmTitle: 'Alisin ang user account',
    usersRemoveConfirmBody: (name, username) =>
      `Alisin si ${name} (@${username})? Mawawala agad ang kanyang access at hindi na ito maibabalik.`,
    usersConfirmYesRemove: 'Oo, alisin',
    usersErrUsernameTaken: 'Ginagamit na ang username na iyon.',
    usersErrLastAdmin: 'Kailangan ng hindi bababa sa isang aktibong Admin account.',
    usersErrSelfAction: 'Hindi maaaring i-disable o alisin ang account na kasalukuyan mong gamit.',
    usersErrEnvLocked: 'Ang account na ito ay kontrolado ng ADMIN_PASSCODE sa server.',
    logUserAdded: (username, role) => `Nagdagdag ng ${role} login: @${username}`,
    logUserUpdated: (username) => `Na-update ang login settings para kay @${username}`,
    logUserRemoved: (username) => `Inalis ang login: @${username}`,

    changePwBtn: 'Palitan ang Password',
    changePwTitle: 'Palitan ang iyong password',
    changePwCurrentLabel: 'Kasalukuyang password',
    changePwNewLabel: 'Bagong password (min 6 character)',
    changePwConfirmLabel: 'Kumpirmahin ang bagong password',
    changePwSaveBtn: 'I-update ang password',
    changePwSuccess: 'Na-update na ang iyong password.',
    changePwErrWrongCurrent: 'Mali ang kasalukuyang password.',

    stepReceived: 'Natanggap',
    stepWashing: 'Nilalabhan',
    stepDrying: 'Pinatutuyo',
    stepIroning: 'Pinaplantsa',
    stepReady: 'Handa nang kunin',
    stepDelivered: 'Naihatid na',
    processingHeading: 'I-update ang estado ng pagproseso',
    markReceivedBtn: 'Markahan: Natanggap',
    markWashingBtn: 'Markahan: Nilalabhan',
    markDryingBtn: 'Markahan: Pinatutuyo',
    markIroningBtn: 'Markahan: Pinaplantsa',
    markReadyBtn: 'Markahan: Handa nang Kunin',
    processingUpdatedMsg: (orderNo, stage) => `Minarkahan ang ${orderNo} bilang ${stage}.`,
    logProcessingUpdated: (orderNo, stage) => `Na-update ang estado ng ${orderNo} sa ${stage}`,

    addCustomerBtn: '+ Magdagdag ng Kliyente',
    addCustomerTitle: 'Magdagdag ng bagong kliyente',
    customerAddressOptLabel: 'Address (opsyonal)',
    customerNotesOptLabel: 'Mga paalala / tala (opsyonal)',
    customerNotesPlaceholder: 'Paboritong sabon, paraan ng tupi, palatandaan...',
    saveCustomerBtn: 'I-save ang kliyente',
    customerAddedMsg: (name) => `Nai-save ang impormasyon ni ${name}.`,
    errCustomerExists: 'Mayroon nang kliyente na may ganitong pangalan at kontak.',
    viewCustomerBtn: 'Tingnan',
    customerInfoTitle: 'Impormasyon ng Kliyente',
    customerOrdersHeading: 'Kasaysayan ng mga Order',
    customerNoOrdersYet: 'Wala pang order na nakatala para sa kliyenteng ito.',
    customerNewOrderBtn: '+ Bagong Order para sa Kliyente',
    selectSavedCustomerLabel: 'Pumili ng nakatalang kliyente (opsyonal)',
    selectSavedCustomerPlaceholder: 'Maglagay ng bago o pumili ng nakatalang kliyente...',
    logCustomerAdded: (name, contact) => `Nagdagdag ng kliyente: ${name} (${contact})`,

    generateClaimTicketBtn: 'Gumawa ng Claim Ticket',
    colPaymentStatus: 'Pagbabayad',

    trackHeading: 'Pagsubaybay ng Order',
    trackSubtitle: 'Maghanap gamit ang claim number o bag tag upang makita ang kasalukuyang estado',
    trackSearchPlaceholder: 'Ilagay ang claim number (hal. AC-2026-00001 o #1)',
    trackCheckBtn: 'Suriin ang Estado',
    trackScanQrBtn: 'I-scan ang QR Code',
    trackCurrentStatusTitle: 'Kasalukuyang Estado ng Order',
    trackStepTimelineTitle: 'Daloy ng Pagproseso ng Labada',
    trackRecentTicketsLabel: 'Mga kamakailang claim number',
    trackNoMatch: (query) => `Walang order na tumugma sa claim number na "${query}".`,
    trackEmptyPrompt: 'Maglagay ng claim number sa itaas o pumili ng ticket upang makita ang detalye.',
    trackQueuePosLabel: 'Posisyon sa pila',
    trackMachineLabel: 'Nakatalagang makina',
    trackCreatedLabel: 'Natanggap',
    trackPaidLabel: 'Binayaran noong',
    trackDeliveredLabel: 'Nakuha / Naihatid',
    trackNotPaidYet: 'Hindi pa bayad',

    notifHeading: 'Mga Abiso sa Kliyente',
    notifSubtitle: 'Magpadala ng tunay na SMS, paalala sa pagkuha, at update sa paghatid',
    notifTypeReady: 'Handa nang Kunin',
    notifTypeReminder: 'Paalala sa Pagkuha',
    notifTypeDelivery: 'Update sa Paghatid',
    notifSelectOrderLabel: 'Order / Claim Number',
    notifTypeLabel: 'Uri ng abiso',
    notifMessageLabel: 'Mensahe sa SMS (maaaring baguhin)',
    notifSendBtn: 'Itala Lang',
    notifCopyBtn: 'Kopyahin',
    notifCopiedMsg: 'Nakopya ang mensahe ng abiso.',
    notifSentSuccess: (orderNo, customer) => `Naitala ang abiso para sa ${orderNo} (${customer}).`,
    notifHistoryTitle: 'Talaan ng mga Naipadalang SMS at Abiso',
    notifNoHistory: 'Wala pang naipapadalang SMS o abiso.',
    notifColTime: 'Ipinadala',
    notifColType: 'Uri',
    notifColMessage: 'Mensahe',
    notifColSentBy: 'Nagpadala',
    notifColDeliveryStatus: 'Katayuan ng SMS',
    notifyCustomerBtn: 'Abiso / SMS',
    sendDeliveryUpdateBtn: 'Update sa Paghatid',
    notifTemplateReady: (orderNo, customer, total, paid) =>
      `Magandang araw ${customer}, ang iyong labada sa AquaCare (${orderNo}) ay HANDA NANG KUNIN. Total: ${total} (${paid ? 'Bayad na' : 'Babayaran sa pagkuha'}).`,
    notifTemplateReminder: (orderNo, _customer, total, paid) =>
      `Paalala mula sa AquaCare: Ang iyong labada (${orderNo}) ay handa na at naghihintay na kunin. Total: ${total} (${paid ? 'Bayad na' : 'Babayaran sa pagkuha'}). Pakikuha sa lalong madaling panahon.`,
    notifTemplateDelivery: (orderNo, customer, rider, time, address) =>
      `Magandang araw ${customer}, update para sa order ${orderNo}: Si rider ${rider || 'nakatalaga'} ay nakatakda sa ${time || 'ngayon'} papunta sa ${address || 'inyong address'}.`,
    logNotificationSent: (type, orderNo, customer) => `Nagpadala ng abisong ${type} para sa ${orderNo} (${customer})`,

    smsGatewayStatusLabel: 'SMS Gateway',
    smsGatewayConnected: (provider, sender) => `Konektado (${provider} · ${sender})`,
    smsGatewayNotConfigured: 'Hindi pa naka-set sa server',
    smsGatewaySetupHint: 'Ilagay ang SEMAPHORE_API_KEY o TWILIO_ACCOUNT_SID/TWILIO_AUTH_TOKEN/TWILIO_FROM_NUMBER sa Secrets para sa awtomatikong SMS, o gamitin ang Buksan sa Phone SMS sa ibaba.',
    smsSendRealBtn: 'Ipadala ang Tunay na SMS',
    smsSendingBtn: 'Ipinapadala ang SMS...',
    smsOpenPhoneBtn: 'Buksan sa Phone SMS',
    smsRecordOnlyBtn: 'Itala Lang',
    smsCharCount: (chars, segments) => `${chars} letra · ${segments} SMS`,
    smsSentRealSuccess: (phone, provider) => `Naipadala ang SMS sa ${phone} gamit ang ${provider}.`,
    smsFailedErr: (reason) => `Nabigo ang pagpapadala ng SMS: ${reason}`,
    smsPhoneOpenedMsg: (phone) => `Binuksan ang SMS app ng telepono para sa ${phone}.`,
    smsInvalidPhoneErr: 'Maglagay ng wastong numero ng telepono (hindi bababa sa 7 numero).',
    smsAutoOnReadyLabel: 'Auto-SMS kapag Handa na',
    smsAutoOnReadyHint: 'Kusang magpadala ng SMS kapag handa nang kunin ang order',
    smsAutoReadySuccess: (orderNo, phone) => `Kusang naipadala ang SMS para sa ${orderNo} papunta sa ${phone}.`,
    pickupRemindersTitle: 'Mga Naghihintay na Paalala sa Pagkuha',
    pickupRemindersSubtitle: 'Mga order na Handa nang Kunin at hindi pa nakukuha',
    pickupRemindersEmpty: 'Walang naghihintay na order na handa nang kunin sa ngayon.',
    pickupRemindersSendBtn: 'Magpadala ng Paalala',
    pickupRemindersSentCount: (count) => `${count} paalala naipadala`,
    notifStatusSent: (provider) => `Naipadala (${provider})`,
    notifStatusFailed: 'Nabigo ang SMS',
    notifStatusPhone: 'Phone SMS App',
    notifStatusLogged: 'Naitala',

    scanVerifyChecklistLabel: (customer, bags) =>
      `Nakumpirma ang pangalan ng kliyente (${customer}) at lahat ng ${bags} bag tag`,
    scanVerifyErrCheck: 'Lagyan muna ng tsek ang pagpapatunay ng pagkuha ng kliyente.',
    logPickupVerified: (orderNo, customer) => `Napatunayan ang pagkuha ng order ${orderNo} (${customer})`,

    addOnsLabel: 'Mga dagdag / Add-ons (opsyonal)',
    addOnsHint: 'Pumili ng mga dagdag na serbisyo para sa order na ito',
    addOnSoftener: 'Fabric Softener',
    addOnExtraRinse: 'Dagdag Banlaw',
    addOnStainTreatment: 'Pagtanggal ng Mantsa',
    addOnScentBooster: 'Pabango sa Damit',
    baseLaundryLabel: 'Pangunahing serbisyo',
    addOnsSubtotalLabel: 'Mga dagdag',
    receiptAddOns: 'Mga Dagdag',

    dbSectionTitle: 'Database at XAMPP PHP',
    dbSectionSubtitle: 'Naka-save sa SQLite ang mga tala dito at maaaring i-export para sa XAMPP MySQL / MariaDB.',
    dbConnectedLabel: 'Aktibong database',
    dbEngineSqlite: 'SQLite (Local Server)',
    dbEngineMysql: 'MySQL / MariaDB (XAMPP PHP)',
    dbExportSqlBtn: 'I-download ang MySQL (.sql)',
    dbExportingSqlBtn: 'Inihahanda ang .sql...',
    dbExportSqlSuccess: 'Na-download ang aquacare_mysql.sql para sa phpMyAdmin.',
    dbExportSqlError: 'Hindi ma-export ang MySQL database file.',
    dbXamppStepsTitle: 'Paano patakbuhin sa XAMPP (Apache + MySQL + PHP)',
    dbXamppStep1: 'I-start ang Apache at MySQL sa XAMPP Control Panel.',
    dbXamppStep2: 'Buksan ang phpMyAdmin at i-import ang aquacare_mysql.sql upang magawa ang aquacare_db.',
    dbXamppStep3: 'I-build ang frontend (npm run build) at kopyahin ang dist/ + xampp-php/ sa C:\\xampp\\htdocs\\aquacare\\.',
    dbXamppStep4: 'Buksan ang http://localhost/aquacare/ sa iyong browser.',
    dbExportZipBtn: 'I-download ang XAMPP Bundle (.zip)',
    dbExportingZipBtn: 'Ginagawa ang ZIP...',
    dbExportZipSuccess: 'Na-download ang aquacare_xampp_php.zip — i-extract sa C:\\xampp\\htdocs\\.',
    dbExportZipError: 'Hindi mabuo ang XAMPP PHP bundle.',
    dbBackupsTitle: 'Naka-save na Data at Backup',
    dbBackupsSubtitle: 'Nananatiling naka-save ang mga order, kliyente, at gastos sa pagitan ng mga session at may awtomatikong backup.',
    dbCreateBackupBtn: 'Gumawa ng Backup Ngayon',
    dbCreatingBackupBtn: 'Gumagawa ng backup...',
    dbImportBackupBtn: 'I-restore mula sa File (.json)',
    dbImportingBackupBtn: 'Ibinabalik...',
    dbDownloadBackupBtn: 'I-download',
    dbRestoreBackupBtn: 'I-restore',
    dbRestoringBackupBtn: 'Ibinabalik...',
    dbBackupCreatedMsg: 'Naka-save na ang backup snapshot.',
    dbBackupCreateErr: 'Hindi makagawa ng backup snapshot.',
    dbBackupRestoreSuccess: 'Matagumpay na naibalik ang backup.',
    dbBackupRestoreErr: 'Hindi maibalik ang backup file.',
    dbBackupDownloadErr: 'Hindi ma-download ang backup file.',
    dbNoBackupsYet: 'Wala pang backup. Awtomatikong gumagawa ng backup kapag may na-save na order, o pindutin ang Gumawa ng Backup Ngayon.',
    dbBackupKindAuto: 'Auto',
    dbBackupKindManual: 'Manwal',
    dbBackupKindSafety: 'Safety',
    dbRecordsSummary: (orders, customers, expenses) =>
      `${orders} order · ${customers} kliyente · ${expenses} gastos`,
    dbRestoreConfirmTitle: 'I-restore ang backup',
    dbRestoreConfirmBody: (when, orders) =>
      `Palitan ang kasalukuyang data gamit ang backup mula ${when} (${orders} order)? Magse-save muna ng safety backup ng kasalukuyang data.`,
    dbConfirmRestoreBtn: 'I-restore ang backup',

    priceListHeading: 'Listahan ng Presyo ng Labahan',
    priceListSubtitle: 'Baguhin ang presyo bawat kilo ng serbisyo at bayad sa mga dagdag para sa mga bagong order.',
    priceServicesTitle: 'Mga Serbisyo sa Labahan (Bawat Kilo)',
    priceServicesSubtitle: 'Itakda ang presyo bawat kilo ng bawat serbisyo. Tinataya sa 0.3 kg bawat piraso kung walang timbang.',
    priceAddOnsTitle: 'Mga Dagdag na Serbisyo (Bawat Order)',
    priceAddOnsSubtitle: 'Nakatakdang bayad na idinaragdag nang isang beses sa order kapag pinili.',
    priceColService: 'Serbisyo',
    priceColStages: 'Mga Hakbang',
    priceColCurrentRate: 'Aktibong Presyo',
    priceColRatePerKg: 'Presyo (₱ / kg)',
    priceColSampleLoad: 'Halimbawa (5 kg)',
    priceColAddOn: 'Dagdag',
    priceColCurrentFee: 'Aktibong Bayad',
    priceColFlatFee: 'Bayad (₱)',
    priceEstimatorTitle: 'Pagtataya ng Presyo ng Order',
    priceEstimatorWeightLabel: 'Timbang para sa pagsubok (kg)',
    priceEstimatorBase: 'Bayad sa serbisyo',
    priceEstimatorExtras: 'Napiling dagdag',
    priceEstimatorTotal: 'Tinatayang kabuuan',
    priceSaveBtn: 'I-save ang mga Presyo',
    priceResetBtn: 'Ibalik sa Default',
    priceSavedMsg: 'Na-save na ang listahan ng presyo at ginagamit na sa mga bagong order.',
    priceResetMsg: 'Naibalik sa default ang listahan ng presyo.',
    priceInvalidErr: 'Maglagay ng wastong presyo (₱0 o pataas) para sa lahat ng serbisyo at dagdag.',
    priceUnsavedBadge: 'May hindi pa na-save na pagbabago',
    priceNoteExistingOrders: 'Agad na mailalapat sa mga bagong order ang mga pagbabago. Nananatili ang presyo ng mga naunang order.',
    priceAdminOnlyNote: 'Store Admin lamang ang makakapagbago ng presyo. Tingnan lamang ang aktibong taripa.',
    logPriceListUpdated: (by) => `Binago ni ${by} ang listahan ng presyo`,

    repPeriodDay: 'Araw-araw',
    repPeriodWeek: 'Lingguhan',
    repPeriodMonth: 'Buwanan',
    repPeriodAll: 'Lahat',
    repJumpToday: 'Ngayon',
    repJumpThisWeek: 'Ngayong Linggo',
    repJumpThisMonth: 'Ngayong Buwan',
    repPrevPeriod: 'Nakaraan',
    repNextPeriod: 'Susunod',
    repScopeShowing: (label, orders) => `${label} · ${orders} order (Asia/Manila PHT)`,
    repGrossSales: 'Kabuuang benta',
    repAvgOrder: 'Karaniwang order',
    repTrendTitle: 'Tsart ng Benta at Gastos',
    repTrendDailyLabel: 'Araw-araw (14 araw)',
    repTrendWeeklyLabel: 'Lingguhan (8 linggo)',
    repTrendMonthlyLabel: 'Buwanan (12 buwan)',
    repLegendSales: 'Benta',
    repLegendCollected: 'Nakolekta',
    repLegendExpenses: 'Gastos',
    repNoPeriodOrders: 'Walang naitalang order sa saklaw na ito.',
    repBusiestHoursTitle: 'Pinaka-abalang Oras',
    repBusiestHoursSubtitle: 'Dami ng order ayon sa oras ng araw (Asia/Manila PHT)',
    repPeakHourLabel: 'Pinaka-abalang oras',
    repPeakDayLabel: 'Pinaka-abalang araw',
    repRushWindowLabel: 'Rush hour',
    repOrdersCountShort: (count) => `${count} order`,
    repServiceMixTitle: 'Bahagi ng Bawat Serbisyo',
    repExportCsvBtn: 'I-export ang CSV',
    repClickBarHint: 'Pindutin ang bar upang tingnan ang petsang iyon',
  },

  ceb: {
    business: 'AquaCare',
    tagline: 'Sistema sa Pagdumala sa Labada',
    simClock: 'Oras sa simulasyon',
    dayPrefix: 'Adlaw',
    newOrderAction: '+ Bag-ong Order',
    logOut: 'Log out',
    lightMode: 'Hayag',
    nightMode: 'Gabii',
    languageLabel: 'Pinulongan',
    timeZoneLabel: 'Time zone',
    dateTimeLabel: 'Petsa ug oras',

    navDashboard: 'Dashboard',
    navNewOrder: 'Bag-ong Order',
    navOrders: 'Mga Order',
    navTracking: 'Pagsubay sa Order',
    navMachines: 'Mga Makina',
    navCustomers: 'Mga Kustomer',
    navDeliveries: 'Mga Delivery',
    navNotifications: 'Mga Pahibalo',
    navInventory: 'Imbentaryo',
    navExpenses: 'Mga Gasto',
    navPriceList: 'Listahan sa Presyo',
    navUsers: 'Kawani ug Role',
    navReports: 'Mga Taho',
    navManagementSection: 'Pagdumala',
    adminOnlyLockedMsg: 'Kinahanglan og admin nga account aron maablihan kini.',

    roleAdmin: 'Admin',
    roleStaff: 'Staff',
    userAdminDisplay: 'Tagdumala',
    userStaffDisplay: 'Staff sa Counter',
    signInTitle: 'Pag-sign in aron makapadayon',
    signInSubtitle: 'Isulod ang imong username ug password',
    username: 'Username',
    password: 'Password',
    signInBtn: 'Sulod',
    errWrongCreds: 'Sayop nga username o password.',
    errAccountDisabled: 'Gipugngan sa admin kini nga account.',
    errLockout: 'Sobra kadaghan nga pagsulay. Paghulat og 5 ka segundo.',
    errServerError: 'Napakyas ang hangyo. Palihog sulayi pag-usab.',
    setupTitle: 'Paghimo og administrator account',
    setupSubtitle: 'Wala pay admin account. I-set up ang unang tagdumala aron makasugod.',
    setupDisplayNamePlaceholder: 'pananglitan Tagdumala',
    setupConfirmPassword: 'Kumpirmaha ang password',
    setupCreateAdminBtn: 'Paghimo og admin ug sulod',
    setupErrPasswordMismatch: 'Dili magtakdo ang mga password.',
    setupErrPasswordMin: 'Ang password kinahanglan labing menos 6 ka karakter.',
    setupErrUsernameFormat: 'Ang username kinahanglan 3–32 ka karakter (letra, numero, ., _, -).',
    envAdminNotice: 'Pag-sign in gamit ang imong admin o staff account.',
    setupRecoveryLabel: 'Owner recovery code',
    setupRecoveryPlaceholder: 'pananglitan AQUA-XXXX-XXXX (labing menos 6 ka karakter)',
    setupRecoveryHint: 'Tipigi og tarong kini nga code. Magamit nimo kini aron ma-reset ang admin username o password kon malimtan.',
    setupGenerateBtn: 'Paghimo',
    setupCopyBtn: 'Kopyaha',
    setupCopiedBtn: 'Nakopya na',
    setupErrRecoveryMin: 'Ang recovery code kinahanglan labing menos 6 ka karakter.',
    forgotCredsLink: 'Nakalimot sa username o password?',
    recoveryTitle: 'I-reset ang admin username ug password',
    recoverySubtitle: 'Isulod ang imong Owner Recovery Code aron magbutang og bag-ong administrator username ug password.',
    recoveryCodeLabel: 'Owner recovery code',
    recoveryCodePlaceholder: 'Isulod ang gi-save nga recovery code',
    recoveryNewUsernameLabel: 'Bag-ong admin username',
    recoveryNewPasswordLabel: 'Bag-ong password',
    recoveryConfirmPasswordLabel: 'Kumpirmaha ang bag-ong password',
    recoverySubmitBtn: 'I-reset ug sulod',
    recoveryBackToLogin: 'Balik sa sign in',
    recoveryErrInvalidCode: 'Sayop nga owner recovery code.',
    recoveryErrNotConfigured: 'Wala pay naka-set nga owner recovery code. Sulod isip Admin aron magbutang, o i-set ang ADMIN_PASSCODE sa server.',
    recoveryErrUsernameTaken: 'Gigamit na sa laing account kana nga username.',
    recoveryNotConfiguredHint: 'Pahibalo: Kon walay na-save nga recovery code kaniadto, mahimong gamiton ang ADMIN_PASSCODE kon naka-set sa server.',
    manageRecoveryBtn: 'Owner recovery code',
    manageRecoveryTitle: 'Owner recovery code',
    manageRecoveryDesc: 'Pagbutang o pag-ilis og secret recovery code nga magamit sa login screen kon malimtan ang admin username o password.',
    manageRecoveryConfigured: 'Naka-set na ang recovery code',
    manageRecoveryMissing: 'Wala pay naka-set nga recovery code',
    manageRecoveryCurrentPwLabel: 'Kasamtangang admin password',
    manageRecoveryNewCodeLabel: 'Bag-ong recovery code',
    manageRecoverySaveBtn: 'I-save ang recovery code',
    manageRecoverySavedMsg: 'Na-save na ang owner recovery code. Tipigi kini sa luwas nga lugar.',

    stageWash: 'Paglaba',
    stageDry: 'Pagpauga',
    stageIron: 'Pagplantsa',
    machineWasher: 'Washer',
    machineDryer: 'Dryer',
    machineIron: 'Plantsahan',
    washersPlural: 'Mga Washer',
    dryersPlural: 'Mga Dryer',
    ironingPlural: 'Mga Plantsahan',

    svcWashOnly: 'Laba Lang',
    svcDryOnly: 'Pauga Lang',
    svcIronOnly: 'Plantsa Lang',
    svcWashDry: 'Laba ug Pauga',
    svcWashDryIron: 'Laba, Pauga ug Plantsa',
    svcFull: 'Kompletong Serbisyo (Premium)',
    svcFullPerks: 'Premium nga sabon + pampahumok, pinilo ug pinutos',

    tempCold: 'Bugnaw',
    tempWarm: 'Dagaang',
    tempHot: 'Init',
    payCash: 'Cash',
    payCard: 'Card',
    payEwallet: 'E-Wallet',

    statusOpen: 'Abli',
    statusReady: 'Andam na',
    statusDelivered: 'Nahatag na',
    statusVoid: 'Gikanselar',
    paidLabel: 'Bayad na',
    unpaidLabel: 'Wala pay bayad',
    dueSuffix: 'kulang',

    ordersToday: 'Mga order karon',
    inProcess: 'Giproseso',
    readyForPickup: 'Andam na kuhaon',
    collectedToday: 'Nakolekta karon',
    recentOrders: 'Bag-ong mga order',
    machinesRightNow: 'Mga makina karon',
    ofBusy: (busy, total) => `${busy} sa ${total} ang gigamit`,
    machinesNote: (w, d, i) =>
      `${w} ka washer, ${d} ka dryer, ${i} ka plantsahan. Unahanay nga linya sa matag yugto.`,
    noOrdersYet: 'Wala pay order. Paghimo og bag-ong order aron makita ang linya.',
    createFirstOrder: 'Paghimo og unang order',

    newOrderHeading: 'Bag-ong order',
    newOrderSubtitle: 'Isulod ang detalye sa kustomer ug labada',
    customerName: 'Ngalan sa kustomer',
    customerNamePlaceholder: 'pananglitan Maria Santos',
    contactNumber: 'Numero sa kontak',
    contactPlaceholder: 'pananglitan 0917 123 4567',
    serviceLabel: 'Serbisyo',
    washTempLabel: 'Temperatura sa laba',
    weightKgLabel: 'Timbang (kg)',
    itemCountLabel: 'Ihap sa piraso',
    notesOptional: 'Mga nota (opsyonal)',
    notesPlaceholder: 'Espesyal nga sabon, delikado nga panapton, mantsa...',
    estimatedTotal: 'Gibanabana nga total',
    clearBtn: 'Limpyohi',
    createAndPayBtn: 'Paghimo og order ug pagbayad',
    errMissingNameContact: 'Palihog isulod ang ngalan ug numero sa kontak sa kustomer.',
    errShortContact: 'Ang numero sa kontak nagkinahanglan og labing menos 7 ka numero.',
    errZeroLoad: 'Palihog isulod ang timbang o ihap sa piraso.',

    searchOrdersPlaceholder: 'Pangita order no. / kustomer / kontak',
    exportCsv: 'I-export CSV',
    printBtn: 'I-print',
    filterAll: 'Tanan',
    filterOpen: 'Abli',
    filterReady: 'Andam na',
    filterDelivered: 'Nahatag',
    filterVoid: 'Gikanselar',
    periodToday: 'Karon',
    periodThisMonth: 'Karong bulana',
    periodAllTime: 'Tanan nga oras',
    colOrder: 'Order',
    colCustomer: 'Kustomer',
    colDate: 'Petsa',
    colTotal: 'Total',
    colBalance: 'Balanse',
    colStatus: 'Kahimtang',
    collectPaymentBtn: 'Kolekta og bayad',
    markDeliveredBtn: 'Markahi nga nahatag',
    viewReceiptBtn: 'Tan-awa ang resibo',
    voidOrderBtn: 'Kanselahon ang order',
    orderCountText: (n) => `${n} ${n === 1 ? 'ka order' : 'ka mga order'}`,
    noMatchingOrders: 'Walay order nga motakdo sa gipili nga filter.',
    errSelectOrderFirst: 'Pilia una ang usa ka order gikan sa lista.',
    errOrderVoided: 'Gikanselar na kini nga order.',
    infoAlreadyPaid: (orderNo) => `Bayad na ang ${orderNo}.`,
    errOnlyReadyDeliver: (status) =>
      `Ang mga order nga Andam na ra ang mahatag. Kahimtang karon: ${status}.`,
    errDeliveryCancelled: 'Gikanselar ang paghatag: wala mahuman ang bayad.',
    infoDelivered: (orderNo, customer) => `Nahatag na ang ${orderNo} kang ${customer}. Salamat!`,
    errCannotVoid: 'Ang nahatag o gikanselar na nga order dili na makanselar.',
    voidConfirmTitle: 'Kanselahon ang order',
    voidConfirmBody: (orderNo, customer, paid) =>
      `Kanselahon ang ${orderNo} alang kang ${customer}?${paid ? ' Bayad na kini, busa hinumdumi ang pag-uli sa bayad.' : ''}`,
    confirmYesVoid: 'Oo, kanselaha',
    cancelBtn: 'Ayaw',

    simulationSpeed: 'Katulin sa simulasyon',
    minPerSec: (n) => `${n} min / seg`,
    pauseBtn: 'Hunong',
    resumeBtn: 'Padayon',
    waitingSummary: (w, d, i, r) => `Naghulat: Laba ${w} · Pauga ${d} · Plantsa ${i} · Andam ${r}`,
    idleAvailable: 'Bakante - andam',
    idleLast: (last) => `Bakante - katapusan: ${last}`,
    freeLabel: 'bakante',
    minLeft: (m) => `${m} min nabilin`,
    ordersInShopTitle: 'Mga order sa tindahan (naghulat, naa sa makina, o andam) — unahanay, walay prayoridad',
    colCurrentStep: 'Kasamtangang lakang',
    colTimePos: 'Oras / posisyon',
    stepProgress: (stage, cur, total) => `${stage} (${cur} sa ${total})`,
    runningOn: (machine) => `Nagdagan sa ${machine}`,
    waitingFor: (machine) => `Naghulat sa ${machine}`,
    queuePos: (pos) => `Linya #${pos}`,
    allStepsDone: 'Nahuman tanan',
    readyPickupLabel: 'Andam na kuhaon',
    paidDeliverHint: 'Bayad na - ihatag sa Mga Order',
    unpaidPayHint: 'Wala pay bayad - bayri sa Mga Order',
    noActiveQueue: 'Walay aktibong order sa linya karon.',
    activityLogTitle: 'Talaan sa kalihokan ug pahibalo',

    searchCustomersPlaceholder: 'Pangita kustomer / kontak',
    colContact: 'Kontak',
    colOrders: 'Mga Order',
    colTotalSpent: 'Total nga nagasto',
    colLastOrder: 'Katapusang order',
    noCustomersYet: 'Wala pay rekord sa kustomer.',

    totalOrders: 'Tanan nga order',
    deliveredCount: 'Nahatag na',
    collectedAmount: 'Nakolekta',
    stillToCollect: 'Kolektahon pa',
    salesByService: 'Halina sumala sa serbisyo',
    colService: 'Serbisyo',
    colSales: 'Halina',
    collectedByMethod: 'Nakolekta sumala sa pamaagi sa bayad',
    colPayMethod: 'Pamaagi sa bayad',
    colAmountCollected: 'Kantidad nga nakolekta',
    resetAllData: 'I-reset tanan nga data',
    resetNoteFresh: 'Awtomatikong naka-save ug naka-backup ang mga order ug rekord matag gamit. Paghimo o pag-download og backup sa dili pa mag-reset.',
    resetConfirmTitle: 'I-reset tanan nga data',
    resetConfirmBody: 'Papason tanan nga order ug taho ug magsugod pag-usab sa order 1? Dili na kini mabalik.',
    confirmYesReset: 'I-reset tanan',
    logoutConfirmTitle: 'Mag-log out',
    logoutConfirmBody: 'Sigurado ka ba nga gusto ka mo-log out?',
    confirmYesLogout: 'Log out',
    infoDataCleared: 'Napapas tanan nga data. Ang sunod nga order mao ang numero 1.',

    collectPaymentTitle: 'Kolekta og bayad',
    finalPaymentTitle: 'Katapusang bayad',
    amountDue: 'Kantidad nga bayran',
    paymentMethodLabel: 'Pamaagi sa pagbayad',
    cashReceivedLabel: 'Nadawat nga cash (₱)',
    changeLabel: 'Sukli',
    confirmPaymentBtn: 'Kumpirmaha ang bayad',
    payAtPickupBtn: 'Bayad inig kuha',
    payModeFullBtn: 'Tibuok balanse',
    payModeDepositBtn: 'Deposito / Bahin',
    payDepositAmountLabel: 'Kantidad sa deposito / unang bayad (₱)',
    payHalfBtn: '50%',
    alreadyPaidLabel: 'Nabayran na',
    balanceDueLabel: 'Kulang nga bayronon',
    remainingAfterPayLabel: 'Nahibiling balanse human sa bayad',
    partialStatusLabel: 'Unang bayad',
    depositPaidSummary: (paid) => `Nabayad: ${paid}`,
    balanceDueInline: (due) => `Balanse: ${due}`,
    errInvalidDepositAmount: (due) => `Isulod ang kantidad nga labaw sa ₱0.00 hangtod ${due}.`,
    errEnterCash: 'Isulod ang kantidad sa cash nga nadawat.',
    errInsufficientCash: (due) => `Mas gamay ang nadawat nga cash kaysa bayran (${due}).`,
    paymentReceivedMsg: (method, change, amountPaid, remainingDue) => {
      if (remainingDue) {
        return change
          ? `Nadawat ang deposito nga ${amountPaid} pinaagi sa ${method}. Sukli: ${change} · Kulang: ${remainingDue}`
          : `Nadawat ang deposito nga ${amountPaid} pinaagi sa ${method}. Kulang: ${remainingDue}`;
      }
      return change
        ? `Nadawat ang bayad pinaagi sa ${method}. Sukli: ${change}`
        : `Nadawat ang bayad pinaagi sa ${method}.`;
    },
    receiptModalTitle: 'Resibo / Claim Ticket',
    receiptHeader: 'RESIBO / CLAIM TICKET',
    receiptOrderNo: 'Order No',
    receiptCustomer: 'Kustomer',
    receiptContact: 'Kontak',
    receiptService: 'Serbisyo',
    receiptSteps: 'Mga Lakang',
    receiptIncludes: 'Apil',
    receiptTemp: 'Temperatura',
    receiptWeight: 'Timbang',
    receiptItems: 'Piraso',
    receiptNotes: 'Mga Nota',
    receiptReceived: 'Nadawat',
    receiptTotal: 'TOTAL',
    receiptAmountPaid: 'Nabayad ',
    receiptBalanceDue: 'Balanse ',
    receiptStatus: 'Kahimtang',
    receiptPayment: 'Pagbayad',
    receiptPaidVia: (method) => `BAYAD (${method})`,
    receiptPartialPaid: (paid, due) => `UNANG BAYAD (${paid} bayad · ${due} kulang)`,
    receiptUnpaidPickup: 'WALA PAY BAYAD - bayri inig kuha',
    receiptFooter: 'Palihog ipakita kini nga order number inig kuha sa imong labada. Salamat!',
    closeBtn: 'Sirad-i',
    okBtn: 'OK',

    logCleanStart: 'Limpyo nga pagsugod - walay daan nga data',
    logOrderReceived: (orderNo, customer, steps) => `Nadawat ang ${orderNo} (${customer}) - ${steps}`,
    logOrderPaid: (orderNo, method) => `Nabayran ang ${orderNo} pinaagi sa ${method}`,
    logPartialPayment: (orderNo, paid, balance, method) =>
      `${orderNo} unang bayad ${paid} pinaagi sa ${method} (balanse: ${balance})`,
    logOrderDelivered: (orderNo, customer) => `Nahatag ang ${orderNo} kang ${customer}`,
    logOrderVoided: (orderNo) => `GIKANSELAR ang ${orderNo}`,
    logOrderReady: (orderNo, customer, contact) =>
      `ANDAM NA ang ${orderNo} - gipahibalo ang kustomer (simulasyon): ${customer} (${contact})`,
    logFinishedStage: (orderNo, doneStage, nextStage) =>
      `Nahuman ang ${orderNo} sa ${doneStage}, naghulat sa ${nextStage}`,
    logStartedStage: (orderNo, stage, machine, mins) =>
      `Nagsugod ang ${orderNo} sa ${stage} sa ${machine} (${mins} min)`,
    logResetAdmin: 'Gi-reset sa admin ang tanan nga data',

    invHeading: 'Imbentaryo sa Gamit',
    invSubtitle: 'Awtomatiko nga makuhaan ang sabon, softener, ug bag matag bag-ong order',
    invDetergent: 'Sabon Panglaba',
    invSoftener: 'Fabric Softener',
    invBags: 'Mga Laundry Bag',
    invUnitMl: 'mL',
    invUnitPcs: 'buok',
    invCurrentStock: 'Nahibilin nga stock',
    invMinThreshold: 'Pahibalo kon moubos sa',
    invTotalUsed: 'Nagamit na',
    invStatusOk: 'Sakto pa',
    invStatusLow: 'Gamay na lang',
    invStatusEmpty: 'Hurot na',
    invRestockBtn: 'Pun-i ang stock',
    invRestockPlaceholder: 'Kantidad',
    invSetThresholdBtn: 'I-save ang limit',
    invLowStockBanner: (items) => `Pahibalo sa gamay nga stock: Kinahanglan pun-on ang ${items}.`,
    invManageInventory: 'Ablihi ang Imbentaryo',
    invEstimatedUsage: (det, soft, bags) =>
      `Gibanabana nga gamit: ${det} mL sabon · ${soft} mL softener · ${bags} ${bags === 1 ? 'ka bag' : 'ka mga bag'}`,
    invLowStockWarningNewOrder: (items) => `Pahibalo: gamay na lang ang ${items}.`,
    invRestockedMsg: (item, amount, unit) => `Napuno og +${amount} ${unit} ang ${item}.`,
    invThresholdUpdated: (item, threshold, unit) =>
      `Na-update sa ${threshold} ${unit} ang limit sa pahibalo alang sa ${item}.`,
    invUsageRulesTitle: 'Awtomatiko nga Pagkunhod sa Stock',
    invUsageRulesDesc:
      'Ang mga order nga naay Paglaba mogamit og 15 mL sabon ug 10 mL softener matag kg (22 mL / 15 mL sa Full Service Premium). Matag order mogamit og labing menos 1 ka bag matag 6 kg.',
    invLastRestocked: 'Katapusang gipun-an',
    invNeverRestocked: 'Sinugdanang stock',
    logLowStock: (item, remaining, unit) => `GAMAY NA ANG STOCK: Ang ${item} naa na lang sa ${remaining} ${unit}`,
    logRestocked: (item, amount, unit) => `Gipun-an ang ${item} (+${amount} ${unit})`,

    fulfillmentLabel: 'Pamaagi sa pagkuha',
    fulfillmentWalkIn: 'Walk-in (Counter)',
    fulfillmentPickupDelivery: 'Pick-up ug Delivery',
    customerAddressLabel: 'Address sa kustomer',
    customerAddressPlaceholder: 'Numero sa balay, Dalan, Barangay, Timailhan',
    assignedRiderLabel: 'Gi-assign nga rider',
    customRiderOption: 'Laing rider...',
    customRiderPlaceholder: 'Isulod ang ngalan sa rider',
    deliveryTimeLabel: 'Petsa ug oras sa delivery',
    errMissingDeliveryDetails: 'Palihog isulod ang address, rider, ug oras sa delivery.',
    delHeading: 'Iskedyul sa Pick-up ug Delivery',
    delSubtitle: 'Pag-assign og rider, pagdumala sa address sa kustomer, ug pagsubay sa oras sa delivery',
    delScheduledCount: 'Naka-iskedyul',
    delEnRouteCount: 'Nagpadulong na',
    delCompletedCount: 'Nahatod na',
    delActiveRiders: 'Mga aktibong rider',
    delFilterAllRiders: 'Tanan nga rider',
    delStatusScheduled: 'Naka-iskedyul',
    delStatusEnRoute: 'Nagpadulong na',
    delStatusDelivered: 'Nahatod',
    colAddress: 'Address',
    colRider: 'Rider',
    colDeliveryTime: 'Oras sa delivery',
    colDispatch: 'Paghatod',
    scheduleDeliveryBtn: 'I-iskedyul ang delivery',
    editScheduleBtn: 'Usba ang iskedyul',
    dispatchRiderBtn: 'Ipadala ang rider',
    completeDeliveryBtn: 'Humanon ang delivery',
    noScheduledDeliveries: 'Wala pay naka-iskedyul nga pick-up ug delivery.',
    delModalTitle: 'I-iskedyul ang Pick-up ug Delivery',
    delModalSave: 'I-save ang iskedyul',
    infoDeliveryScheduled: (orderNo, rider) => `Naka-iskedyul ang delivery sa ${orderNo} kang ${rider}.`,
    infoRiderDispatched: (orderNo, rider) => `Nagpadulong na si ${rider} aron ihatod ang ${orderNo}.`,
    receiptAddress: 'Address',
    receiptRider: 'Rider',
    receiptDeliveryTime: 'Delivery',
    logDeliveryScheduled: (orderNo, rider, time) =>
      `Naka-iskedyul ang delivery sa ${orderNo} (${rider} sa ${time})`,
    logRiderDispatched: (orderNo, rider, address) =>
      `Gipadala ang ${orderNo} uban ni ${rider} ngadto sa ${address}`,

    bagTagTitle: 'Mga Tag sa Laundry Bag',
    bagOfTotal: (bag, total) => `Bag ${bag} sa ${total}`,
    bagCountShort: (count) => `${count} ${count === 1 ? 'ka bag' : 'ka mga bag'}`,
    claimTicketBarcode: 'Claim Ticket Code',
    receiptTabReceipt: 'Resibo ug Ticket',
    receiptTabBagTags: 'Mga Bag Tag (QR ug Barcode)',
    receiptBagsTagged: 'Mga bag tag',
    scanTicketBtn: 'I-scan ang Ticket',
    scanModalTitle: 'I-scan ang Claim Ticket / Bag Tag',
    scanModalSubtitle: 'I-scan o isulod ang barcode/QR sa claim ticket o bag tag inig kuha',
    scanInputPlaceholder: 'pananglitan AC-2026-00001 o AC-2026-00001-B1',
    scanLookupBtn: 'Susiha',
    scanCameraStart: 'Gamita ang camera',
    scanCameraStop: 'Hunonga ang camera',
    scanCameraUnsupported: 'Walay camera barcode scanner niini nga browser. I-type ang code o gamita ang USB scanner.',
    scanCameraDenied: 'Walay access sa camera. Pag-type og code o pilia ang order sa ubos.',
    scanQuickTestLabel: 'Dali nga pag-scan sa mga aktibong bag tag',
    scanNoActiveOrders: 'Wala pay aktibong order nga naay tag. Paghimo una og order.',
    scanMatchedTitle: 'Nakumpirmar nga Order',
    scanBagMatchedBadge: (bag, total, tagCode) => `Nagtakdo nga Bag ${bag} sa ${total} (${tagCode})`,
    scanErrNotFound: (code) => `Walay order o bag tag nga nitakdo sa "${code}".`,
    scanCompletePickupBtn: 'Humanon ang pagkuha (Markahi nga nahatag)',
    scanCollectAndDeliverBtn: 'Kolekta og bayad ug humanon ang pagkuha',
    scanAlreadyDelivered: 'Nakuha o nahatag na kini nga order.',
    scanOrderVoided: 'Gikanselar kini nga order ug dili mahatag.',
    scanNotReadyWarning: (status) => `Kasamtangang ${status} ang order — paghulat hangtod Andam na sa dili pa ihatag.`,
    scanViewReceiptBtn: 'Tan-awa ang resibo ug mga bag tag',

    expHeading: 'Mga Gasto ug Ginansya',
    expSubtitle: 'Sunda ang kuryente/tubig, gamit, ug suholan uban sa halin aron makita ang limpyo nga ginansya',
    expCatUtilities: 'Kuryente ug Tubig',
    expCatSupplies: 'Mga Gamit',
    expCatWages: 'Suholan',
    expCatOther: 'Uban pa',
    expCollectedSales: 'Nakolektang halin',
    expGrossSales: 'Kinatibuk-ang halin',
    expTotalExpenses: 'Total nga gasto',
    expNetProfit: 'Limpyo nga ginansya',
    expProfitMargin: (pct) => `Margin: ${pct}%`,
    expBreakdownTitle: 'Pagkabahin sa gasto sumala sa kategorya',
    expFormTitle: 'Pagrekord og bag-ong gasto',
    expQuickPresetsLabel: 'Dali nga pagpuno',
    expPresetElectricity: 'Bayad sa kuryente',
    expPresetWater: 'Bayad sa tubig',
    expPresetSupplies: 'Sabon ug mga gamit',
    expPresetWages: 'Adlawang suholan',
    expPresetRider: 'Allowance sa rider',
    expCategoryLabel: 'Kategorya',
    expDescriptionLabel: 'Paghulagway',
    expDescriptionPlaceholder: 'pananglitan Bayad sa kuryente, palit sabon, suholan sa staff',
    expAmountLabel: 'Kantidad (₱)',
    expDateLabel: 'Petsa',
    expNotesPlaceholder: 'Numero sa resibo, supplier, o detalye...',
    expAddBtn: 'Idugang ang gasto',
    expSearchPlaceholder: 'Pangita paghulagway / nota / staff',
    expColCategory: 'Kategorya',
    expColDescription: 'Paghulagway',
    expColAmount: 'Kantidad',
    expColRecordedBy: 'Nagrekord',
    expDeleteBtn: 'Tangtanga',
    expNoExpenses: 'Wala pay narekord nga gasto. Pagdugang og utilities, gamit, o suholan aron makalkulo ang ginansya.',
    expCountText: (n) => `${n} ${n === 1 ? 'ka gasto' : 'ka mga gasto'}`,
    expErrMissingDesc: 'Palihog isulod ang paghulagway sa gasto.',
    expErrInvalidAmount: 'Palihog isulod ang kantidad nga labaw sa 0.',
    expAddedMsg: (desc, amount) => `Narekord ang gasto: ${desc} (${amount}).`,
    expDeletedMsg: (desc) => `Gitangtang ang gasto nga "${desc}".`,
    expReportsSummaryTitle: 'Mga gasto ug limpyo nga ginansya',
    expShareOfTotal: (pct) => `${pct}% sa gasto`,
    dashNetProfit: 'Limpyo nga ginansya',
    dashExpensesLabel: 'Total nga gasto',
    dashProfitMarginLabel: 'Profit margin',
    dashOpenExpenses: 'Tan-awa ang mga gasto',
    logExpenseAdded: (category, desc, amount) => `Narekord ang gasto [${category}]: ${desc} (${amount})`,
    logExpenseDeleted: (desc, amount) => `Gitangtang ang gasto: ${desc} (${amount})`,

    usersHeading: 'Mga Kawani ug Role',
    usersSubtitle: 'Pagdugang, pag-usab, o pagtangtang sa mga account sa staff ug admin nga naka-hash sa server',
    usersTotalCount: 'Tanan nga account',
    usersAdminCount: 'Mga Admin',
    usersStaffCount: 'Mga Staff',
    usersAddFormTitle: 'Pagdugang og bag-ong account',
    usersDisplayNameLabel: 'Ngalan',
    usersPasswordMinHint: 'Labing menos 6 ka karakter',
    usersAddBtn: 'Paghimo og account',
    usersColAccount: 'Account',
    usersColRole: 'Role',
    usersColStatus: 'Kahimtang',
    usersColActions: 'Mga Aksyon',
    usersStatusActive: 'Aktibo',
    usersStatusDisabled: 'Dili aktibo',
    usersEnableBtn: 'I-enable',
    usersDisableBtn: 'I-disable',
    usersResetPwBtn: 'Password',
    usersDeleteBtn: 'Tangtanga',
    usersYouLabel: 'Karon gigamit',
    usersEnvManagedNote: 'Gikontrol sa server passcode',
    usersAddedMsg: (name, role) => `Nahimo ang ${role} account alang kang ${name}.`,
    usersUpdatedMsg: (name) => `Na-update ang account ni ${name}.`,
    usersRemovedMsg: (name) => `Gitangtang ang account ni ${name}.`,
    usersResetPwTitle: 'Usba ang password',
    usersNewPwLabel: 'Bag-ong password (min 6 karakter)',
    usersSavePwBtn: 'I-update ang password',
    usersRemoveConfirmTitle: 'Tangtangon ang user account',
    usersRemoveConfirmBody: (name, username) =>
      `Tangtangon si ${name} (@${username})? Mawala dayon ang iyang access ug dili na kini mabalik.`,
    usersConfirmYesRemove: 'Oo, tangtanga',
    usersErrUsernameTaken: 'Gigamit na kana nga username.',
    usersErrLastAdmin: 'Kinahanglan og labing menos usa ka aktibong Admin account.',
    usersErrSelfAction: 'Dili mahimong i-disable o tangtangon ang account nga imong gigamit karon.',
    usersErrEnvLocked: 'Kini nga account gikontrol sa server ADMIN_PASSCODE.',
    logUserAdded: (username, role) => `Nagdugang og ${role} login: @${username}`,
    logUserUpdated: (username) => `Gi-update ang login settings alang kang @${username}`,
    logUserRemoved: (username) => `Gitangtang ang login: @${username}`,

    changePwBtn: 'Usba ang Password',
    changePwTitle: 'Usba ang imong password',
    changePwCurrentLabel: 'Kasamtangang password',
    changePwNewLabel: 'Bag-ong password (min 6 karakter)',
    changePwConfirmLabel: 'Kumpirmaha ang bag-ong password',
    changePwSaveBtn: 'I-update ang password',
    changePwSuccess: 'Na-update na ang imong password.',
    changePwErrWrongCurrent: 'Sayop ang imong kasamtangang password.',

    stepReceived: 'Nadawat',
    stepWashing: 'Gilabhan',
    stepDrying: 'Gipauga',
    stepIroning: 'Giplantsa',
    stepReady: 'Andam na kuhaon',
    stepDelivered: 'Nahatag na',
    processingHeading: 'I-update ang kahimtang sa pagproseso',
    markReceivedBtn: 'Markahi: Nadawat',
    markWashingBtn: 'Markahi: Gilabhan',
    markDryingBtn: 'Markahi: Gipauga',
    markIroningBtn: 'Markahi: Giplantsa',
    markReadyBtn: 'Markahi: Andam na Kuhaon',
    processingUpdatedMsg: (orderNo, stage) => `Gimarkahan ang ${orderNo} nga ${stage}.`,
    logProcessingUpdated: (orderNo, stage) => `Gi-update ang kahimtang sa ${orderNo} ngadto sa ${stage}`,

    addCustomerBtn: '+ Pagdugang og Kustomer',
    addCustomerTitle: 'Pagdugang og bag-ong kustomer',
    customerAddressOptLabel: 'Address (opsyonal)',
    customerNotesOptLabel: 'Mga nota / gusto (opsyonal)',
    customerNotesPlaceholder: 'Paborito nga sabon, pagpilo, timailhan...',
    saveCustomerBtn: 'I-save ang kustomer',
    customerAddedMsg: (name) => `Na-save ang profile ni ${name}.`,
    errCustomerExists: 'Adunay kustomer nga parehas og ngalan ug kontak.',
    viewCustomerBtn: 'Tan-awa',
    customerInfoTitle: 'Impormasyon sa Kustomer',
    customerOrdersHeading: 'Kaagi sa mga Order',
    customerNoOrdersYet: 'Wala pay natala nga order alang niini nga kustomer.',
    customerNewOrderBtn: '+ Bag-ong Order alang sa Kustomer',
    selectSavedCustomerLabel: 'Pilia ang nakatala nga kustomer (opsyonal)',
    selectSavedCustomerPlaceholder: 'Pag-isulod og bag-o o pilia ang kustomer...',
    logCustomerAdded: (name, contact) => `Nagdugang og kustomer: ${name} (${contact})`,

    generateClaimTicketBtn: 'Paghimo og Claim Ticket',
    colPaymentStatus: 'Pagbayad',

    trackHeading: 'Pagsubay sa Order',
    trackSubtitle: 'Pangita gamit ang claim number o bag tag aron masusi ang kahimtang sa labada',
    trackSearchPlaceholder: 'Isulod ang claim number (pananglitan AC-2026-00001 o #1)',
    trackCheckBtn: 'Susiha ang Kahimtang',
    trackScanQrBtn: 'I-scan ang QR Code',
    trackCurrentStatusTitle: 'Kasamtangang Kahimtang sa Order',
    trackStepTimelineTitle: 'Pagsubay sa Pagproseso sa Labada',
    trackRecentTicketsLabel: 'Bag-ong mga claim number',
    trackNoMatch: (query) => `Walay order nga nitakdo sa claim number nga "${query}".`,
    trackEmptyPrompt: 'Isulod ang claim number sa ibabaw o pilia ang ticket aron masusi ang progreso.',
    trackQueuePosLabel: 'Posisyon sa linya',
    trackMachineLabel: 'Gi-assign nga makina',
    trackCreatedLabel: 'Nadawat',
    trackPaidLabel: 'Nabayran niadtong',
    trackDeliveredLabel: 'Nakuha / Nahatag',
    trackNotPaidYet: 'Wala pay bayad',

    notifHeading: 'Mga Pahibalo sa Kustomer',
    notifSubtitle: 'Pagpadala og tinuod nga SMS, pahinumdom sa pagkuha, ug update sa delivery',
    notifTypeReady: 'Andam na Kuhaon',
    notifTypeReminder: 'Pahinumdom sa Pagkuha',
    notifTypeDelivery: 'Update sa Delivery',
    notifSelectOrderLabel: 'Order / Claim Number',
    notifTypeLabel: 'Matang sa pahibalo',
    notifMessageLabel: 'Mensahe sa SMS (mahimong usbon)',
    notifSendBtn: 'Irekord Lang',
    notifCopyBtn: 'Kopyaha',
    notifCopiedMsg: 'Nakopya ang mensahe sa pahibalo.',
    notifSentSuccess: (orderNo, customer) => `Narekord ang pahibalo alang sa ${orderNo} (${customer}).`,
    notifHistoryTitle: 'Talaan sa mga Napadalang SMS ug Pahibalo',
    notifNoHistory: 'Wala pay napadalang SMS o pahibalo.',
    notifColTime: 'Gipadala',
    notifColType: 'Matang',
    notifColMessage: 'Mensahe',
    notifColSentBy: 'Nagpadala',
    notifColDeliveryStatus: 'Kahimtang sa SMS',
    notifyCustomerBtn: 'Pahibalo / SMS',
    sendDeliveryUpdateBtn: 'Update sa Delivery',
    notifTemplateReady: (orderNo, customer, total, paid) =>
      `Maayong adlaw ${customer}, ang imong labada sa AquaCare (${orderNo}) ANDAM NA KUHAON. Total: ${total} (${paid ? 'Bayad na' : 'Bayran inig kuha'}).`,
    notifTemplateReminder: (orderNo, _customer, total, paid) =>
      `Pahinumdom gikan sa AquaCare: Ang imong labada (${orderNo}) andam na ug naghulat nga kuhaon. Total: ${total} (${paid ? 'Bayad na' : 'Bayran inig kuha'}). Palihog kuhaa sa labing dali nga panahon.`,
    notifTemplateDelivery: (orderNo, customer, rider, time, address) =>
      `Maayong adlaw ${customer}, update alang sa order ${orderNo}: Si rider ${rider || 'gi-assign'} gi-iskedyul sa ${time || 'karon'} padulong sa ${address || 'imong address'}.`,
    logNotificationSent: (type, orderNo, customer) => `Nagpadala og pahibalo (${type}) alang sa ${orderNo} (${customer})`,

    smsGatewayStatusLabel: 'SMS Gateway',
    smsGatewayConnected: (provider, sender) => `Konektado (${provider} · ${sender})`,
    smsGatewayNotConfigured: 'Wala pa ma-set sa server',
    smsGatewaySetupHint: 'Ibutang ang SEMAPHORE_API_KEY o TWILIO_ACCOUNT_SID/TWILIO_AUTH_TOKEN/TWILIO_FROM_NUMBER sa Secrets para sa awtomatikong SMS, o gamita ang Ablihi ang Phone SMS sa ubos.',
    smsSendRealBtn: 'Ipadala ang Tinuod nga SMS',
    smsSendingBtn: 'Nagpadala og SMS...',
    smsOpenPhoneBtn: 'Ablihi ang Phone SMS',
    smsRecordOnlyBtn: 'Irekord Lang',
    smsCharCount: (chars, segments) => `${chars} ka letra · ${segments} SMS`,
    smsSentRealSuccess: (phone, provider) => `Napadala ang SMS sa ${phone} gamit ang ${provider}.`,
    smsFailedErr: (reason) => `Napakyas ang pagpadala sa SMS: ${reason}`,
    smsPhoneOpenedMsg: (phone) => `Giablihan ang SMS app sa telepono alang sa ${phone}.`,
    smsInvalidPhoneErr: 'Isulod ang husto nga numero sa telepono (labing menos 7 ka numero).',
    smsAutoOnReadyLabel: 'Auto-SMS kon Andam na',
    smsAutoOnReadyHint: 'Awtomatikong magpadala og SMS kon andam na kuhaon ang order',
    smsAutoReadySuccess: (orderNo, phone) => `Awtomatikong napadala ang SMS alang sa ${orderNo} sa ${phone}.`,
    pickupRemindersTitle: 'Mga Naghulat nga Pahinumdom sa Pagkuha',
    pickupRemindersSubtitle: 'Mga order nga Andam na Kuhaon ug wala pa makuha',
    pickupRemindersEmpty: 'Walay naghulat nga order nga andam na kuhaon karon.',
    pickupRemindersSendBtn: 'Padala og Pahinumdom',
    pickupRemindersSentCount: (count) => `${count} ka pahinumdom napadala`,
    notifStatusSent: (provider) => `Napadala (${provider})`,
    notifStatusFailed: 'Napakyas ang SMS',
    notifStatusPhone: 'Phone SMS App',
    notifStatusLogged: 'Narekord',

    scanVerifyChecklistLabel: (customer, bags) =>
      `Nakumpirmar ang ngalan sa kustomer (${customer}) ug tanan nga ${bags} ka bag tag`,
    scanVerifyErrCheck: 'Palihog tseki una ang kahon sa pagmatuod sa pagkuha sa kustomer.',
    logPickupVerified: (orderNo, customer) => `Nakumpirmar ang pagkuha sa order ${orderNo} (${customer})`,

    addOnsLabel: 'Mga dugang / Add-ons (opsyonal)',
    addOnsHint: 'Pili og mga dugang nga serbisyo alang niining order',
    addOnSoftener: 'Fabric Softener',
    addOnExtraRinse: 'Dugang Banlas',
    addOnStainTreatment: 'Pagtangtang sa Mantsa',
    addOnScentBooster: 'Pahumot sa Sinina',
    baseLaundryLabel: 'Pangunang serbisyo',
    addOnsSubtotalLabel: 'Mga dugang',
    receiptAddOns: 'Mga Dugang',

    dbSectionTitle: 'Database ug XAMPP PHP',
    dbSectionSubtitle: 'Naka-save sa SQLite ang mga rekord dinhi ug mahimong i-export alang sa XAMPP MySQL / MariaDB.',
    dbConnectedLabel: 'Aktibong database',
    dbEngineSqlite: 'SQLite (Local Server)',
    dbEngineMysql: 'MySQL / MariaDB (XAMPP PHP)',
    dbExportSqlBtn: 'I-download ang MySQL (.sql)',
    dbExportingSqlBtn: 'Giandam ang .sql...',
    dbExportSqlSuccess: 'Na-download ang aquacare_mysql.sql para sa phpMyAdmin.',
    dbExportSqlError: 'Napakyas ang pag-export sa MySQL database file.',
    dbXamppStepsTitle: 'Pagpadagan sa XAMPP (Apache + MySQL + PHP)',
    dbXamppStep1: 'Sugdi ang Apache ug MySQL sa XAMPP Control Panel.',
    dbXamppStep2: 'Ablihi ang phpMyAdmin ug i-import ang aquacare_mysql.sql aron mahimo ang aquacare_db.',
    dbXamppStep3: 'I-build ang frontend (npm run build) ug kopyaha ang dist/ + xampp-php/ ngadto sa C:\\xampp\\htdocs\\aquacare\\.',
    dbXamppStep4: 'Ablihi ang http://localhost/aquacare/ sa imong browser.',
    dbExportZipBtn: 'I-download ang XAMPP Bundle (.zip)',
    dbExportingZipBtn: 'Gihimo ang ZIP...',
    dbExportZipSuccess: 'Na-download ang aquacare_xampp_php.zip — i-extract sa C:\\xampp\\htdocs\\.',
    dbExportZipError: 'Napakyas paghimo sa XAMPP PHP bundle.',
    dbBackupsTitle: 'Naka-save nga Data ug Backup',
    dbBackupsSubtitle: 'Naka-save ang mga order, kustomer, ug gasto taliwala sa mga pag-abli ug awtomatikong gi-backup.',
    dbCreateBackupBtn: 'Paghimo og Backup Karon',
    dbCreatingBackupBtn: 'Gihimo ang backup...',
    dbImportBackupBtn: 'I-restore gikan sa File (.json)',
    dbImportingBackupBtn: 'Gi-restore...',
    dbDownloadBackupBtn: 'I-download',
    dbRestoreBackupBtn: 'I-restore',
    dbRestoringBackupBtn: 'Gi-restore...',
    dbBackupCreatedMsg: 'Na-save ang backup snapshot.',
    dbBackupCreateErr: 'Wala makahimo og backup snapshot.',
    dbBackupRestoreSuccess: 'Malampuson nga na-restore ang backup.',
    dbBackupRestoreErr: 'Dili ma-restore ang backup file.',
    dbBackupDownloadErr: 'Dili ma-download ang backup file.',
    dbNoBackupsYet: 'Wala pay backup. Awtomatikong maghimo og backup kon naay ma-save nga order, o pindota ang Paghimo og Backup Karon.',
    dbBackupKindAuto: 'Auto',
    dbBackupKindManual: 'Manwal',
    dbBackupKindSafety: 'Safety',
    dbRecordsSummary: (orders, customers, expenses) =>
      `${orders} order · ${customers} kustomer · ${expenses} gasto`,
    dbRestoreConfirmTitle: 'I-restore ang backup',
    dbRestoreConfirmBody: (when, orders) =>
      `Ilisan ang kasamtangang data gamit ang backup gikan sa ${when} (${orders} ka order)? Mag-save una og safety backup sa kasamtangang data.`,
    dbConfirmRestoreBtn: 'I-restore ang backup',

    priceListHeading: 'Listahan sa Presyo sa Labada',
    priceListSubtitle: 'Usba ang presyo kada kilo sa serbisyo ug bayad sa mga dugang alang sa bag-ong mga order.',
    priceServicesTitle: 'Mga Serbisyo sa Labada (Kada Kilo)',
    priceServicesSubtitle: 'Itakda ang presyo kada kilo sa matag serbisyo. Gibanabana sa 0.3 kg kada piraso kon walay timbang.',
    priceAddOnsTitle: 'Mga Dugang Serbisyo (Matag Order)',
    priceAddOnsSubtitle: 'Gitakdang bayad nga idugang kausa matag order kon pilion.',
    priceColService: 'Serbisyo',
    priceColStages: 'Mga Lakang',
    priceColCurrentRate: 'Aktibong Presyo',
    priceColRatePerKg: 'Presyo (₱ / kg)',
    priceColSampleLoad: 'Ehemplo (5 kg)',
    priceColAddOn: 'Dugang',
    priceColCurrentFee: 'Aktibong Bayad',
    priceColFlatFee: 'Bayad (₱)',
    priceEstimatorTitle: 'Pagsulay sa Presyo sa Order',
    priceEstimatorWeightLabel: 'Timbang alang sa pagsulay (kg)',
    priceEstimatorBase: 'Bayad sa serbisyo',
    priceEstimatorExtras: 'Napili nga dugang',
    priceEstimatorTotal: 'Gibanabanang kinatibuk-an',
    priceSaveBtn: 'I-save ang Presyo',
    priceResetBtn: 'Ibalik sa Default',
    priceSavedMsg: 'Na-save na ang listahan sa presyo ug gigamit na sa bag-ong mga order.',
    priceResetMsg: 'Nabalik sa default ang listahan sa presyo.',
    priceInvalidErr: 'Pagsulod og hustong presyo (₱0 o pataas) alang sa tanang serbisyo ug dugang.',
    priceUnsavedBadge: 'Naay wala pa ma-save nga kausaban',
    priceNoteExistingOrders: 'Magsugod dayon sa bag-ong mga order ang kausaban sa presyo. Magpabilin ang presyo sa nangaging mga order.',
    priceAdminOnlyNote: 'Store Admin ra ang maka-usab sa presyo. Tan-awa lang ang aktibong taripa.',
    logPriceListUpdated: (by) => `Giusab ni ${by} ang listahan sa presyo`,

    repPeriodDay: 'Matag Adlaw',
    repPeriodWeek: 'Matag Semana',
    repPeriodMonth: 'Matag Bulan',
    repPeriodAll: 'Tanan',
    repJumpToday: 'Karon',
    repJumpThisWeek: 'Karong Semana',
    repJumpThisMonth: 'Karong Bulan',
    repPrevPeriod: 'Miaging',
    repNextPeriod: 'Sunod',
    repScopeShowing: (label, orders) => `${label} · ${orders} ka order (Asia/Manila PHT)`,
    repGrossSales: 'Kinatibuk-ang halin',
    repAvgOrder: 'Kasagarang order',
    repTrendTitle: 'Tsart sa Halin ug Gasto',
    repTrendDailyLabel: 'Matag adlaw (14 adlaw)',
    repTrendWeeklyLabel: 'Matag semana (8 semana)',
    repTrendMonthlyLabel: 'Matag bulan (12 bulan)',
    repLegendSales: 'Halin',
    repLegendCollected: 'Nakolekta',
    repLegendExpenses: 'Gasto',
    repNoPeriodOrders: 'Walay natalang order niining panahona.',
    repBusiestHoursTitle: 'Labing Puliki nga mga Oras',
    repBusiestHoursSubtitle: 'Gidaghanon sa order sumala sa oras sa adlaw (Asia/Manila PHT)',
    repPeakHourLabel: 'Pinakapuliki nga oras',
    repPeakDayLabel: 'Pinakapuliki nga adlaw',
    repRushWindowLabel: 'Rush hour',
    repOrdersCountShort: (count) => `${count} order`,
    repServiceMixTitle: 'Bahin sa Matag Serbisyo',
    repExportCsvBtn: 'I-export ang CSV',
    repClickBarHint: 'Pindota ang bar aron tan-awon kana nga panahon',
  },
};
