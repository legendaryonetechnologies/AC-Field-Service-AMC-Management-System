import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/app/layouts/AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { CommandCentrePage } from '@/features/service-command-centre/CommandCentrePage';
import { CalendarPage } from '@/features/scheduling/CalendarPage';
import { TechWorkspacePage } from '@/features/technician-workspace/TechWorkspacePage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { CustomerDetailPage, CustomersPage } from '@/features/customers/CustomersPage';
import { EquipmentDetailPage, EquipmentPage } from '@/features/equipment-registry/EquipmentPage';
import { TicketDetailPage, TicketsPage } from '@/features/service-tickets/TicketsPage';
import { DispatchPage } from '@/features/technician-dispatch/DispatchPage';
import { SafetyEscalationsPage } from '@/features/safety-escalation/SafetyEscalationsPage';
import { AMCContractDetailPage, AMCContractsPage } from '@/features/amc-contracts/AMCContractsPage';
import { InventoryPage } from '@/features/inventory/InventoryPage';
import { FinancePage } from '@/features/finance/FinancePage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { GenericRegisterPage, RolesPermissionsPage } from '@/features/shared/EntityListPages';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/command-centre" element={<CommandCentrePage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/technician-workspace" element={<TechWorkspacePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          {/* Customers & CRM */}
          <Route path="/enquiries" element={<GenericRegisterPage table="enquiries" title="Customer Enquiries" subtitle="AC service leads, call enquiries and conversion tracking." />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/customers/:id" element={<CustomerDetailPage />} />
          <Route path="/customer-locations" element={<GenericRegisterPage table="customerLocations" title="Customer Service Locations" subtitle="Multi-site residences, offices and commercial facilities linked to parent customers." />} />
          <Route path="/follow-ups" element={<GenericRegisterPage table="enquiries" title="Service Follow-ups" subtitle="Pending enquiry and appointment follow-ups." />} />
          <Route path="/corporate-accounts" element={<CustomersPage filterCorporate />} />

          {/* Equipment & Assets */}
          <Route path="/equipment" element={<EquipmentPage />} />
          <Route path="/equipment/:id" element={<EquipmentDetailPage />} />
          <Route path="/equipment-brands" element={<GenericRegisterPage table="equipmentBrands" title="AC Equipment Brands" subtitle="Brand master for equipment identification only (independent demo service)." />} />
          <Route path="/equipment-models" element={<GenericRegisterPage table="equipmentModels" title="AC Equipment Models" subtitle="Illustrative cooling capacities, inverter classifications and warranty defaults." />} />
          <Route path="/installed-units" element={<EquipmentPage />} />
          <Route path="/equipment-history" element={<GenericRegisterPage table="jobCards" title="Equipment Service History" subtitle="Traceable historical technician job cards across registered units." />} />
          <Route path="/warranties" element={<GenericRegisterPage table="warranties" title="Warranty Records" subtitle="Manufacturer and installation warranty records (illustrative only)." />} />

          {/* Field Service */}
          <Route path="/service-requests" element={<TicketsPage defaultOpenModal />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/tickets/:id" element={<TicketDetailPage />} />
          <Route path="/dispatch" element={<DispatchPage />} />
          <Route path="/appointments" element={<GenericRegisterPage table="appointments" title="Service Appointments" subtitle="Confirmed technician appointments with configured travel buffers." />} />
          <Route path="/job-cards" element={<GenericRegisterPage table="jobCards" title="Service Job Cards" subtitle="Technician job card register and recorded labour hours." />} />
          <Route path="/inspections" element={<GenericRegisterPage table="inspections" title="AC Inspection Records" subtitle="Manually entered technician observations (no automated diagnosis)." />} />
          <Route path="/safety-escalations" element={<SafetyEscalationsPage />} />
          <Route path="/estimates" element={<GenericRegisterPage table="repairEstimates" title="Repair Estimates" subtitle="AC repair quotations preserving AMC coverage adjustments." />} />
          <Route path="/approvals" element={<GenericRegisterPage table="repairEstimates" title="Customer Approvals" subtitle="Local approval records for repair estimates and variations." />} />
          <Route path="/completions" element={<GenericRegisterPage table="jobCards" title="Service Completion" subtitle="Completed job cards and handover checklists." />} />
          <Route path="/repeat-complaints" element={<GenericRegisterPage table="complaints" title="Repeat Complaints & Rework" subtitle="Linked repeat service complaints under review." />} />

          {/* Installation Services */}
          <Route path="/installations" element={<GenericRegisterPage table="installations" title="Installation Requests" subtitle="AC installation pipeline from request through completion." />} />
          <Route path="/site-surveys" element={<GenericRegisterPage table="installations" title="Installation Site Surveys" subtitle="Planning observations for indoor/outdoor placement." />} />
          <Route path="/installation-quotations" element={<GenericRegisterPage table="installations" title="Installation Quotations" subtitle="Installation estimates and material plans." />} />
          <Route path="/installation-orders" element={<GenericRegisterPage table="installations" title="Installation Work Orders" subtitle="Scheduled installation execution records." />} />
          <Route path="/installation-completions" element={<GenericRegisterPage table="installations" title="Installation Completion" subtitle="Completed installation records." />} />

          {/* AMC Management */}
          <Route path="/amc/plans" element={<GenericRegisterPage table="amcPlans" title="AMC Plans" subtitle="Illustrative Annual Maintenance Contract plans and entitlements." />} />
          <Route path="/amc/quotations" element={<GenericRegisterPage table="amcQuotations" title="AMC Quotations" subtitle="Multi-unit contract quotations and validity tracking." />} />
          <Route path="/amc/contracts" element={<AMCContractsPage />} />
          <Route path="/amc/contracts/:id" element={<AMCContractDetailPage />} />
          <Route path="/amc/covered-equipment" element={<EquipmentPage />} />
          <Route path="/amc/schedules" element={<GenericRegisterPage table="amcObligations" title="AMC Maintenance Schedules" subtitle="Equipment-level recurring preventive maintenance obligations." />} />
          <Route path="/amc/upcoming-visits" element={<GenericRegisterPage table="amcObligations" title="Upcoming AMC Visits" subtitle="Planned and scheduling-pending maintenance obligations." />} />
          <Route path="/amc/completed-visits" element={<GenericRegisterPage table="amcObligations" title="Completed AMC Visits" subtitle="Completed visits and consumed entitlements." />} />
          <Route path="/amc/entitlements" element={<GenericRegisterPage table="amcObligations" title="Contract Entitlements" subtitle="Unit-by-unit entitlement ledger across active AMC contracts." />} />
          <Route path="/amc/renewals" element={<GenericRegisterPage table="amcRenewals" title="AMC Renewals CRM" subtitle="Renewal pipeline for expiring maintenance contracts." />} />
          <Route path="/amc/expiring" element={<AMCContractsPage filterExpiring />} />

          {/* Technicians */}
          <Route path="/technicians" element={<GenericRegisterPage table="technicians" title="Technician Directory" subtitle="Fictional demonstration field technician profiles and zones." />} />
          <Route path="/technician-skills" element={<GenericRegisterPage table="technicians" title="Technician Skills Matrix" subtitle="Configured equipment and service specialisations." />} />
          <Route path="/technician-availability" element={<GenericRegisterPage table="availabilityExceptions" title="Technician Availability Exceptions" subtitle="Leave, training and unavailability blocks." />} />
          <Route path="/technician-schedule" element={<CalendarPage />} />
          <Route path="/technician-assignments" element={<DispatchPage />} />
          <Route path="/technician-workload" element={<ReportsPage category="Technicians" />} />
          <Route path="/technician-expenses" element={<GenericRegisterPage table="technicianExpenses" title="Technician Expenses" subtitle="Fuel, transport and job-related expense claims." />} />
          <Route path="/technician-performance" element={<ReportsPage category="Technicians" />} />

          {/* Spare Parts */}
          <Route path="/parts" element={<GenericRegisterPage table="spareParts" title="Spare Parts Catalogue" subtitle="AC replacement components, costs, selling prices and reorder levels." />} />
          <Route path="/inventory" element={<InventoryPage mode="central" />} />
          <Route path="/van-stock" element={<InventoryPage mode="van" />} />
          <Route path="/requisitions" element={<GenericRegisterPage table="stockMovements" title="Material Requisitions" subtitle="Spare part requests and issue history." />} />
          <Route path="/part-issues" element={<GenericRegisterPage table="stockMovements" title="Parts Issue Register" subtitle="Issued quantities transferred from central warehouse." />} />
          <Route path="/part-consumption" element={<GenericRegisterPage table="stockMovements" title="Parts Consumption Register" subtitle="Actual parts consumed on valid service jobs." />} />
          <Route path="/part-returns" element={<GenericRegisterPage table="stockMovements" title="Parts Returns" subtitle="Unused spare part returns." />} />
          <Route path="/stock-transfers" element={<GenericRegisterPage table="stockMovements" title="Stock Transfers" subtitle="Warehouse-to-van and branch movements." />} />
          <Route path="/damaged-parts" element={<InventoryPage mode="central" />} />
          <Route path="/stock-audits" element={<InventoryPage mode="central" />} />

          {/* Purchases */}
          <Route path="/suppliers" element={<GenericRegisterPage table="suppliers" title="Suppliers" subtitle="Spare part vendors, lead times and payable balances." />} />
          <Route path="/purchase-requisitions" element={<GenericRegisterPage table="purchaseOrders" title="Purchase Requisitions" subtitle="Procurement requests pending order placement." />} />
          <Route path="/purchase-orders" element={<GenericRegisterPage table="purchaseOrders" title="Purchase Orders" subtitle="Supplier orders (do not increase stock before goods receipt)." />} />
          <Route path="/goods-receipts" element={<GenericRegisterPage table="stockMovements" title="Goods Receipts" subtitle="Received purchase stock movements." />} />
          <Route path="/purchase-invoices" element={<GenericRegisterPage table="purchaseOrders" title="Purchase Invoices" subtitle="Supplier billing records." />} />
          <Route path="/purchase-returns" element={<GenericRegisterPage table="purchaseOrders" title="Purchase Returns" subtitle="Vendor return records." />} />
          <Route path="/supplier-payments" element={<GenericRegisterPage table="suppliers" title="Supplier Payments" subtitle="Outstanding vendor balances." />} />

          {/* Customer Service */}
          <Route path="/feedback" element={<GenericRegisterPage table="feedbacks" title="Service Feedback" subtitle="Demonstration customer ratings for punctuality and process." />} />
          <Route path="/complaints" element={<GenericRegisterPage table="complaints" title="Customer Complaints" subtitle="Escalated customer concerns and resolution tracking." />} />
          <Route path="/warranty-claims" element={<GenericRegisterPage table="warrantyClaims" title="Warranty Claims" subtitle="Illustrative warranty review workflow." />} />
          <Route path="/service-rework" element={<GenericRegisterPage table="complaints" title="Service Rework" subtitle="Revisit and repeat issue tracking." />} />
          <Route path="/customer-retention" element={<GenericRegisterPage table="amcRenewals" title="Customer Retention" subtitle="AMC renewal follow-ups and retention actions." />} />

          {/* Finance */}
          <Route path="/service-invoices" element={<FinancePage kind="Service" />} />
          <Route path="/amc-invoices" element={<FinancePage kind="AMC" />} />
          <Route path="/payments" element={<GenericRegisterPage table="payments" title="Payment Receipts" subtitle="Recorded local demonstration payments (no real payment processing)." />} />
          <Route path="/receivables" element={<FinancePage kind="Receivables" />} />
          <Route path="/payables" element={<GenericRegisterPage table="suppliers" title="Supplier Payables" subtitle="Vendor balances pending settlement." />} />
          <Route path="/expenses" element={<GenericRegisterPage table="operatingExpenses" title="Operating Expenses" subtitle="Branch rent, utilities and telecom demonstration records." />} />
          <Route path="/cash-counter" element={<FinancePage kind="ALL" />} />
          <Route path="/daybook" element={<GenericRegisterPage table="payments" title="Daily Daybook" subtitle="Chronological ledger of recorded receipts." />} />
          <Route path="/profitability" element={<FinancePage kind="Profitability" />} />

          {/* Reports */}
          <Route path="/reports/service" element={<ReportsPage category="Service" />} />
          <Route path="/reports/technicians" element={<ReportsPage category="Technicians" />} />
          <Route path="/reports/amc" element={<ReportsPage category="AMC" />} />
          <Route path="/reports/equipment" element={<ReportsPage category="Equipment" />} />
          <Route path="/reports/parts" element={<ReportsPage category="Spare Parts" />} />
          <Route path="/reports/customers" element={<ReportsPage category="Customers" />} />
          <Route path="/reports/financial" element={<ReportsPage category="Financial" />} />
          <Route path="/reports/branches" element={<ReportsPage category="Branches" />} />

          {/* Administration */}
          <Route path="/branches" element={<GenericRegisterPage table="branches" title="Branch Management" subtitle="Multi-branch Tamil Nadu service centre network." />} />
          <Route path="/service-zones" element={<GenericRegisterPage table="serviceZones" title="Service Zones" subtitle="Configured localities and manual travel buffers." />} />
          <Route path="/staff" element={<GenericRegisterPage table="staff" title="Staff Management" subtitle="Fictional demonstration employee records." />} />
          <Route path="/permissions" element={<RolesPermissionsPage />} />
          <Route path="/settings" element={<SettingsPage initialTab="settings" />} />
          <Route path="/activity-history" element={<GenericRegisterPage table="activityLogs" title="Activity History" subtitle="Read-only operational audit trail stored locally." />} />
          <Route path="/import-export" element={<SettingsPage initialTab="backup" />} />
          <Route path="/backup-restore" element={<SettingsPage initialTab="backup" />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
