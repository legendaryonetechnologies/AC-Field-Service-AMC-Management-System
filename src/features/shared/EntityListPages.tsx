import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { ROLE_LIST } from '@/config/roles';
import { DataTable } from '@/components/tables/DataTable';
import { Card, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate, formatDateTime } from '@/utils/format';

export function GenericRegisterPage({
  title,
  subtitle,
  table,
}: {
  title: string;
  subtitle: string;
  table:
    | 'enquiries'
    | 'customerLocations'
    | 'equipmentBrands'
    | 'equipmentModels'
    | 'appointments'
    | 'jobCards'
    | 'inspections'
    | 'repairEstimates'
    | 'installations'
    | 'amcPlans'
    | 'amcQuotations'
    | 'amcObligations'
    | 'amcRenewals'
    | 'technicians'
    | 'availabilityExceptions'
    | 'technicianExpenses'
    | 'spareParts'
    | 'stockMovements'
    | 'suppliers'
    | 'purchaseOrders'
    | 'warranties'
    | 'warrantyClaims'
    | 'complaints'
    | 'feedbacks'
    | 'payments'
    | 'operatingExpenses'
    | 'branches'
    | 'serviceZones'
    | 'staff'
    | 'activityLogs';
}) {
  const { activeBranchId } = useAppStore();
  const raw = useLiveQuery(() => (db[table] as any).toArray(), [table]) || [];
  const data = raw.filter(
    (r: any) => activeBranchId === 'ALL' || !r.branchId || r.branchId === activeBranchId
  );

  const columnsByTable: Record<string, any[]> = {
    enquiries: [
      { accessorKey: 'enquiryNo', header: 'Enquiry No', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.enquiryNo}</span> },
      { accessorKey: 'customerName', header: 'Customer' },
      { accessorKey: 'interestedService', header: 'Service' },
      { accessorKey: 'brandName', header: 'Brand' },
      { accessorKey: 'source', header: 'Source' },
      { accessorKey: 'followUpDate', header: 'Follow-up' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    customerLocations: [
      { accessorKey: 'code', header: 'Code', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.code}</span> },
      { accessorKey: 'siteName', header: 'Site Name' },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'propertyCategory', header: 'Property' },
      { accessorKey: 'preferredHours', header: 'Hours' },
      { accessorKey: 'active', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.active ? 'Active' : 'Inactive'} /> },
    ],
    equipmentBrands: [
      { accessorKey: 'name', header: 'Brand Name', cell: ({ row }: any) => <span className="font-semibold">{row.original.name}</span> },
      { accessorKey: 'originNote', header: 'Identification Note' },
      { accessorKey: 'active', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.active ? 'Active' : 'Inactive'} /> },
    ],
    equipmentModels: [
      { accessorKey: 'modelRef', header: 'Model Ref', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.modelRef}</span> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'coolingCapacity', header: 'Capacity' },
      { accessorKey: 'inverterType', header: 'Type' },
      { accessorKey: 'defaultWarrantyMonths', header: 'Warranty (Mo)' },
    ],
    appointments: [
      { accessorKey: 'appointmentNo', header: 'Appt No', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.appointmentNo}</span> },
      { accessorKey: 'serviceCategoryName', header: 'Service' },
      { accessorKey: 'date', header: 'Date' },
      { id: 'slot', header: 'Time Slot', cell: ({ row }: any) => <span className="font-mono text-xs">{row.original.startTime}–{row.original.endTime}</span> },
      { accessorKey: 'travelBufferMinutes', header: 'Buffer (m)' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    jobCards: [
      { accessorKey: 'jobCardNo', header: 'Job Card', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.jobCardNo}</span> },
      { accessorKey: 'serviceCategoryName', header: 'Service' },
      { accessorKey: 'reportedProblem', header: 'Reported Issue' },
      { accessorKey: 'actualLabourHours', header: 'Hours' },
      { accessorKey: 'checklistCompleted', header: 'Checklist', cell: ({ row }: any) => <StatusBadge status={row.original.checklistCompleted ? 'Completed' : 'Pending'} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    inspections: [
      { accessorKey: 'inspectionNo', header: 'Inspection', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.inspectionNo}</span> },
      { accessorKey: 'inspectionDate', header: 'Date' },
      { accessorKey: 'reportedComplaint', header: 'Complaint' },
      { accessorKey: 'coolingObservation', header: 'Cooling Obs.' },
      { accessorKey: 'outcomeCategory', header: 'Outcome', cell: ({ row }: any) => <StatusBadge status={row.original.outcomeCategory} /> },
    ],
    repairEstimates: [
      { accessorKey: 'estimateNo', header: 'Estimate No', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.estimateNo}</span> },
      { accessorKey: 'subtotal', header: 'Subtotal', cell: ({ row }: any) => formatCurrency(row.original.subtotal) },
      { accessorKey: 'amcAdjustment', header: 'AMC Adj.', cell: ({ row }: any) => `-${formatCurrency(row.original.amcAdjustment)}` },
      { accessorKey: 'estimatedTotal', header: 'Total (Demo)', cell: ({ row }: any) => <span className="font-semibold">{formatCurrency(row.original.estimatedTotal)}</span> },
      { accessorKey: 'validityDate', header: 'Valid Until' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    installations: [
      { accessorKey: 'requestNo', header: 'Request No', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.requestNo}</span> },
      { accessorKey: 'category', header: 'Equipment' },
      { accessorKey: 'brandName', header: 'Brand' },
      { accessorKey: 'unitCount', header: 'Units' },
      { accessorKey: 'requestedDate', header: 'Requested Date' },
      { accessorKey: 'quotedAmount', header: 'Quoted', cell: ({ row }: any) => formatCurrency(row.original.quotedAmount) },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    amcPlans: [
      { accessorKey: 'code', header: 'Code', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.code}</span> },
      { accessorKey: 'name', header: 'Plan Name', cell: ({ row }: any) => <span className="font-semibold">{row.original.name}</span> },
      { accessorKey: 'preventiveVisitsPerUnit', header: 'Visits/Unit' },
      { accessorKey: 'frequency', header: 'Frequency' },
      { accessorKey: 'annualFeePerUnit', header: 'Demo Annual Fee', cell: ({ row }: any) => formatCurrency(row.original.annualFeePerUnit) },
      { id: 'cov', header: 'Coverage', cell: ({ row }: any) => `${row.original.labourCovered ? 'Labour ✓' : 'No Labour'} • ${row.original.partsCovered ? 'Parts ✓' : 'Parts Excl.'}` },
    ],
    amcQuotations: [
      { accessorKey: 'quotationNo', header: 'Quote No', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.quotationNo}</span> },
      { accessorKey: 'unitCount', header: 'Units' },
      { accessorKey: 'subtotal', header: 'Subtotal', cell: ({ row }: any) => formatCurrency(row.original.subtotal) },
      { accessorKey: 'totalValue', header: 'Total (incl. tax)', cell: ({ row }: any) => <span className="font-semibold">{formatCurrency(row.original.totalValue)}</span> },
      { accessorKey: 'validityDate', header: 'Valid Until' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    amcObligations: [
      { accessorKey: 'visitRef', header: 'Visit Ref', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.visitRef}</span> },
      { accessorKey: 'periodLabel', header: 'Period' },
      { accessorKey: 'plannedDate', header: 'Planned Date', cell: ({ row }: any) => formatDate(row.original.plannedDate) },
      { accessorKey: 'entitlementConsumed', header: 'Consumed', cell: ({ row }: any) => (row.original.entitlementConsumed ? 'Yes (1)' : 'No') },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    amcRenewals: [
      { accessorKey: 'currentPlanName', header: 'Current Plan' },
      { accessorKey: 'expiryDate', header: 'Expiry Date' },
      { accessorKey: 'followUpDate', header: 'Follow-up' },
      { accessorKey: 'proposedPrice', header: 'Proposed', cell: ({ row }: any) => formatCurrency(row.original.proposedPrice) },
      { accessorKey: 'assignedExecutive', header: 'Executive' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    technicians: [
      { accessorKey: 'techCode', header: 'ID', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.techCode}</span> },
      { accessorKey: 'name', header: 'Technician (Demo)' },
      { accessorKey: 'experienceYears', header: 'Exp (Yrs)' },
      { id: 'hours', header: 'Shift', cell: ({ row }: any) => `${row.original.workingStart}–${row.original.workingEnd}` },
      { id: 'skills', header: 'Skills', cell: ({ row }: any) => <span className="text-xs text-muted-foreground">{row.original.skills.slice(0, 2).join(', ')}</span> },
      { accessorKey: 'availabilityStatus', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.availabilityStatus} /> },
    ],
    availabilityExceptions: [
      { accessorKey: 'technicianId', header: 'Tech ID' },
      { accessorKey: 'date', header: 'Date' },
      { accessorKey: 'type', header: 'Exception Type', cell: ({ row }: any) => <StatusBadge status={row.original.type} /> },
      { accessorKey: 'notes', header: 'Notes' },
    ],
    technicianExpenses: [
      { accessorKey: 'expenseNo', header: 'Ref', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.expenseNo}</span> },
      { accessorKey: 'date', header: 'Date' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'amount', header: 'Amount', cell: ({ row }: any) => formatCurrency(row.original.amount) },
      { accessorKey: 'paymentMethod', header: 'Method' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    spareParts: [
      { accessorKey: 'partCode', header: 'Part Code', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.partCode}</span> },
      { accessorKey: 'name', header: 'Spare Part' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'acquisitionCost', header: 'Cost', cell: ({ row }: any) => formatCurrency(row.original.acquisitionCost) },
      { accessorKey: 'sellingPrice', header: 'Selling', cell: ({ row }: any) => formatCurrency(row.original.sellingPrice) },
      { accessorKey: 'reorderLevel', header: 'Reorder' },
    ],
    stockMovements: [
      { accessorKey: 'refNo', header: 'Ref No', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.refNo}</span> },
      { accessorKey: 'movementType', header: 'Type', cell: ({ row }: any) => <StatusBadge status={row.original.movementType} /> },
      { accessorKey: 'qty', header: 'Qty' },
      { accessorKey: 'unitCost', header: 'Unit Cost', cell: ({ row }: any) => formatCurrency(row.original.unitCost) },
      { accessorKey: 'date', header: 'Date' },
      { accessorKey: 'notes', header: 'Notes' },
    ],
    suppliers: [
      { accessorKey: 'code', header: 'Code', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.code}</span> },
      { accessorKey: 'name', header: 'Supplier Name' },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'partCategories', header: 'Categories' },
      { accessorKey: 'leadTimeDays', header: 'Lead (Days)' },
      { accessorKey: 'outstandingBalance', header: 'Payable', cell: ({ row }: any) => formatCurrency(row.original.outstandingBalance) },
    ],
    purchaseOrders: [
      { accessorKey: 'poNo', header: 'PO No', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.poNo}</span> },
      { accessorKey: 'orderDate', header: 'Order Date' },
      { accessorKey: 'expectedDate', header: 'Expected' },
      { accessorKey: 'totalAmount', header: 'Total', cell: ({ row }: any) => <span className="font-semibold">{formatCurrency(row.original.totalAmount)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    warranties: [
      { accessorKey: 'warrantyNo', header: 'Warranty No', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.warrantyNo}</span> },
      { accessorKey: 'type', header: 'Type' },
      { accessorKey: 'provider', header: 'Provider' },
      { accessorKey: 'expiryDate', header: 'Expiry' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    warrantyClaims: [
      { accessorKey: 'claimNo', header: 'Claim No', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.claimNo}</span> },
      { accessorKey: 'claimDate', header: 'Date' },
      { accessorKey: 'issueSummary', header: 'Issue' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    complaints: [
      { accessorKey: 'complaintNo', header: 'Complaint', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.complaintNo}</span> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'reportedDate', header: 'Reported' },
      { accessorKey: 'priority', header: 'Priority', cell: ({ row }: any) => <StatusBadge status={row.original.priority} /> },
      { accessorKey: 'assignedReviewer', header: 'Reviewer' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    feedbacks: [
      { accessorKey: 'date', header: 'Date' },
      { accessorKey: 'punctuality', header: 'Punctuality' },
      { accessorKey: 'communication', header: 'Comm.' },
      { accessorKey: 'serviceProcess', header: 'Process' },
      { accessorKey: 'overall', header: 'Overall / 5', cell: ({ row }: any) => <span className="font-bold text-primary">{row.original.overall} ★</span> },
      { accessorKey: 'comment', header: 'Demo Feedback' },
    ],
    payments: [
      { accessorKey: 'receiptNo', header: 'Receipt No', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.receiptNo}</span> },
      { accessorKey: 'invoiceKind', header: 'Type' },
      { accessorKey: 'paymentDate', header: 'Date' },
      { accessorKey: 'method', header: 'Method' },
      { accessorKey: 'amount', header: 'Amount', cell: ({ row }: any) => <span className="font-semibold text-[#20814F]">{formatCurrency(row.original.amount)}</span> },
      { accessorKey: 'referenceNo', header: 'Demo Ref' },
    ],
    operatingExpenses: [
      { accessorKey: 'expenseNo', header: 'Ref', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.expenseNo}</span> },
      { accessorKey: 'date', header: 'Date' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'description', header: 'Description' },
      { accessorKey: 'amount', header: 'Amount', cell: ({ row }: any) => formatCurrency(row.original.amount) },
      { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.status} /> },
    ],
    branches: [
      { accessorKey: 'code', header: 'Code', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.code}</span> },
      { accessorKey: 'name', header: 'Branch Name' },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'managerName', header: 'Manager' },
      { accessorKey: 'businessHours', header: 'Hours' },
      { accessorKey: 'active', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.active ? 'Active' : 'Inactive'} /> },
    ],
    serviceZones: [
      { accessorKey: 'code', header: 'Zone Code', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.code}</span> },
      { accessorKey: 'name', header: 'Zone Name' },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'coveredLocalities', header: 'Covered Localities' },
      { accessorKey: 'travelBufferMinutes', header: 'Travel Buffer (m)' },
    ],
    staff: [
      { accessorKey: 'employeeCode', header: 'Emp ID', cell: ({ row }: any) => <span className="tech-ref font-semibold text-primary">{row.original.employeeCode}</span> },
      { accessorKey: 'name', header: 'Name (Demo)' },
      { accessorKey: 'department', header: 'Department' },
      { accessorKey: 'roleId', header: 'Role' },
      { accessorKey: 'phone', header: 'Demo Phone' },
      { accessorKey: 'active', header: 'Status', cell: ({ row }: any) => <StatusBadge status={row.original.active ? 'Active' : 'Inactive'} /> },
    ],
    activityLogs: [
      { accessorKey: 'timestamp', header: 'Timestamp', cell: ({ row }: any) => <span className="text-xs">{formatDateTime(row.original.timestamp)}</span> },
      { accessorKey: 'module', header: 'Module' },
      { accessorKey: 'action', header: 'Action' },
      { accessorKey: 'recordRef', header: 'Record', cell: ({ row }: any) => <span className="tech-ref text-primary">{row.original.recordRef}</span> },
      { accessorKey: 'userName', header: 'Demo User' },
      { accessorKey: 'details', header: 'Details' },
    ],
  };

  return (
    <div className="space-y-4">
      <PageHeader title={title} subtitle={subtitle} badge={`${data.length} records`} />
      <DataTable
        data={data}
        columns={columnsByTable[table] || []}
        searchPlaceholder={`Search ${title.toLowerCase()}...`}
        exportFilename={`leo-${table}`}
        exportTitle={title}
        exportColumns={(columnsByTable[table] || [])
          .filter((c: any) => c.accessorKey)
          .map((c: any) => ({ header: c.header, key: c.accessorKey }))}
      />
    </div>
  );
}

export function RolesPermissionsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Roles & Simulated Permissions Matrix"
        subtitle="Browser-local demonstration roles enforce workflow access across navigation and business actions. Not production-grade security."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ROLE_LIST.map((r) => (
          <Card key={r.id} className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-semibold text-base">{r.name}</h3>
              <span className="tech-ref text-xs px-2 py-0.5 rounded bg-surface-secondary text-primary">
                {r.permissions.length} perms
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{r.description}</p>
            <div className="flex flex-wrap gap-1 pt-1">
              {r.permissions.map((p) => (
                <span key={p} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-secondary text-foreground">
                  {p}
                </span>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
