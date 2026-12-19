export type Role = "customer" | "operator" | "admin";

export type RequestStatus =
  | "REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "SCHEDULED"
  | "COLLECTED"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED";
export type PaymentRecordStatus = "PENDING" | "PAID" | "FAILED" | "CANCELLED";
export type RecyclingStatus = "PENDING" | "PROCESSED";

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface UserLite {
  _id: string;
  name: string;
  email: string;
  phoneNumber?: string;
  image?: string | null;
  role?: Role;
  createdAt?: string;
}

export interface MeProfile {
  id: string;
  name: string;
  email: string;
  role: Role;
  image?: string | null;
  phoneNumber?: string;
  isActive?: boolean;
  createdAt?: string;
}

export interface Category {
  _id: string;
  name: string;
  description: string;
  image: string;
  imagePublicId?: string;
  pricePerKg: number;
  acceptedExamples: string[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryWithUsage extends Category {
  usageCount: number;
}

export interface ServiceArea {
  _id: string;
  name: string;
  city: string;
  description: string;
  isActive: boolean;
  createdAt?: string;
}

export interface AreaWithUsage extends ServiceArea {
  usageCount: number;
}

export interface RecyclingCenter {
  _id: string;
  name: string;
  city: string;
  description: string;
  isActive: boolean;
  createdAt?: string;
}

export interface CenterWithUsage extends RecyclingCenter {
  usageCount: number;
}

export interface Option {
  id: string;
  name: string;
  email?: string;
  phoneNumber?: string;
  city?: string;
  image?: string | null;
  isActive?: boolean;
}

export interface RecyclingInfo {
  recyclableWeight?: number;
  nonRecyclableWeight?: number;
  recyclingCenter?: string | { _id: string; name: string; city?: string };
  recyclingCenterName?: string;
  notes?: string;
  status: RecyclingStatus;
  processedAt?: string;
  processedBy?: string | { _id: string; name?: string; email?: string };
}

export interface RequestItem {
  _id: string;
  category: string;
  categoryName: string;
  image?: string;
  estimatedWeight: number;
  unitPrice: number;
  description?: string;
  wasteImage?: string;
  wasteImagePublicId?: string;
  actualWeight?: number;
  recycling?: RecyclingInfo;
}

export interface PickupInfo {
  address: string;
  area: string | { _id: string; name: string };
  areaName: string;
  city: string;
  preferredDate: string;
  preferredTimeSlot: string;
  instructions?: string;
}

export interface StatusHistoryEntry {
  status: RequestStatus;
  at: string;
  by?: string | { _id: string; name?: string; role?: Role } | null;
  note?: string;
}

export interface PaymentRecord {
  _id: string;
  request: string | { _id: string; requestNumber: string; status?: RequestStatus; paymentStatus?: PaymentStatus; estimatedFee?: number; finalFee?: number };
  requestNumber: string;
  customer?: string | UserLite;
  amount: number;
  currency: string;
  gateway: string;
  transactionId: string;
  gatewayTransactionId?: string;
  gatewayValidationId?: string;
  sessionKey?: string;
  method?: string;
  status: PaymentRecordStatus;
  paidAt?: string;
  failureReason?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CollectionRequest {
  _id: string;
  requestNumber: string;
  customer: string | UserLite;
  items: RequestItem[];
  pickup: PickupInfo;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  estimatedFee: number;
  finalFee?: number;
  assignedOperator?: string | UserLite | null;
  schedule?: { date?: string; timeSlot?: string; confirmedAt?: string } | null;
  rejectionReason?: string;
  cancellation?: { by: "customer" | "admin"; reason?: string; at?: string } | null;
  collection?: { date?: string; notes?: string; proofImage?: string; collectedAt?: string; collectedBy?: string } | null;
  statusHistory?: StatusHistoryEntry[];
  createdAt: string;
  updatedAt?: string;
  payments?: PaymentRecord[];
}

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface PublicStats {
  totalRequests: number;
  totalWasteCollected: number;
  totalRecycled: number;
  activeCategories: number;
  activeAreas: number;
  customers: number;
}

// ── Dashboard payloads ──────────────────────────────────────
export interface CustomerDashboardData {
  cards: {
    totalRequests: number;
    pendingRequests: number;
    scheduledPickups: number;
    completedCollections: number;
    totalWasteCollected: number;
    totalAmountPaid: number;
  };
  statusOverview: { status: RequestStatus; count: number }[];
  recentRequests: CollectionRequest[];
  paymentsCount: number;
}

export interface OperatorDashboardData {
  cards: {
    assignedRequests: number;
    newAssignedRequests: number;
    scheduledPickups: number;
    upcomingPickups: number;
    collectedRequests: number;
    awaitingPayment: number;
    completedRequests: number;
  };
  extra: {
    collectedWeight: number;
    recyclableWeight: number;
    nonRecyclableWeight: number;
    pendingRecycling: number;
  };
  statusDistribution: { status: RequestStatus; count: number }[];
  wasteByCategory: { name: string; actualWeight: number; recyclableWeight: number; nonRecyclableWeight: number }[];
  monthlyCollections: { month: string; key: string; weight: number; requests: number }[];
  upcoming: CollectionRequest[];
  recent: CollectionRequest[];
}

export interface AreaStat {
  areaId: string;
  areaName: string;
  city: string;
  totalRequests: number;
  completed: number;
  inProgress: number;
  cancelled: number;
  totalWaste: number;
  totalEstimatedFee: number;
  totalFinalFee: number;
  revenue: number;
  paidPayments: number;
}

export interface CenterPerformance {
  centerId: string;
  centerName: string;
  city: string;
  isActive: boolean;
  processedItems: number;
  requests: number;
  recyclableWeight: number;
  nonRecyclableWeight: number;
  totalWeight: number;
}

export interface AdminDashboardData {
  cards: {
    totalRequests: number;
    pendingApproval: number;
    activePickups: number;
    scheduledPickups: number;
    awaitingPayment: number;
    completedRequests: number;
    totalCustomers: number;
    totalOperators: number;
    activeOperators: number;
    totalWasteCollected: number;
    totalRecycledWaste: number;
    totalRevenue: number;
  };
  extra: {
    totalOperators: number;
    totalCategories: number;
    activeCategories: number;
    totalAreas: number;
    activeAreas: number;
    totalCenters: number;
    activeCenters: number;
    recyclableWeight: number;
    nonRecyclableWeight: number;
    unprocessedWeight: number;
    paidRequests: number;
    cancelledOrRejected: number;
    totalEstimatedWeight: number;
    totalPayments: number;
  };
  charts: {
    wasteByCategory: { name: string; unitPrice: number; estimatedWeight: number; actualWeight: number; itemsCount: number; requests: number }[];
    recyclableVsNonRecyclable: { name: string; value: number }[];
    monthlyWaste: { month: string; key: string; weight: number; requests: number }[];
    monthlyRevenue: { month: string; key: string; revenue: number; payments: number }[];
    areaWise: AreaStat[];
    recyclingCenterPerformance: CenterPerformance[];
    statusDistribution: { status: RequestStatus; count: number }[];
    paymentDistribution: { status: PaymentStatus; count: number }[];
  };
  areaWise: AreaStat[];
  recyclingCenterPerformance: CenterPerformance[];
  statusDistribution: { status: RequestStatus; count: number }[];
  paymentDistribution: { status: PaymentStatus; count: number }[];
  recentRequests: CollectionRequest[];
}

export interface OperatorRow {
  id: string;
  name: string;
  email: string;
  phoneNumber: string;
  image?: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  totalAssigned: number;
  activeAssigned: number;
  completedAssigned: number;
}

export interface OperatorDetailData {
  operator: Omit<OperatorRow, "totalAssigned" | "activeAssigned" | "completedAssigned">;
  stats: {
    totalAssigned: number;
    activeAssigned: number;
    completed: number;
    totalCollectedWeight: number;
    statusCounts: Record<string, number>;
  };
  requests: CollectionRequest[];
}

export interface AdminRequestDetailData {
  request: CollectionRequest;
  payments: PaymentRecord[];
}

export interface OperatorRecyclingRequest extends CollectionRequest {
  progress: { processed: number; total: number };
}

export interface OperatorProfileData {
  user: MeProfile;
  stats: {
    assignedRequests: number;
    completedRequests: number;
    upcomingPickups: number;
    totalCollectedWeight: number;
    statusCounts: Record<string, number>;
  };
}

export interface PaymentResultData extends PaymentRecord {
  request: { _id: string; requestNumber: string; status?: RequestStatus; paymentStatus?: PaymentStatus; estimatedFee?: number; finalFee?: number };
}
