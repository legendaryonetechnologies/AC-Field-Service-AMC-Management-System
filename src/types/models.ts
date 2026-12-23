import type { RoleId } from '@/config/roles';

export interface AppSettings {
  id: string;
  businessName: string;
  shortName: string;
  tagline: string;
  supportPhone: string;
  supportEmail: string;
  taxRatePercent: number;
  currencySymbol: string;
  defaultSlaResponseHours: number;
  defaultSlaCompletionHours: number;
  renewalReminderDays: number;
  amcSecondaryReminderDays: number;
  travelBufferMinutes: number;
  defaultMaxDailyHours: number;
  invoicePrefix: string;
  ticketPrefix: string;
  amcPrefix: string;
  equipmentPrefix: string;
  jobCardPrefix: string;
  updatedAt: string;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  address: string;
  managerName: string;
  phone: string;
  businessHours: string;
  invoicePrefix: string;
  active: boolean;
}

export interface ServiceZone {
  id: string;
  code: string;
  name: string;
  city: string;
  branchId: string;
  coveredLocalities: string;
  travelBufferMinutes: number;
  active: boolean;
}

export interface StaffMember {
  id: string;
  employeeCode: string;
  name: string;
  roleId: RoleId;
  department: string;
  branchId: string;
  phone: string;
  email: string;
  specialisation?: string;
  active: boolean;
}

export interface EquipmentBrand {
  id: string;
  name: string;
  originNote: string;
  active: boolean;
}

export interface EquipmentModel {
  id: string;
  brandId: string;
  modelRef: string;
  category: EquipmentCategory;
  coolingCapacity: string;
  inverterType: 'Inverter' | 'Non-Inverter';
  refrigerantDescriptor: string;
  defaultWarrantyMonths: number;
  active: boolean;
}

export type EquipmentCategory =
  | 'Split AC'
  | 'Window AC'
  | 'Inverter Split AC'
  | 'Cassette AC'
  | 'Floor-Standing AC'
  | 'Ducted AC'
  | 'Multi-Split System'
  | 'Commercial HVAC Unit'
  | 'VRF / VRV System (Demo)';

export interface ServiceCategory {
  id: string;
  code: string;
  name: string;
  group: 'Maintenance' | 'Repair' | 'Installation' | 'AMC' | 'Inspection';
  standardDurationMinutes: number;
  defaultCharge: number;
  requiredSkill: string;
  amcEligible: boolean;
  active: boolean;
}

export type CustomerCategory =
  | 'Residential Customer'
  | 'Apartment Customer'
  | 'Office Customer'
  | 'Retail Showroom'
  | 'Hotel'
  | 'Hospital Facility'
  | 'Educational Institution'
  | 'Industrial Facility'
  | 'Corporate AMC Customer';

export interface Customer {
  id: string;
  code: string;
  name: string;
  companyName?: string;
  category: CustomerCategory;
  phone: string;
  email: string;
  billingAddress: string;
  city: string;
  branchId: string;
  preferredContact: 'Phone' | 'Email' | 'In-Person';
  creditTermsDays: number;
  notes?: string;
  active: boolean;
  createdAt: string;
}

export interface CustomerLocation {
  id: string;
  code: string;
  customerId: string;
  siteName: string;
  address: string;
  city: string;
  zoneId: string;
  branchId: string;
  contactPerson: string;
  contactPhone: string;
  propertyCategory: string;
  preferredHours: string;
  accessNotes?: string;
  active: boolean;
}

export type EnquiryStatus =
  | 'New'
  | 'Contacted'
  | 'Service Details Collected'
  | 'Appointment Pending'
  | 'Quotation Required'
  | 'Converted'
  | 'Not Proceeding'
  | 'Closed';

export interface CustomerEnquiry {
  id: string;
  enquiryNo: string;
  customerName: string;
  phone: string;
  email: string;
  city: string;
  branchId: string;
  customerType: CustomerCategory;
  enquiryDate: string;
  interestedService: string;
  equipmentCategory: EquipmentCategory;
  brandName: string;
  unitCount: number;
  reportedIssue: string;
  preferredDate: string;
  preferredWindow: string;
  source:
    | 'Telephone Enquiry'
    | 'Website Enquiry'
    | 'Walk-in'
    | 'Customer Referral'
    | 'Existing AMC Customer'
    | 'Corporate Enquiry'
    | 'Social Media Campaign';
  assignedToName: string;
  followUpDate: string;
  status: EnquiryStatus;
  notes?: string;
  convertedTicketId?: string;
}

