// ============================================================================
// Core Types for Property Management Platform
// ============================================================================

export type UserRole = 'admin' | 'property_manager' | 'tenant' | 'owner';
export type PropertyType = 'residential_multi_family' | 'commercial' | 'mixed_use';
export type UnitStatus = 'vacant' | 'occupied' | 'maintenance' | 'offline';
export type LeaseStatus = 'draft' | 'active' | 'expired' | 'terminated' | 'renewed';
export type WorkOrderStatus = 'open' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
export type WorkOrderPriority = 'emergency' | 'high' | 'medium' | 'low';
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded' | 'nsf';
export type TenantStatus = 'prospect' | 'applicant' | 'approved' | 'active' | 'notice_given' | 'moved_out' | 'evicted';

export interface DashboardOverview {
  occupancy: {
    total_units: number;
    occupied: number;
    vacant: number;
    in_maintenance: number;
    occupancy_rate: number;
  };
  delinquency: {
    delinquent_tenants: number;
    total_outstanding: string;
  };
  maintenance: {
    total_open: number;
    emergency: number;
    high_priority: number;
    in_progress: number;
  };
  revenue: {
    current_month: string;
  };
  leases: {
    expiring_within_60_days: number;
  };
}

export interface Property {
  id: string;
  name: string;
  property_type: PropertyType;
  address_street: string;
  address_city: string;
  address_province: string;
  address_postal_code: string;
  total_units: number;
  occupied_units: number;
  vacant_units: number;
}

export interface Tenant {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  status: TenantStatus;
  unit_number?: string;
  property_name?: string;
  monthly_rent?: number;
}

export interface WorkOrder {
  id: string;
  title: string;
  status: WorkOrderStatus;
  priority: WorkOrderPriority;
  property_name: string;
  unit_number?: string;
  tenant_name?: string;
  vendor_name?: string;
  requested_date: string;
}

export interface RevenueDataPoint {
  month: string;
  total_collected: number;
  payment_count: number;
}
