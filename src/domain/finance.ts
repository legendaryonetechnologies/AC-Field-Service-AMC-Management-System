import type {
  AMCContract,
  AMCMaintenanceObligation,
  OperatingExpense,
  ServiceInvoice,
  StockMovement,
  TechnicianExpense,
} from '@/types/models';

export interface ServiceBillingCalculation {
  approvedLabour: number;
  approvedParts: number;
  amcLabourAdjustment: number;
  discount: number;
  subtotalBeforeTax: number;
  taxAmount: number;
  totalPayable: number;
}

export function calculateServiceTotals(params: {
  approvedLabour: number;
  approvedParts: number;
  amcLabourAdjustment: number;
  discount?: number;
  taxRatePercent?: number;
}): ServiceBillingCalculation {
  const {
    approvedLabour,
    approvedParts,
    amcLabourAdjustment,
    discount = 0,
    taxRatePercent = 18,
  } = params;

  const gross = approvedLabour + approvedParts;
  const subtotalBeforeTax = Math.max(0, gross - amcLabourAdjustment - discount);
  const taxAmount = Number(((subtotalBeforeTax * taxRatePercent) / 100).toFixed(2));
  const totalPayable = Number((subtotalBeforeTax + taxAmount).toFixed(2));

  return {
    approvedLabour,
    approvedParts,
    amcLabourAdjustment,
    discount,
    subtotalBeforeTax,
    taxAmount,
    totalPayable,
  };
}

export function calculateProfitabilitySummary(params: {
  invoices: ServiceInvoice[];
  contracts: AMCContract[];
  obligations: AMCMaintenanceObligation[];
  stockMovements: StockMovement[];
  techExpenses: TechnicianExpense[];
  operatingExpenses: OperatingExpense[];
}) {
  const { invoices, contracts, obligations, stockMovements, techExpenses, operatingExpenses } = params;

  const serviceRevenue = invoices
    .filter((i) => i.invoiceKind === 'Service' && i.status !== 'Cancelled' && i.status !== 'Draft')
    .reduce((s, i) => s + i.subtotal - i.discount - i.amcAdjustment, 0);

  const amcBilled = invoices
    .filter((i) => i.invoiceKind === 'AMC' && i.status !== 'Cancelled' && i.status !== 'Draft')
    .reduce((s, i) => s + i.subtotal - i.discount, 0);

  const totalCollected = invoices
    .filter((i) => i.status !== 'Cancelled')
    .reduce((s, i) => s + i.paidAmount, 0);

  const totalReceivables = invoices
    .filter((i) => i.status !== 'Cancelled' && i.status !== 'Draft')
    .reduce((s, i) => s + i.balanceAmount, 0);

  const totalAmcContractValue = contracts
    .filter((c) => c.status === 'Active' || c.status === 'Expiring Soon' || c.status === 'Renewed')
    .reduce((s, c) => s + c.contractValue, 0);

  // Recognised AMC revenue proportionally based on completed vs total obligations (demo policy)
  const completedObligations = obligations.filter((o) => o.entitlementConsumed).length;
  const totalObligations = Math.max(1, obligations.length);
  const recognisedAmcRevenue = Math.round(totalAmcContractValue * (completedObligations / totalObligations));

  const partsConsumptionCost = stockMovements
    .filter((m) => m.movementType === 'Consumption')
    .reduce((s, m) => s + m.qty * m.unitCost, 0);

  const techExpenseCost = techExpenses
    .filter((e) => e.status !== 'Rejected')
    .reduce((s, e) => s + e.amount, 0);

  const opExpenseCost = operatingExpenses.reduce((s, e) => s + e.amount, 0);

  const grossContribution =
    serviceRevenue + recognisedAmcRevenue - partsConsumptionCost - techExpenseCost;

  return {
    serviceRevenue: Math.round(serviceRevenue),
    amcBilled: Math.round(amcBilled),
    totalAmcContractValue: Math.round(totalAmcContractValue),
    recognisedAmcRevenue,
    deferredAmcObligation: Math.max(0, Math.round(totalAmcContractValue - recognisedAmcRevenue)),
    totalCollected: Math.round(totalCollected),
    totalReceivables: Math.round(totalReceivables),
    partsConsumptionCost: Math.round(partsConsumptionCost),
    techExpenseCost: Math.round(techExpenseCost),
    opExpenseCost: Math.round(opExpenseCost),
    grossContribution: Math.round(grossContribution),
    netDemoEstimate: Math.round(grossContribution - opExpenseCost),
  };
}