export interface EquipmentAsset {
  id: string;
  equipmentId: string;
  customerId: string;
  locationId: string;
  branchId: string;
  category: EquipmentCategory;
  brandId: string;
  modelId: string;
  brandName: string;
  modelRef: string;
  serialRef: string;
  indoorUnitRef?: string;
  outdoorUnitRef?: string;
  coolingCapacity: string;
  installationDate: string;
  roomArea: string;
  warrantyStatus: 'Active' | 'Expiring Soon' | 'Expired' | 'None';
  amcStatus: 'Active' | 'Expiring Soon' | 'Expired' | 'Not Covered';
  activeAmcContractId?: string;
  lastServiceDate?: string;
  nextPlannedService?: string;
  status: 'Active' | 'Under Service' | 'Retired' | 'Replaced';
  notes?: string;
}

export type ComplaintCategory =
  | 'Cooling Concern'
  | 'AC Not Starting'
  | 'Water Leakage'
  | 'Unusual Noise'
  | 'Unusual Odour'
  | 'Airflow Concern'
  | 'Remote Control Concern'
  | 'Installation Request'
  | 'Scheduled Maintenance'
  | 'Electrical Concern'
  | 'Other Reported Issue';

export type TicketPriority = 'Standard' | 'Priority' | 'Urgent Review';

export type TicketStatus =
  | 'New'
  | 'Awaiting Scheduling'
  | 'Scheduled'
  | 'Technician Assigned'
  | 'En Route — Demo'
  | 'Arrived — Demo'
  | 'Inspection In Progress'
  | 'Estimate Pending'
  | 'Awaiting Approval'
  | 'Awaiting Parts'
  | 'Service In Progress'
  | 'Safety Review Required'
  | 'Quality Review'
  | 'Completed'
  | 'Cancelled'
  | 'Reopened';

export interface ServiceTicket {
  id: string;
  ticketNo: string;
  customerId: string;
  locationId: string;
  equipmentId: string;
  branchId: string;
  zoneId: string;
  serviceCategoryId: string;
  serviceCategoryName: string;
  complaintCategory: ComplaintCategory;
  complaintDetails: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignedTechnicianId?: string;
  scheduledDate?: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  amcCoverageStatus: 'Fully Covered' | 'Partially Covered' | 'Not Covered' | 'Coverage Review Required';
  amcContractId?: string;
  warrantyEligible: boolean;
  approvedLabourCharge: number;
  approvedPartsCharge: number;
  amcLabourAdjustment: number;
  estimatedTotal: number;
  linkedOriginalTicketId?: string;
  safetyEscalationActive?: boolean;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  slaTargetHours: number;
  notes?: string;
}

export interface ServiceAppointment {
  id: string;
  appointmentNo: string;
  ticketId: string;
  customerId: string;
  locationId: string;
  equipmentId: string;
  branchId: string;
  zoneId: string;
  technicianId: string;
  serviceCategoryName: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  travelBufferMinutes: number;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Rescheduled' | 'Cancelled';
  amcObligationId?: string;
  notes?: string;
}

export interface ServiceJobCard {
  id: string;
  jobCardNo: string;
  ticketId: string;
  customerId: string;
  locationId: string;
  equipmentId: string;
  branchId: string;
  technicianId: string;
  serviceCategoryName: string;
  status:
    | 'Draft'
    | 'Assigned'
    | 'Inspection In Progress'
    | 'Awaiting Estimate'
    | 'Awaiting Approval'
    | 'Awaiting Parts'
    | 'Work In Progress'
    | 'Safety Review Required'
    | 'Quality Review'
    | 'Completed'
    | 'Closed';
  reportedProblem: string;
  recordedObservations: string;
  approvedScope: string;
  actualLabourHours: number;
  scheduledStart?: string;
  recordedArrival?: string;
  workStart?: string;
  workCompletion?: string;
  checklistCompleted: boolean;
  checklistItems?: { label: string; checked: boolean; note?: string }[];
  notes?: string;
  createdAt: string;
}

export interface InspectionRecord {
  id: string;
  inspectionNo: string;
  ticketId: string;
  equipmentId: string;
  technicianId: string;
  inspectionDate: string;
  reportedComplaint: string;
  conditionObservation: string;
  airflowObservation: string;
  coolingObservation: string;
  noiseObservation: string;
  leakageObservation: string;
  filterObservation: string;
  electricalConcernFlag: boolean;
  refrigerantConcernFlag: boolean;
  outcomeCategory:
    | 'Routine Maintenance Required'
    | 'Further Inspection Required'
    | 'Replacement Part Recommended'
    | 'Specialist Review Required'
    | 'Safety Review Required'
    | 'No Additional Issue Recorded';
  proposedScope: string;
  notes?: string;
}

