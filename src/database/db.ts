import Dexie, { type Table } from 'dexie';
import type {
  AppSettings,
  Branch,
  ServiceZone,
  StaffMember,
  EquipmentBrand,
  EquipmentModel,
  ServiceCategory,
  Customer,
  CustomerLocation,
  CustomerEnquiry,
  EquipmentAsset,
  ServiceTicket,
  ServiceAppointment,
  ServiceJobCard,
  InspectionRecord,
  SafetyEscalation,
  RepairEstimate,
  InstallationRequest,
  AMCPlan,
  AMCQuotation,
  AMCContract,
  AMCMaintenanceObligation,
  AMCRenewal,
  Technician,
  AvailabilityException,
  TechnicianExpense,
  SparePart,
  StockLocation,
  StockBalance,
  StockMovement,
  Supplier,
  PurchaseOrder,
  WarrantyRecord,
  WarrantyClaim,
  CustomerComplaint,
  CustomerFeedback,
  ServiceInvoice,
  PaymentRecord,
  OperatingExpense,
  NotificationItem,
  ActivityLog,
  AppMetadata,
} from '@/types/models';

export class LeoClimateCareDB extends Dexie {
  settings!: Table<AppSettings, string>;
  branches!: Table<Branch, string>;
  serviceZones!: Table<ServiceZone, string>;
  staff!: Table<StaffMember, string>;
  equipmentBrands!: Table<EquipmentBrand, string>;
  equipmentModels!: Table<EquipmentModel, string>;
  serviceCategories!: Table<ServiceCategory, string>;
  customers!: Table<Customer, string>;
  customerLocations!: Table<CustomerLocation, string>;
  enquiries!: Table<CustomerEnquiry, string>;
  equipment!: Table<EquipmentAsset, string>;
  serviceTickets!: Table<ServiceTicket, string>;
  appointments!: Table<ServiceAppointment, string>;
  jobCards!: Table<ServiceJobCard, string>;
  inspections!: Table<InspectionRecord, string>;
  safetyEscalations!: Table<SafetyEscalation, string>;
  repairEstimates!: Table<RepairEstimate, string>;
  installations!: Table<InstallationRequest, string>;
  amcPlans!: Table<AMCPlan, string>;
  amcQuotations!: Table<AMCQuotation, string>;
  amcContracts!: Table<AMCContract, string>;
  amcObligations!: Table<AMCMaintenanceObligation, string>;
  amcRenewals!: Table<AMCRenewal, string>;
  technicians!: Table<Technician, string>;
  availabilityExceptions!: Table<AvailabilityException, string>;
  technicianExpenses!: Table<TechnicianExpense, string>;
  spareParts!: Table<SparePart, string>;
  stockLocations!: Table<StockLocation, string>;
  stockBalances!: Table<StockBalance, string>;
  stockMovements!: Table<StockMovement, string>;
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  warranties!: Table<WarrantyRecord, string>;
  warrantyClaims!: Table<WarrantyClaim, string>;
  complaints!: Table<CustomerComplaint, string>;
  feedbacks!: Table<CustomerFeedback, string>;
  invoices!: Table<ServiceInvoice, string>;
  payments!: Table<PaymentRecord, string>;
  operatingExpenses!: Table<OperatingExpense, string>;
  notifications!: Table<NotificationItem, string>;
  activityLogs!: Table<ActivityLog, string>;
  metadata!: Table<AppMetadata, string>;

  constructor() {
    super('leo-climatecare-db');
    this.version(1).stores({
      settings: 'id',
      branches: 'id, code, city, active',
      serviceZones: 'id, code, branchId, city',
      staff: 'id, employeeCode, roleId, branchId',
      equipmentBrands: 'id, name',
      equipmentModels: 'id, brandId, category',
      serviceCategories: 'id, code, group, amcEligible',
      customers: 'id, code, branchId, category, name',
      customerLocations: 'id, code, customerId, branchId, zoneId',
      enquiries: 'id, enquiryNo, branchId, status, enquiryDate',
      equipment: 'id, equipmentId, customerId, locationId, branchId, brandId, serialRef, amcStatus',
      serviceTickets: 'id, ticketNo, customerId, locationId, equipmentId, branchId, status, priority, assignedTechnicianId, scheduledDate',
      appointments: 'id, appointmentNo, ticketId, technicianId, branchId, date, status',
      jobCards: 'id, jobCardNo, ticketId, technicianId, equipmentId, branchId, status',
      inspections: 'id, inspectionNo, ticketId, equipmentId, technicianId',
      safetyEscalations: 'id, escalationNo, ticketId, branchId, status',
      repairEstimates: 'id, estimateNo, ticketId, customerId, branchId, status',
      installations: 'id, requestNo, customerId, branchId, status',
      amcPlans: 'id, code, planType, active',
      amcQuotations: 'id, quotationNo, customerId, branchId, status',
      amcContracts: 'id, contractNo, customerId, branchId, status, endDate',
      amcObligations: 'id, visitRef, contractId, customerId, equipmentId, branchId, status, plannedDate',
      amcRenewals: 'id, contractId, customerId, branchId, status, expiryDate',
      technicians: 'id, techCode, branchId, availabilityStatus, active',
      availabilityExceptions: 'id, technicianId, date, type',
      technicianExpenses: 'id, expenseNo, technicianId, branchId, date, status',
      spareParts: 'id, partCode, category, supplierId, active',
      stockLocations: 'id, code, type, branchId, technicianId',
      stockBalances: 'id, locationId, partId',
      stockMovements: 'id, refNo, partId, movementType, date, ticketId',
      suppliers: 'id, code, city, active',
      purchaseOrders: 'id, poNo, supplierId, branchId, status',
      warranties: 'id, warrantyNo, customerId, equipmentId, branchId, status',
      warrantyClaims: 'id, claimNo, warrantyId, customerId, branchId, status',
      complaints: 'id, complaintNo, customerId, branchId, status',
      feedbacks: 'id, ticketId, customerId, branchId, technicianId',
      invoices: 'id, invoiceNo, invoiceKind, customerId, branchId, ticketId, amcContractId, status, issueDate',
      payments: 'id, receiptNo, invoiceId, customerId, branchId, paymentDate, method',
      operatingExpenses: 'id, expenseNo, branchId, date, category',
      notifications: 'id, dedupKey, category, priority, read, branchId',
      activityLogs: 'id, timestamp, module, branchId, recordRef',
      metadata: 'key',
    });
  }
}

export const db = new LeoClimateCareDB();

export const DB_SCHEMA_VERSION = 1;
