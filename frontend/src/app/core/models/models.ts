export type UserRole = 'ADMIN' | 'FINANCE_OFFICER' | 'DEPARTMENT_HEAD';

export interface User {
  id: string;
  _id?: string;
  fullName: string;
  email: string;
  role: UserRole;
  departmentId?: { _id: string; name: string; code: string } | string | null;
  designation?: string;
  phone?: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt?: string;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  refreshToken: string;
  user: User;
}

export interface Department {
  _id: string;
  name: string;
  code: string;
  description?: string;
  headOfficerName?: string;
  headOfficerId?: string;
  annualAllocation: number;
  isActive: boolean;
  contactEmail?: string;
  address?: string;
  createdAt?: string;
  summary?: {
    financialYear: string;
    totalAllocated: number;
    totalUtilized: number;
    totalRemaining: number;
    utilizationPct: number;
    activeBudgets: number;
    activeAlerts: number;
  };
}

export interface Project {
  _id: string;
  name: string;
  code: string;
  departmentId: { _id: string; name: string; code: string } | string;
  description?: string;
  totalBudget: number;
  utilizedAmount: number;
  remainingBudget?: number;
  utilizationPct?: number;
  startDate?: string;
  endDate?: string;
  financialYear: string;
  status: 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'CANCELLED';
  progressPct: number;
  createdAt?: string;
}

export type BudgetCategory =
  | 'INFRASTRUCTURE'
  | 'EDUCATION'
  | 'HEALTHCARE'
  | 'SALARIES'
  | 'EQUIPMENT'
  | 'MAINTENANCE'
  | 'OPERATIONS'
  | 'TRAINING'
  | 'PUBLIC_SERVICES'
  | 'EMERGENCY_FUNDS'
  | 'TRANSPORT'
  | 'RURAL_DEVELOPMENT';

export type BudgetStatus = 'DRAFT' | 'ACTIVE' | 'CLOSED' | 'SUSPENDED';

export interface Budget {
  _id: string;
  title: string;
  financialYear: string;
  departmentId: { _id: string; name: string; code: string; headOfficerName?: string } | string;
  projectId?: { _id: string; name: string; code: string } | string | null;
  allocatedAmount: number;
  utilizedAmount: number;
  remainingAmount?: number;
  utilizationPct?: number;
  category: BudgetCategory;
  allocationDate: string;
  startDate?: string;
  endDate?: string;
  status: BudgetStatus;
  description?: string;
  notes?: string;
  warningThreshold: number;
  criticalThreshold: number;
  createdBy?: { _id: string; fullName: string; email: string };
  createdAt?: string;
  recentExpenditures?: Expenditure[];
}

export type ExpenditureCategory =
  | 'CIVIL_WORKS'
  | 'MEDICAL_EQUIPMENT'
  | 'IT_INFRASTRUCTURE'
  | 'SALARIES'
  | 'VEHICLE_TRANSPORT'
  | 'OPERATIONS'
  | 'TRAINING'
  | 'PUBLIC_HEALTH'
  | 'EDUCATION_MATERIALS'
  | 'WATER_SANITATION'
  | 'EMERGENCY'
  | 'OTHER';

export type TransactionStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAID';
export type PaymentMethod = 'BANK_TRANSFER' | 'CHEQUE' | 'ONLINE' | 'DD' | 'CASH';

export interface Expenditure {
  _id: string;
  transactionId: string;
  budgetId: { _id: string; title: string; category?: string; allocatedAmount?: number; utilizedAmount?: number } | string;
  departmentId: { _id: string; name: string; code: string } | string;
  projectId?: { _id: string; name: string; code: string } | string | null;
  amount: number;
  category: ExpenditureCategory;
  date: string;
  description: string;
  vendorName?: string;
  paymentMethod: PaymentMethod;
  documentReference?: string;
  documentPath?: string;
  status: TransactionStatus;
  rejectionReason?: string;
  createdBy: { _id: string; fullName: string; email?: string } | string;
  approvedBy?: { _id: string; fullName: string; email?: string } | string | null;
  approvedAt?: string;
  isFlagged: boolean;
  flagReason?: string;
  financialYear: string;
  createdAt?: string;
}

export type AlertType =
  | 'UNDER_UTILIZATION'
  | 'OVERSPENDING'
  | 'SPENDING_SPIKE'
  | 'BUDGET_DEVIATION'
  | 'THRESHOLD_WARNING'
  | 'THRESHOLD_HIGH'
  | 'THRESHOLD_CRITICAL'
  | 'BUDGET_EXCEEDED';

export type AlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type AlertStatus = 'ACTIVE' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED';

export interface Alert {
  _id: string;
  departmentId: { _id: string; name: string; code: string };
  budgetId?: { _id: string; title: string; allocatedAmount?: number; utilizedAmount?: number; financialYear?: string };
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  triggerValue?: number;
  thresholdValue?: number;
  financialYear: string;
  status: AlertStatus;
  resolvedBy?: { _id: string; fullName: string; email?: string };
  resolvedAt?: string;
  resolutionNote?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface AuditLog {
  _id: string;
  userId?: { _id: string; fullName: string; email: string };
  userEmail?: string;
  userRole?: string;
  action: string;
  entityType: string;
  entityId?: string;
  previousValue?: any;
  newValue?: any;
  ipAddress?: string;
  userAgent?: string;
  description?: string;
  createdAt: string;
}

export interface ThresholdSettings {
  _id?: string;
  key: string;
  warningThreshold: number;
  highThreshold: number;
  criticalThreshold: number;
  overBudgetThreshold: number;
  underUtilThreshold: number;
  underUtilTimeThreshold: number;
  spendingSpikeMultiplier: number;
}

export interface DashboardSummary {
  financialYear: string;
  fyProgress: number;
  totalAllocated: number;
  totalUtilized: number;
  totalRemaining: number;
  utilizationPct: number;
  activeBudgets: number;
  totalDepartments: number;
  activeAlerts: number;
  criticalAlerts: number;
  underUtilizedBudgets: number;
}

export interface DepartmentUtilization {
  departmentId: string;
  departmentName: string;
  departmentCode: string;
  totalAllocated: number;
  totalUtilized: number;
  budgetCount: number;
  utilizationPct: number;
  remainingAmount: number;
}

export interface MonthlyExpenditure {
  year: number;
  month: number;
  amount: number;
  count: number;
}

export interface CategoryDistribution {
  _id: string;
  totalAllocated: number;
  totalUtilized: number;
  count: number;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}