export interface SafetyEscalation {
  id: string;
  escalationNo: string;
  ticketId: string;
  equipmentId: string;
  branchId: string;
  technicianId: string;
  escalationDate: string;
  category:
    | 'Reported Electrical Hazard'
    | 'Burning Odour Complaint'
    | 'Equipment Accessibility Concern'
    | 'Unverified Refrigerant Concern'
    | 'Unsafe Working Condition'
    | 'Specialist Assistance Required';
  reason: string;
  assignedManager: string;
  resolutionNotes?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  status: 'Open — Stop Work' | 'Under Specialist Review' | 'Reviewed — Workflow Released' | 'Closed';
}

export interface EstimateLineItem {
  id: string;
  type: 'Labour' | 'Spare Part' | 'Inspection' | 'Additional';
  partId?: string;
  description: string;
  qty: number;
  unitPrice: number;
  amcCovered: boolean;
  total: number;
}

export interface RepairEstimate {
  id: string;
  estimateNo: string;
  ticketId: string;
  customerId: string;
  equipmentId: string;
  branchId: string;
  revision: number;
  lineItems: EstimateLineItem[];
  subtotal: number;
  discount: number;
  amcAdjustment: number;
  warrantyAdjustment: number;
  taxRate: number;
  taxAmount: number;
  estimatedTotal: number;
  validityDate: string;
  status:
    | 'Draft'
    | 'Issued'
    | 'Awaiting Approval'
    | 'Approved'
    | 'Rejected'
    | 'Revised'
    | 'Expired'
    | 'Converted to Job'
    | 'Cancelled';
  approvedAt?: string;
  approvedBy?: string;
  notes?: string;
  createdAt: string;
}

export interface InstallationRequest {
  id: string;
  requestNo: string;
  customerId: string;
  locationId: string;
  branchId: string;
  category: EquipmentCategory;
  brandName: string;
  modelRef: string;
  unitCount: number;
  requestedDate: string;
  surveyRequired: boolean;
  assignedCoordinator: string;
  quotedAmount: number;
  status:
    | 'New Request'
    | 'Survey Scheduled'
    | 'Survey Completed'
    | 'Quotation Prepared'
    | 'Approved'
    | 'Installation Scheduled'
    | 'Installation In Progress'
    | 'Review Pending'
    | 'Completed'
    | 'Cancelled';
  surveyNotes?: string;
  indoorLocationNote?: string;
  outdoorLocationNote?: string;
  notes?: string;
  createdAt: string;
}

export interface AMCPlan {
  id: string;
  code: string;
  name: string;
  planType:
    | 'Preventive Maintenance Plan'
    | 'Basic Labour Coverage Plan'
    | 'Comprehensive Maintenance Demonstration Plan'
    | 'Commercial Multi-Unit Plan'
    | 'Custom Corporate Maintenance Plan';
  durationMonths: number;
  preventiveVisitsPerUnit: number;
  breakdownVisitsIncluded: number;
  labourCovered: boolean;
  partsCovered: boolean;
  frequency: 'Monthly' | 'Every Two Months' | 'Quarterly' | 'Half-Yearly' | 'Annual';
  annualFeePerUnit: number;
  exclusions: string;
  eligibleCategories: EquipmentCategory[];
  active: boolean;
}

export interface AMCQuotation {
  id: string;
  quotationNo: string;
  customerId: string;
  branchId: string;
  planId: string;
  equipmentIds: string[];
  unitCount: number;
  durationMonths: number;
  subtotal: number;
  discount: number;
  taxAmount: number;
  totalValue: number;
  validityDate: string;
  status: 'Draft' | 'Issued' | 'Negotiation' | 'Accepted' | 'Rejected' | 'Expired' | 'Converted to Contract';
  notes?: string;
  createdAt: string;
}

export interface AMCContract {
  id: string;
  contractNo: string;
  customerId: string;
  branchId: string;
  planId: string;
  planNameSnapshot: string;
  quotationId?: string;
  startDate: string;
  endDate: string;
  frequency: 'Monthly' | 'Every Two Months' | 'Quarterly' | 'Half-Yearly' | 'Annual';
  preventiveVisitsPerUnit: number;
  labourCovered: boolean;
  partsCovered: boolean;
  exclusionsSnapshot: string;
  contractValue: number;
  invoicedAmount: number;
  collectedAmount: number;
  billingSchedule: 'Full Contract' | 'Quarterly' | 'Half-Yearly';
  accountManager: string;
  status: 'Draft' | 'Awaiting Approval' | 'Active' | 'Temporarily Suspended' | 'Expiring Soon' | 'Expired' | 'Renewed' | 'Cancelled';
  previousContractId?: string;
  coveredEquipmentIds: string[];
  notes?: string;
  createdAt: string;
}

