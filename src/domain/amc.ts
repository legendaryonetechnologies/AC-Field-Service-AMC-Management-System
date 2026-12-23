import { addMonths, format, isAfter, isBefore, parseISO, differenceInDays } from 'date-fns';
import type {
  AMCContract,
  AMCMaintenanceObligation,
  EquipmentAsset,
  ServiceCategory,
} from '@/types/models';
import { generateId } from '@/utils/format';

export interface AMCCoverageResult {
  status: 'Fully Covered' | 'Partially Covered' | 'Not Covered' | 'Coverage Review Required';
  labourCovered: boolean;
  partsCovered: boolean;
  labourAdjustment: number;
  appliedContractNo?: string;
  reasons: string[];
}

export function evaluateAMCCoverage(params: {
  equipmentId: string;
  serviceDate: string;
  serviceCategory?: ServiceCategory;
  labourCharge: number;
  partsCharge: number;
  contracts: AMCContract[];
  obligations: AMCMaintenanceObligation[];
}): AMCCoverageResult {
  const {
    equipmentId,
    serviceDate,
    serviceCategory,
    labourCharge,
    partsCharge,
    contracts,
    obligations,
  } = params;

  const targetDate = parseISO(serviceDate);
  const matchingContract = contracts.find(
    (c) =>
      (c.status === 'Active' || c.status === 'Expiring Soon') &&
      c.coveredEquipmentIds.includes(equipmentId) &&
      !isBefore(targetDate, parseISO(c.startDate)) &&
      !isAfter(targetDate, parseISO(c.endDate))
  );

  if (!matchingContract) {
    return {
      status: 'Not Covered',
      labourCovered: false,
      partsCovered: false,
      labourAdjustment: 0,
      reasons: ['No active AMC contract covers this equipment on the requested service date.'],
    };
  }

  const reasons: string[] = [`Active contract ${matchingContract.contractNo} (${matchingContract.planNameSnapshot}) matched.`];

  if (serviceCategory && !serviceCategory.amcEligible) {
    return {
      status: 'Not Covered',
      labourCovered: false,
      partsCovered: false,
      labourAdjustment: 0,
      appliedContractNo: matchingContract.contractNo,
      reasons: [...reasons, `Service category "${serviceCategory.name}" is excluded from standard AMC eligibility.`],
    };
  }

  const unitObligations = obligations.filter(
    (o) => o.contractId === matchingContract.id && o.equipmentId === equipmentId
  );
  const consumed = unitObligations.filter((o) => o.entitlementConsumed).length;
  const remaining = Math.max(0, matchingContract.preventiveVisitsPerUnit - consumed);
  reasons.push(`Equipment-level entitlements: ${consumed} used, ${remaining} remaining of ${matchingContract.preventiveVisitsPerUnit}.`);

  const labourCovered = matchingContract.labourCovered;
  const partsCovered = matchingContract.partsCovered;
  const labourAdjustment = labourCovered ? labourCharge : 0;

  if (labourCovered && partsCovered) {
    reasons.push('Both labour and eligible spare parts covered per plan snapshot.');
    return {
      status: 'Fully Covered',
      labourCovered: true,
      partsCovered: true,
      labourAdjustment,
      appliedContractNo: matchingContract.contractNo,
      reasons,
    };
  }

  if (labourCovered && !partsCovered) {
    reasons.push('Labour covered; spare parts are chargeable per accepted contract terms.');
    return {
      status: partsCharge > 0 ? 'Partially Covered' : 'Fully Covered',
      labourCovered: true,
      partsCovered: false,
      labourAdjustment,
      appliedContractNo: matchingContract.contractNo,
      reasons,
    };
  }

  return {
    status: 'Coverage Review Required',
    labourCovered,
    partsCovered,
    labourAdjustment,
    appliedContractNo: matchingContract.contractNo,
    reasons,
  };
}

export function generateMaintenanceObligations(params: {
  contract: AMCContract;
  equipmentList: EquipmentAsset[];
  existingObligations: AMCMaintenanceObligation[];
  prefix?: string;
}): AMCMaintenanceObligation[] {
  const { contract, equipmentList, existingObligations, prefix = 'AMC-V' } = params;
  const totalVisits = Math.max(1, contract.preventiveVisitsPerUnit);
  const start = parseISO(contract.startDate);
  const end = parseISO(contract.endDate);
  const totalDays = Math.max(30, differenceInDays(end, start));
  const stepDays = Math.floor(totalDays / totalVisits);

  const generated: AMCMaintenanceObligation[] = [];
  let seq = existingObligations.length + 1;

  for (const eqId of contract.coveredEquipmentIds) {
    const eq = equipmentList.find((e) => e.id === eqId);
    if (!eq) continue;

    for (let i = 1; i <= totalVisits; i++) {
      const periodLabel = `Visit ${i} of ${totalVisits}`;
      const alreadyExists = existingObligations.some(
        (o) => o.contractId === contract.id && o.equipmentId === eq.id && o.periodLabel === periodLabel
      );
      if (alreadyExists) continue;

      const offsetMonths = Math.round(((i - 1) * 12) / totalVisits);
      const proposedDate =
        totalVisits === 1
          ? format(addMonths(start, 6), 'yyyy-MM-dd')
          : format(new Date(start.getTime() + (i - 1) * stepDays * 86400000 + Math.min(offsetMonths, 0)), 'yyyy-MM-dd');

      generated.push({
        id: generateId(),
        visitRef: `${prefix}-${String(seq++).padStart(4, '0')}`,
        contractId: contract.id,
        customerId: contract.customerId,
        locationId: eq.locationId,
        equipmentId: eq.id,
        branchId: contract.branchId,
        periodLabel,
        plannedDate: proposedDate,
        entitlementConsumed: false,
        status: i === 1 ? 'Scheduling Pending' : 'Upcoming',
      });
    }
  }

  return generated;
}

export function getContractExpiryStatus(
  endDate: string,
  warningDays = 30
): 'Active' | 'Expiring Soon' | 'Expired' {
  const days = differenceInDays(parseISO(endDate), new Date());
  if (days < 0) return 'Expired';
  if (days <= warningDays) return 'Expiring Soon';
  return 'Active';
}
