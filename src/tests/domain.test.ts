import { describe, expect, it } from 'vitest';
import { checkAppointmentConflict } from '@/domain/scheduling';
import { evaluateAMCCoverage, generateMaintenanceObligations } from '@/domain/amc';
import { getAvailableQty, validateStockWithdrawal } from '@/domain/inventory';
import { calculateServiceTotals } from '@/domain/finance';
import { sanitizeCsvCell } from '@/utils/format';
import type {
  AMCContract,
  AMCMaintenanceObligation,
  EquipmentAsset,
  ServiceAppointment,
  Technician,
} from '@/types/models';

const sampleTech: Technician = {
  id: 'tech-1',
  techCode: 'TECH-001',
  name: 'Arun Kumar — Demo',
  phone: '000',
  branchId: 'br-erode',
  zoneIds: ['zn-erd-1'],
  skills: ['Breakdown Inspection', 'Split AC Maintenance'],
  qualificationNote: 'Demo only',
  experienceYears: 5,
  workingStart: '09:00',
  workingEnd: '19:00',
  maxDailyHours: 8,
  vanStockLocationId: 'van-1',
  compensationType: 'Fixed Monthly',
  compensationRate: 22000,
  availabilityStatus: 'Available',
  active: true,
};

const existingAppt: ServiceAppointment = {
  id: 'apt-1',
  appointmentNo: 'LEO-APT-0001',
  ticketId: 'tkt-1',
  customerId: 'c-1',
  locationId: 'l-1',
  equipmentId: 'eq-1',
  branchId: 'br-erode',
  zoneId: 'zn-erd-1',
  technicianId: 'tech-1',
  serviceCategoryName: 'General AC Service',
  date: '2026-12-23',
  startTime: '10:00',
  endTime: '11:00',
  travelBufferMinutes: 20,
  status: 'Scheduled',
};

describe('Scheduling Conflict Engine', () => {
  it('blocks overlapping appointment with travel buffer', () => {
    const res = checkAppointmentConflict({
      technician: sampleTech,
      date: '2026-12-23',
      startTime: '11:10',
      endTime: '12:10',
      travelBufferMinutes: 20,
      existingAppointments: [existingAppt],
      exceptions: [],
    });
    expect(res.hasConflict).toBe(true);
    expect(res.reason).toContain('Overlaps');
  });

  it('allows non-overlapping appointment respecting buffer', () => {
    const res = checkAppointmentConflict({
      technician: sampleTech,
      date: '2026-12-23',
      startTime: '11:30',
      endTime: '12:30',
      travelBufferMinutes: 20,
      existingAppointments: [existingAppt],
      exceptions: [],
    });
    expect(res.hasConflict).toBe(false);
  });

  it('blocks appointment on technician leave date', () => {
    const res = checkAppointmentConflict({
      technician: sampleTech,
      date: '2026-12-24',
      startTime: '10:00',
      endTime: '11:00',
      existingAppointments: [],
      exceptions: [{ id: 'ex-1', technicianId: 'tech-1', date: '2026-12-24', type: 'Leave' }],
    });
    expect(res.hasConflict).toBe(true);
    expect(res.reason).toContain('Leave');
  });
});

describe('AMC Coverage & Obligation Generator', () => {
  const priyaContract: AMCContract = {
    id: 'amc-1',
    contractNo: 'LEO-AMC-0001',
    customerId: 'cust-priya',
    branchId: 'br-erode',
    planId: 'plan-plus',
    planNameSnapshot: 'Care Plus',
    startDate: '2026-06-01',
    endDate: '2027-05-31',
    frequency: 'Quarterly',
    preventiveVisitsPerUnit: 4,
    labourCovered: true,
    partsCovered: false,
    exclusionsSnapshot: 'Parts chargeable',
    contractValue: 4499,
    invoicedAmount: 4499,
    collectedAmount: 4499,
    billingSchedule: 'Full Contract',
    accountManager: 'Anitha — Demo',
    status: 'Active',
    coveredEquipmentIds: ['eq-42'],
    createdAt: '2026-06-01',
  };

  it('returns Partially Covered for Priya S. / LEO-AC-0042 fixture', () => {
    const cov = evaluateAMCCoverage({
      equipmentId: 'eq-42',
      serviceDate: '2026-12-23',
      labourCharge: 600,
      partsCharge: 450,
      contracts: [priyaContract],
      obligations: [],
    });
    expect(cov.status).toBe('Partially Covered');
    expect(cov.labourCovered).toBe(true);
    expect(cov.partsCovered).toBe(false);
    expect(cov.labourAdjustment).toBe(600);
  });

  it('prevents duplicate maintenance obligations on regeneration', () => {
    const eq: EquipmentAsset = {
      id: 'eq-42',
      equipmentId: 'LEO-AC-0042',
      customerId: 'cust-priya',
      locationId: 'cloc-priya',
      branchId: 'br-erode',
      category: 'Inverter Split AC',
      brandId: 'brd-1',
      modelId: 'mod-1',
      brandName: 'Daikin',
      modelRef: 'DAI-15X',
      serialRef: 'DEMO-SN-0042',
      coolingCapacity: '1.5 Ton',
      installationDate: '2025-10-01',
      roomArea: 'Master Bedroom',
      warrantyStatus: 'Expired',
      amcStatus: 'Active',
      status: 'Active',
    };
    const first = generateMaintenanceObligations({
      contract: priyaContract,
      equipmentList: [eq],
      existingObligations: [],
    });
    expect(first).toHaveLength(4);

    const second = generateMaintenanceObligations({
      contract: priyaContract,
      equipmentList: [eq],
      existingObligations: first as AMCMaintenanceObligation[],
    });
    expect(second).toHaveLength(0);
  });
});

describe('Deterministic Service Billing Fixture (LEO-SVC-0128)', () => {
  it('computes ₹600 labour + ₹450 parts - ₹600 AMC labour adjustment = ₹450 before demo taxes', () => {
    const calc = calculateServiceTotals({
      approvedLabour: 600,
      approvedParts: 450,
      amcLabourAdjustment: 600,
      taxRatePercent: 18,
    });
    expect(calc.subtotalBeforeTax).toBe(450);
    expect(calc.taxAmount).toBe(81);
    expect(calc.totalPayable).toBe(531);
  });
});

describe('Inventory Negative Stock Protection & CSV Sanitization', () => {
  it('prevents issuing more stock than available', () => {
    const bal = { id: 'loc:p1', locationId: 'loc', partId: 'p1', physicalQty: 5, allocatedQty: 2, damagedQty: 1 };
    expect(getAvailableQty(bal)).toBe(2);
    expect(validateStockWithdrawal(bal, 3).valid).toBe(false);
    expect(validateStockWithdrawal(bal, 2).valid).toBe(true);
  });

  it('escapes formula-like CSV values', () => {
    expect(sanitizeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(sanitizeCsvCell('Normal text')).toBe('Normal text');
  });
});