export interface AMCMaintenanceObligation {
  id: string;
  visitRef: string;
  contractId: string;
  customerId: string;
  locationId: string;
  equipmentId: string;
  branchId: string;
  periodLabel: string;
  plannedDate: string;
  scheduledDate?: string;
  technicianId?: string;
  appointmentId?: string;
  ticketId?: string;
  completedDate?: string;
  entitlementConsumed: boolean;
  status: 'Upcoming' | 'Scheduling Pending' | 'Scheduled' | 'In Progress' | 'Completed' | 'Rescheduled' | 'Missed' | 'Cancelled' | 'Expired';
  notes?: string;
}

export interface AMCRenewal {
  id: string;
  contractId: string;
  customerId: string;
  branchId: string;
  currentPlanName: string;
  proposedPlanId: string;
  proposedPrice: number;
  expiryDate: string;
  followUpDate: string;
  assignedExecutive: string;
  status: 'Upcoming' | 'Contact Required' | 'Quotation Prepared' | 'Negotiation' | 'Accepted' | 'Renewed' | 'Declined' | 'Closed';
  renewedContractId?: string;
  notes?: string;
}

export interface Technician {
  id: string;
  techCode: string;
  name: string;
  phone: string;
  branchId: string;
  zoneIds: string[];
  skills: string[];
  qualificationNote: string;
  experienceYears: number;
  workingStart: string;
  workingEnd: string;
  maxDailyHours: number;
  vanStockLocationId: string;
  compensationType: 'Fixed Monthly' | 'Per Completed Job' | 'Per Recorded Hour';
  compensationRate: number;
  availabilityStatus: 'Available' | 'On Leave' | 'Training' | 'Busy';
  active: boolean;
}

export interface AvailabilityException {
  id: string;
  technicianId: string;
  date: string;
  type: 'Leave' | 'Holiday' | 'Training' | 'Administrative Work' | 'Temporary Unavailability';
  notes?: string;
}

export interface TechnicianExpense {
  id: string;
  expenseNo: string;
  technicianId: string;
  branchId: string;
  ticketId?: string;
  date: string;
  category:
    | 'Local Transportation'
    | 'Vehicle Fuel'
    | 'Parking'
    | 'Authorised Job Materials'
    | 'Approved Service Expense'
    | 'Other Job-Related Expense';
  amount: number;
  paymentMethod: 'Cash' | 'UPI' | 'Bank Transfer';
  status: 'Pending' | 'Approved' | 'Reimbursed' | 'Rejected';
  notes?: string;
}

export interface SparePart {
  id: string;
  partCode: string;
  name: string;
  category:
    | 'Filters'
    | 'Remote Controls'
    | 'Fan Motors'
    | 'Capacitors'
    | 'Control Boards'
    | 'Sensors'
    | 'Drain Accessories'
    | 'Fan Blades'
    | 'Mounting Accessories'
    | 'Insulation Materials'
    | 'Connectors'
    | 'Specialised Materials (Admin)';
  manufacturerRef: string;
  compatibleCategories: EquipmentCategory[];
  unit: string;
  acquisitionCost: number;
  sellingPrice: number;
  reorderLevel: number;
  supplierId: string;
  warrantyMonths: number;
  active: boolean;
}

export interface StockLocation {
  id: string;
  code: string;
  name: string;
  type: 'Central Warehouse' | 'Branch Warehouse' | 'Technician Van';
  branchId: string;
  technicianId?: string;
}

export interface StockBalance {
  id: string; // `${locationId}:${partId}`
  locationId: string;
  partId: string;
  physicalQty: number;
  allocatedQty: number;
  damagedQty: number;
}

export interface StockMovement {
  id: string;
  refNo: string;
  partId: string;
  movementType: 'Receipt' | 'Issue' | 'Consumption' | 'Return' | 'Transfer Out' | 'Transfer In' | 'Audit Adjustment' | 'Damage';
  fromLocationId?: string;
  toLocationId?: string;
  qty: number;
  unitCost: number;
  ticketId?: string;
  technicianId?: string;
  date: string;
  notes?: string;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  city: string;
  contactName: string;
  phone: string;
  email: string;
  partCategories: string;
  paymentTermsDays: number;
  leadTimeDays: number;
  outstandingBalance: number;
  active: boolean;
}

export interface PurchaseOrder {
  id: string;
  poNo: string;
  supplierId: string;
  branchId: string;
  receivingLocationId: string;
  orderDate: string;
  expectedDate: string;
  items: { partId: string; partName: string; qty: number; receivedQty: number; unitCost: number; total: number }[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: 'Draft' | 'Approved' | 'Issued Locally' | 'Partially Received' | 'Fully Received' | 'Closed' | 'Cancelled';
  notes?: string;
}

export interface WarrantyRecord {
  id: string;
  warrantyNo: string;
  customerId: string;
  equipmentId: string;
  branchId: string;
  type: 'Manufacturer Warranty Record' | 'Installation Service Warranty' | 'Replacement Part Warranty' | 'Demonstration Repair Service Warranty';
  provider: string;
  startDate: string;
  expiryDate: string;
  coverageDescription: string;
  status: 'Active' | 'Expiring Soon' | 'Expired';
}

export interface WarrantyClaim {
  id: string;
  claimNo: string;
  warrantyId: string;
  customerId: string;
  equipmentId: string;
  branchId: string;
  issueSummary: string;
  claimDate: string;
  status: 'Registered' | 'Coverage Review' | 'Inspection' | 'Approved' | 'Rejected' | 'Resolved';
  resolutionNotes?: string;
}

export interface CustomerComplaint {
  id: string;
  complaintNo: string;
  customerId: string;
  ticketId?: string;
  equipmentId?: string;
  branchId: string;
  category:
    | 'Delayed Technician Arrival'
    | 'Service Not Completed'
    | 'Repeat Equipment Concern'
    | 'Spare Part Concern'
    | 'Billing Query'
    | 'AMC Coverage Query'
    | 'Installation Concern'
    | 'Customer Communication';
  reportedDate: string;
  priority: TicketPriority;
  assignedReviewer: string;
  targetDate: string;
  status: 'Open' | 'Assigned' | 'Under Review' | 'Resolution Proposed' | 'Resolved' | 'Reopened' | 'Closed';
  notes?: string;
}

export interface CustomerFeedback {
  id: string;
  ticketId: string;
  customerId: string;
  branchId: string;
  technicianId?: string;
  date: string;
  punctuality: number;
  communication: number;
  serviceProcess: number;
  overall: number;
  comment: string;
}

export interface InvoiceLine {
  description: string;
  type: 'Labour' | 'Spare Part' | 'Inspection' | 'AMC Contract' | 'Adjustment';
  qty: number;
  unitPrice: number;
  total: number;
}

export interface ServiceInvoice {
  id: string;
  invoiceNo: string;
  invoiceKind: 'Service' | 'AMC';
  customerId: string;
  branchId: string;
  ticketId?: string;
  equipmentId?: string;
  amcContractId?: string;
  billingPeriod?: string;
  issueDate: string;
  dueDate: string;
  lines: InvoiceLine[];
  subtotal: number;
  discount: number;
  amcAdjustment: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: 'Draft' | 'Unpaid' | 'Partially Paid' | 'Paid' | 'Cancelled';
  notes?: string;
}

export interface PaymentRecord {
  id: string;
  receiptNo: string;
  invoiceId: string;
  customerId: string;
  branchId: string;
  invoiceKind: 'Service' | 'AMC';
  paymentDate: string;
  amount: number;
  method: 'Cash' | 'UPI' | 'Debit Card' | 'Credit Card' | 'Bank Transfer' | 'Cheque';
  referenceNo: string;
  receivedBy: string;
  notes?: string;
}

export interface OperatingExpense {
  id: string;
  expenseNo: string;
  branchId: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  method: 'Cash' | 'UPI' | 'Bank Transfer' | 'Card';
  status: 'Recorded' | 'Approved' | 'Paid';
}

export interface NotificationItem {
  id: string;
  dedupKey: string;
  title: string;
  message: string;
  category: 'Service' | 'AMC' | 'Inventory' | 'Finance' | 'Safety' | 'Warranty';
  priority: 'Low' | 'Medium' | 'High';
  branchId?: string;
  linkPath?: string;
  read: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  userName: string;
  roleName: string;
  branchId: string;
  module: string;
  action: string;
  recordRef: string;
  details: string;
}

export interface AppMetadata {
  key: string;
  value: string;
}
