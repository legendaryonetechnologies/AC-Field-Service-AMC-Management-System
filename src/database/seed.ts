import { addDays, format, subDays } from 'date-fns';
import { db, DB_SCHEMA_VERSION } from './db';
import { BRAND } from '@/config/brand';
import type {
  AMCContract,
  AMCMaintenanceObligation,
  AMCPlan,
  AMCQuotation,
  AMCRenewal,
  AppSettings,
  AvailabilityException,
  Branch,
  ComplaintCategory,
  Customer,
  CustomerCategory,
  CustomerComplaint,
  CustomerEnquiry,
  CustomerFeedback,
  CustomerLocation,
  EquipmentAsset,
  EquipmentBrand,
  EquipmentCategory,
  EquipmentModel,
  InspectionRecord,
  InstallationRequest,
  OperatingExpense,
  PaymentRecord,
  PurchaseOrder,
  RepairEstimate,
  SafetyEscalation,
  ServiceAppointment,
  ServiceCategory,
  ServiceInvoice,
  ServiceJobCard,
  ServiceTicket,
  ServiceZone,
  SparePart,
  StaffMember,
  StockBalance,
  StockLocation,
  StockMovement,
  Supplier,
  Technician,
  TechnicianExpense,
  TicketPriority,
  TicketStatus,
  WarrantyClaim,
  WarrantyRecord,
} from '@/types/models';

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const pick = <T,>(arr: T[], rand: () => number): T => arr[Math.floor(rand() * arr.length)];
const fmtDate = (d: Date) => format(d, 'yyyy-MM-dd');

const FIRST_NAMES = [
  'Priya', 'Karthik', 'Divya', 'Senthil', 'Anitha', 'Arun', 'Meenakshi', 'Prakash',
  'Lakshmi', 'Murugan', 'Balaji', 'Kavitha', 'Ramesh', 'Sudha', 'Vignesh', 'Deepa',
  'Suresh', 'Nithya', 'Rajesh', 'Revathi', 'Manoj', 'Gayathri', 'Saravanan', 'Bhavani',
  'Sathish', 'Padma', 'Dinesh', 'Shanti', 'Gokul', 'Keerthana',
];
const LAST_INIT = ['S.', 'K.', 'R.', 'M.', 'P.', 'N.', 'V.', 'T.', 'B.', 'G.'];
const COMPANY_NAMES = [
  'Kaveri Textiles — Demo', 'Kongu Residency Hotel — Demo', 'Cheran Motors Showroom — Demo',
  'Bhavani Tech Park — Demo', 'Vellakovil Clinic — Demo', 'Noyyal Cold Storage — Demo',
  'Palladam Apparels — Demo', 'Erode Educational Trust — Demo', 'Salem Steel Traders — Demo',
  'Coimbatore Precision Works — Demo', 'Tiruppur Knitwear Hub — Demo', 'Perundurai Agro Foods — Demo',
];
const BRAND_NAMES = [
  'Daikin', 'LG', 'Samsung', 'Voltas', 'Blue Star', 'Carrier', 'Panasonic',
  'Hitachi', 'Mitsubishi Electric', 'Godrej', 'Lloyd', 'Whirlpool',
  'O General', 'Haier', 'Toshiba',
];
const EQ_CATEGORIES: EquipmentCategory[] = [
  'Split AC', 'Window AC', 'Inverter Split AC', 'Cassette AC',
  'Floor-Standing AC', 'Ducted AC', 'Multi-Split System', 'Commercial HVAC Unit',
];
const CUST_CATEGORIES: CustomerCategory[] = [
  'Residential Customer', 'Apartment Customer', 'Office Customer', 'Retail Showroom',
  'Hotel', 'Hospital Facility', 'Educational Institution', 'Industrial Facility', 'Corporate AMC Customer',
];
const COMPLAINTS: ComplaintCategory[] = [
  'Cooling Concern', 'AC Not Starting', 'Water Leakage', 'Unusual Noise',
  'Unusual Odour', 'Airflow Concern', 'Remote Control Concern', 'Scheduled Maintenance',
  'Electrical Concern', 'Other Reported Issue',
];
const TECH_NAMES = [
  'Arun Kumar', 'Siva Prakash', 'Muthu Selvam', 'Vikram Raj', 'Naveen K.',
  'Harish Babu', 'Santhosh M.', 'Ashok Kumar', 'Praveen S.', 'Dharani R.',
  'Ganesh P.', 'Lokesh N.', 'Surya T.', 'Vasanth G.', 'Kumaran V.',
  'Raghav B.', 'Jeeva D.', 'Mohan S.',
];

export async function initializeDatabaseIfNeeded() {
  const existing = await db.metadata.get('seeded_version');
  if (existing && Number(existing.value) >= DB_SCHEMA_VERSION) {
    return;
  }
  await seedDatabase();
}

export async function seedDatabase() {
  const rand = seededRandom(20261223);
  const today = new Date();

  const settings: AppSettings = {
    id: 'default',
    businessName: BRAND.fullName,
    shortName: BRAND.shortName,
    tagline: BRAND.tagline,
    supportPhone: '+91 424-200-0100 (Demo)',
    supportEmail: 'service-demo@leoclimatecare.example',
    taxRatePercent: 18,
    currencySymbol: '₹',
    defaultSlaResponseHours: 2,
    defaultSlaCompletionHours: 24,
    renewalReminderDays: 30,
    amcSecondaryReminderDays: 60,
    travelBufferMinutes: 20,
    defaultMaxDailyHours: 8,
    invoicePrefix: 'LEO-INV',
    ticketPrefix: 'LEO-SVC',
    amcPrefix: 'LEO-AMC',
    equipmentPrefix: 'LEO-AC',
    jobCardPrefix: 'LEO-JC',
    updatedAt: today.toISOString(),
  };

  const branches: Branch[] = [
    {
      id: 'br-erode',
      code: 'ERD',
      name: 'LEO ClimateCare — Erode Service Centre',
      city: 'Erode',
      address: '42 Perundurai Road, Erode — Demo Placeholder',
      managerName: 'Meenakshi R. — Demo',
      phone: '+91 424-200-0101',
      businessHours: '08:30 – 20:00',
      invoicePrefix: 'ERD',
      active: true,
    },
    {
      id: 'br-cbe',
      code: 'CBE',
      name: 'LEO ClimateCare — Coimbatore HVAC Centre',
      city: 'Coimbatore',
      address: '118 Avinashi Road, Peelamedu — Demo Placeholder',
      managerName: 'Senthil Nathan — Demo',
      phone: '+91 422-200-0202',
      businessHours: '08:00 – 20:30',
      invoicePrefix: 'CBE',
      active: true,
    },
    {
      id: 'br-slm',
      code: 'SLM',
      name: 'LEO ClimateCare — Salem Service Hub',
      city: 'Salem',
      address: '19 Omalur Main Road, Five Roads — Demo Placeholder',
      managerName: 'Ramesh V. — Demo',
      phone: '+91 427-200-0303',
      businessHours: '08:30 – 19:30',
      invoicePrefix: 'SLM',
      active: true,
    },
    {
      id: 'br-tpr',
      code: 'TPR',
      name: 'LEO ClimateCare — Tiruppur Maintenance Centre',
      city: 'Tiruppur',
      address: '77 Palladam Road, Tiruppur — Demo Placeholder',
      managerName: 'Prakash M. — Demo',
      phone: '+91 421-200-0404',
      businessHours: '08:30 – 19:30',
      invoicePrefix: 'TPR',
      active: true,
    },
  ];

  const zoneTemplates = [
    ['zn-erd-1', 'ERD-C', 'Erode Central & Brough Road', 'Erode', 'br-erode', 'Brough Road, Surampatti, Gandhiji Road', 15],
    ['zn-erd-2', 'ERD-P', 'Perundurai & Thindal', 'Erode', 'br-erode', 'Thindal, Perundurai, Nasiyanur', 25],
    ['zn-erd-3', 'ERD-B', 'Bhavani & Gobichettipalayam', 'Erode', 'br-erode', 'Bhavani, Chithode, Gobi', 35],
    ['zn-cbe-1', 'CBE-P', 'Peelamedu & Avinashi Rd', 'Coimbatore', 'br-cbe', 'Peelamedu, Hopes, Sitra', 20],
    ['zn-cbe-2', 'CBE-R', 'RS Puram & Gandhipuram', 'Coimbatore', 'br-cbe', 'RS Puram, Gandhipuram, Saibaba Colony', 15],
    ['zn-cbe-3', 'CBE-S', 'Saravanampatti & IT Corridor', 'Coimbatore', 'br-cbe', 'Saravanampatti, Kalapatti, Vilankurichi', 30],
    ['zn-slm-1', 'SLM-F', 'Five Roads & Fairlands', 'Salem', 'br-slm', 'Five Roads, Fairlands, Alagapuram', 15],
    ['zn-slm-2', 'SLM-G', 'Gugai & Shevapet', 'Salem', 'br-slm', 'Gugai, Shevapet, Hasthampatti', 20],
    ['zn-slm-3', 'SLM-M', 'Mettur & Omalur Corridor', 'Salem', 'br-slm', 'Omalur, Steel Plant, Mettur', 35],
    ['zn-tpr-1', 'TPR-C', 'Tiruppur North & Avinashi', 'Tiruppur', 'br-tpr', 'Avinashi Road, Anupparpalayam, PN Road', 20],
    ['zn-tpr-2', 'TPR-P', 'Palladam & Dharapuram Rd', 'Tiruppur', 'br-tpr', 'Palladam Road, Veerapandi, Kangeyam Rd', 25],
    ['zn-tpr-3', 'TPR-K', 'Kangeyam & Vellakovil', 'Tiruppur', 'br-tpr', 'Kangeyam, Vellakovil, Uthukuli', 35],
  ] as const;

  const serviceZones: ServiceZone[] = zoneTemplates.map(([id, code, name, city, branchId, coveredLocalities, travelBufferMinutes]) => ({
    id, code, name, city, branchId, coveredLocalities, travelBufferMinutes, active: true,
  }));

  const staff: StaffMember[] = [
    { id: 'st-1', employeeCode: 'EMP-001', name: 'Karthik Subramanian — Demo', roleId: 'admin', department: 'Administration', branchId: 'br-erode', phone: '+91 90000 00001', email: 'admin-demo@leoclimatecare.example', active: true },
    { id: 'st-2', employeeCode: 'EMP-002', name: 'Senthil Nathan — Demo', roleId: 'owner', department: 'Executive', branchId: 'br-cbe', phone: '+91 90000 00002', email: 'owner-demo@leoclimatecare.example', active: true },
    { id: 'st-3', employeeCode: 'EMP-003', name: 'Meenakshi R. — Demo', roleId: 'service_manager', department: 'Field Service', branchId: 'br-erode', phone: '+91 90000 00003', email: 'manager-demo@leoclimatecare.example', active: true },
    { id: 'st-4', employeeCode: 'EMP-004', name: 'Divya Bharathi — Demo', roleId: 'support_executive', department: 'Customer Care', branchId: 'br-erode', phone: '+91 90000 00004', email: 'support-demo@leoclimatecare.example', active: true },
    { id: 'st-5', employeeCode: 'EMP-005', name: 'Prakash M. — Demo', roleId: 'dispatch_coordinator', department: 'Dispatch', branchId: 'br-tpr', phone: '+91 90000 00005', email: 'dispatch-demo@leoclimatecare.example', active: true },
    { id: 'st-6', employeeCode: 'EMP-006', name: 'Anitha Velu — Demo', roleId: 'amc_coordinator', department: 'AMC Operations', branchId: 'br-cbe', phone: '+91 90000 00006', email: 'amc-demo@leoclimatecare.example', active: true },
    { id: 'st-7', employeeCode: 'EMP-007', name: 'Murugan S. — Demo', roleId: 'inventory_manager', department: 'Spare Parts', branchId: 'br-erode', phone: '+91 90000 00007', email: 'inventory-demo@leoclimatecare.example', active: true },
    { id: 'st-8', employeeCode: 'EMP-008', name: 'Balaji K. — Demo', roleId: 'purchase_manager', department: 'Procurement', branchId: 'br-slm', phone: '+91 90000 00008', email: 'purchase-demo@leoclimatecare.example', active: true },
    { id: 'st-9', employeeCode: 'EMP-009', name: 'Lakshmi P. — Demo', roleId: 'accountant', department: 'Finance', branchId: 'br-erode', phone: '+91 90000 00009', email: 'finance-demo@leoclimatecare.example', active: true },
  ];

  // Stock locations: Central + 3 branch warehouses + 18 technician vans
  const stockLocations: StockLocation[] = [
    { id: 'loc-central', code: 'WH-CEN', name: 'Central Spare Parts Warehouse (Erode)', type: 'Central Warehouse', branchId: 'br-erode' },
    { id: 'loc-cbe', code: 'WH-CBE', name: 'Coimbatore Branch Warehouse', type: 'Branch Warehouse', branchId: 'br-cbe' },
    { id: 'loc-slm', code: 'WH-SLM', name: 'Salem Branch Warehouse', type: 'Branch Warehouse', branchId: 'br-slm' },
    { id: 'loc-tpr', code: 'WH-TPR', name: 'Tiruppur Branch Warehouse', type: 'Branch Warehouse', branchId: 'br-tpr' },
  ];

  const skillSets = [
    ['Split AC Maintenance', 'Inverter Equipment Service', 'Breakdown Inspection', 'Preventive Maintenance'],
    ['Residential AC Service', 'Window AC Maintenance', 'General AC Service', 'Installation Coordination'],
    ['Commercial HVAC Maintenance', 'Cassette AC', 'Preventive Maintenance', 'Breakdown Inspection'],
    ['Split AC Maintenance', 'Installation Coordination', 'Inverter Equipment Service', 'Water Leakage Inspection'],
  ];

  const technicians: Technician[] = TECH_NAMES.map((name, idx) => {
    const branch = branches[idx % branches.length];
    const bZones = serviceZones.filter((z) => z.branchId === branch.id);
    const id = `tech-${idx + 1}`;
    const vanId = `van-${idx + 1}`;
    stockLocations.push({
      id: vanId,
      code: `VAN-${String(idx + 1).padStart(2, '0')}`,
      name: `${name} — Mobile Toolkit`,
      type: 'Technician Van',
      branchId: branch.id,
      technicianId: id,
    });
    return {
      id,
      techCode: `TECH-${String(idx + 1).padStart(3, '0')}`,
      name: `${name} — Demo`,
      phone: `+91 98400 ${String(10100 + idx).padStart(5, '0')}`,
      branchId: branch.id,
      zoneIds: idx === 0 ? bZones.map((z) => z.id) : [bZones[idx % bZones.length].id, bZones[(idx + 1) % bZones.length].id],
      skills: skillSets[idx % skillSets.length],
      qualificationNote: 'Fictional demonstration qualification profile (no real certification implied)',
      experienceYears: 3 + (idx % 8),
      workingStart: '09:00',
      workingEnd: '19:00',
      maxDailyHours: 8,
      vanStockLocationId: vanId,
      compensationType: idx % 3 === 0 ? 'Fixed Monthly' : idx % 3 === 1 ? 'Per Completed Job' : 'Per Recorded Hour',
      compensationRate: idx % 3 === 0 ? 22000 : idx % 3 === 1 ? 350 : 250,
      availabilityStatus: idx === 16 ? 'On Leave' : idx === 17 ? 'Training' : 'Available',
      active: true,
    };
  });

  const availabilityExceptions: AvailabilityException[] = [
    { id: 'exc-1', technicianId: 'tech-17', date: fmtDate(today), type: 'Leave', notes: 'Approved personal leave (Demo)' },
    { id: 'exc-2', technicianId: 'tech-18', date: fmtDate(today), type: 'Training', notes: 'Internal product orientation (Demo)' },
    { id: 'exc-3', technicianId: 'tech-5', date: fmtDate(addDays(today, 2)), type: 'Leave', notes: 'Scheduled day off (Demo)' },
  ];

  const equipmentBrands: EquipmentBrand[] = BRAND_NAMES.map((name, i) => ({
    id: `brd-${i + 1}`,
    name,
    originNote: 'Equipment identification only — independent demo service',
    active: true,
  }));

  const equipmentModels: EquipmentModel[] = [];
  let mIdx = 1;
  for (const brd of equipmentBrands) {
    for (let j = 0; j < 3; j++) {
      const cat = EQ_CATEGORIES[(mIdx + j) % EQ_CATEGORIES.length];
      equipmentModels.push({
        id: `mod-${mIdx}`,
        brandId: brd.id,
        modelRef: `${brd.name.slice(0, 3).toUpperCase()}-${15 + j * 5}X-${100 + mIdx}`,
        category: cat,
        coolingCapacity: j === 0 ? '1.5 Ton' : j === 1 ? '1.0 Ton' : '2.0 Ton',
        inverterType: j % 2 === 0 ? 'Inverter' : 'Non-Inverter',
        refrigerantDescriptor: 'Illustrative descriptor only',
        defaultWarrantyMonths: 12,
        active: true,
      });
      mIdx++;
    }
  }

  const serviceCategories: ServiceCategory[] = [
    { id: 'svc-1', code: 'GEN', name: 'General AC Service', group: 'Maintenance', standardDurationMinutes: 60, defaultCharge: 550, requiredSkill: 'General AC Service', amcEligible: true, active: true },
    { id: 'svc-2', code: 'PM', name: 'Preventive Maintenance', group: 'AMC', standardDurationMinutes: 60, defaultCharge: 500, requiredSkill: 'Preventive Maintenance', amcEligible: true, active: true },
    { id: 'svc-3', code: 'DEEP', name: 'AC Deep Cleaning Coordination', group: 'Maintenance', standardDurationMinutes: 90, defaultCharge: 899, requiredSkill: 'Split AC Maintenance', amcEligible: true, active: true },
    { id: 'svc-4', code: 'BRK', name: 'Breakdown Inspection', group: 'Inspection', standardDurationMinutes: 60, defaultCharge: 600, requiredSkill: 'Breakdown Inspection', amcEligible: true, active: true },
    { id: 'svc-5', code: 'COOL', name: 'Cooling Complaint Inspection', group: 'Repair', standardDurationMinutes: 60, defaultCharge: 600, requiredSkill: 'Inverter Equipment Service', amcEligible: true, active: true },
    { id: 'svc-6', code: 'LEAK', name: 'Water Leakage Inspection', group: 'Repair', standardDurationMinutes: 60, defaultCharge: 550, requiredSkill: 'Water Leakage Inspection', amcEligible: true, active: true },
    { id: 'svc-7', code: 'NOISE', name: 'Noise Complaint Inspection', group: 'Inspection', standardDurationMinutes: 60, defaultCharge: 500, requiredSkill: 'Split AC Maintenance', amcEligible: true, active: true },
    { id: 'svc-8', code: 'ELEC', name: 'Electrical Concern Assessment', group: 'Inspection', standardDurationMinutes: 60, defaultCharge: 700, requiredSkill: 'Breakdown Inspection', amcEligible: false, active: true },
    { id: 'svc-9', code: 'INST', name: 'AC Installation', group: 'Installation', standardDurationMinutes: 150, defaultCharge: 1800, requiredSkill: 'Installation Coordination', amcEligible: false, active: true },
    { id: 'svc-10', code: 'UNINST', name: 'AC Uninstallation', group: 'Installation', standardDurationMinutes: 90, defaultCharge: 900, requiredSkill: 'Installation Coordination', amcEligible: false, active: true },
    { id: 'svc-11', code: 'RELOC', name: 'AC Relocation', group: 'Installation', standardDurationMinutes: 180, defaultCharge: 2400, requiredSkill: 'Installation Coordination', amcEligible: false, active: true },
    { id: 'svc-12', code: 'CHVAC', name: 'Commercial HVAC Maintenance', group: 'AMC', standardDurationMinutes: 120, defaultCharge: 1600, requiredSkill: 'Commercial HVAC Maintenance', amcEligible: true, active: true },
  ];

  // Customers (150 total, including Priya S. fixture)
  const customers: Customer[] = [];
  const customerLocations: CustomerLocation[] = [];

  customers.push({
    id: 'cust-priya',
    code: 'LEO-CUST-0001',
    name: 'Priya S. — Fictional',
    category: 'Residential Customer',
    phone: '+91 90001 00042',
    email: 'priya.demo@example.invalid',
    billingAddress: '18 Gandhiji Road, Erode — Demo Placeholder',
    city: 'Erode',
    branchId: 'br-erode',
    preferredContact: 'Phone',
    creditTermsDays: 0,
    notes: 'Mandatory deterministic demonstration fixture customer.',
    active: true,
    createdAt: fmtDate(subDays(today, 220)),
  });

  customerLocations.push({
    id: 'cloc-priya',
    code: 'LOC-0001',
    customerId: 'cust-priya',
    siteName: 'Erode Residence — Demo',
    address: '18 Gandhiji Road, Erode — Demo Placeholder',
    city: 'Erode',
    zoneId: 'zn-erd-1',
    branchId: 'br-erode',
    contactPerson: 'Priya S.',
    contactPhone: '+91 90001 00042',
    propertyCategory: 'Residential',
    preferredHours: '10:00 – 17:00',
    accessNotes: 'Demo residence location record.',
    active: true,
  });

  for (let i = 2; i <= 120; i++) {
    const isCorp = i % 5 === 0;
    const branch = branches[(i - 1) % branches.length];
    const bZones = serviceZones.filter((z) => z.branchId === branch.id);
    const id = `cust-${i}`;
    const name = isCorp
      ? COMPANY_NAMES[i % COMPANY_NAMES.length].replace('— Demo', `${i} — Demo`)
      : `${pick(FIRST_NAMES, rand)} ${pick(LAST_INIT, rand)} — Demo`;
    customers.push({
      id,
      code: `LEO-CUST-${String(i).padStart(4, '0')}`,
      name,
      companyName: isCorp ? name : undefined,
      category: isCorp ? pick(CUST_CATEGORIES.slice(2), rand) : pick(CUST_CATEGORIES.slice(0, 2), rand),
      phone: `+91 9${String(1000 + i).padStart(4, '0')} ${String(10000 + ((i * 37) % 89999)).padStart(5, '0')}`,
      email: `customer${i}@example.invalid`,
      billingAddress: `${10 + (i % 90)} Main Road, ${branch.city} — Demo`,
      city: branch.city,
      branchId: branch.id,
      preferredContact: i % 3 === 0 ? 'Email' : 'Phone',
      creditTermsDays: isCorp ? 15 : 0,
      active: true,
      createdAt: fmtDate(subDays(today, 30 + (i % 180))),
    });

    const locCount = isCorp ? 2 : 1;
    for (let l = 0; l < locCount; l++) {
      customerLocations.push({
        id: `cloc-${i}-${l + 1}`,
        code: `LOC-${String(customerLocations.length + 1).padStart(4, '0')}`,
        customerId: id,
        siteName: isCorp ? (l === 0 ? 'Main Office — Demo' : 'Annexe Facility — Demo') : 'Main Residence — Demo',
        address: `${12 + l * 4} Cross Street, ${branch.city} — Demo`,
        city: branch.city,
        zoneId: bZones[(i + l) % bZones.length].id,
        branchId: branch.id,
        contactPerson: name.split(' —')[0],
        contactPhone: `+91 9${String(1000 + i).padStart(4, '0')} 55${String(i).padStart(3, '0')}`,
        propertyCategory: isCorp ? 'Commercial' : 'Residential',
        preferredHours: '09:30 – 18:00',
        active: true,
      });
    }
  }

  // Equipment (240+ assets, including exact LEO-AC-0042)
  const equipment: EquipmentAsset[] = [];

  equipment.push({
    id: 'eq-42',
    equipmentId: 'LEO-AC-0042',
    customerId: 'cust-priya',
    locationId: 'cloc-priya',
    branchId: 'br-erode',
    category: 'Inverter Split AC',
    brandId: 'brd-1',
    modelId: 'mod-1',
    brandName: 'Daikin',
    modelRef: 'DAI-15X-101',
    serialRef: 'DEMO-SN-0042-ERD',
    indoorUnitRef: 'IDU-0042-DEMO',
    outdoorUnitRef: 'ODU-0042-DEMO',
    coolingCapacity: '1.5 Ton',
    installationDate: fmtDate(subDays(today, 420)),
    roomArea: 'Master Bedroom',
    warrantyStatus: 'Expired',
    amcStatus: 'Active',
    activeAmcContractId: 'amc-1',
    lastServiceDate: fmtDate(subDays(today, 90)),
    nextPlannedService: fmtDate(addDays(today, 30)),
    status: 'Under Service',
    notes: 'Mandatory deterministic demonstration equipment fixture.',
  });

  for (let i = 1; i <= 240; i++) {
    if (i === 42) continue;
    const cust = customers[i % customers.length];
    const loc = customerLocations.find((l) => l.customerId === cust.id) || customerLocations[0];
    const mod = equipmentModels[i % equipmentModels.length];
    const brd = equipmentBrands.find((b) => b.id === mod.brandId) || equipmentBrands[0];
    const installDaysAgo = 90 + ((i * 17) % 1000);
    equipment.push({
      id: `eq-${i}`,
      equipmentId: `LEO-AC-${String(i).padStart(4, '0')}`,
      customerId: cust.id,
      locationId: loc.id,
      branchId: cust.branchId,
      category: mod.category,
      brandId: brd.id,
      modelId: mod.id,
      brandName: brd.name,
      modelRef: mod.modelRef,
      serialRef: `DEMO-SN-${String(i).padStart(4, '0')}`,
      indoorUnitRef: `IDU-${String(i).padStart(4, '0')}`,
      outdoorUnitRef: `ODU-${String(i).padStart(4, '0')}`,
      coolingCapacity: mod.coolingCapacity,
      installationDate: fmtDate(subDays(today, installDaysAgo)),
      roomArea: i % 3 === 0 ? 'Conference Room' : i % 2 === 0 ? 'Living Room' : 'Bedroom 1',
      warrantyStatus: installDaysAgo < 330 ? 'Active' : installDaysAgo < 370 ? 'Expiring Soon' : 'Expired',
      amcStatus: 'Not Covered',
      lastServiceDate: fmtDate(subDays(today, 20 + (i % 110))),
      nextPlannedService: fmtDate(addDays(today, 15 + (i % 90))),
      status: 'Active',
    });
  }

  // AMC Plans
  const amcPlans: AMCPlan[] = [
    {
      id: 'plan-basic',
      code: 'CARE-BASIC',
      name: 'Care Basic',
      planType: 'Preventive Maintenance Plan',
      durationMonths: 12,
      preventiveVisitsPerUnit: 2,
      breakdownVisitsIncluded: 1,
      labourCovered: false,
      partsCovered: false,
      frequency: 'Half-Yearly',
      annualFeePerUnit: 2499,
      exclusions: 'Spare parts, major overhaul, electrical supply modifications (Illustrative)',
      eligibleCategories: ['Split AC', 'Window AC', 'Inverter Split AC'],
      active: true,
    },
    {
      id: 'plan-plus',
      code: 'CARE-PLUS',
      name: 'Care Plus',
      planType: 'Basic Labour Coverage Plan',
      durationMonths: 12,
      preventiveVisitsPerUnit: 4,
      breakdownVisitsIncluded: 3,
      labourCovered: true,
      partsCovered: false,
      frequency: 'Quarterly',
      annualFeePerUnit: 4499,
      exclusions: 'Replacement spare parts are chargeable unless separately approved (Illustrative)',
      eligibleCategories: ['Split AC', 'Window AC', 'Inverter Split AC', 'Cassette AC'],
      active: true,
    },
    {
      id: 'plan-comp',
      code: 'CARE-COMP',
      name: 'Care Comprehensive (Demo)',
      planType: 'Comprehensive Maintenance Demonstration Plan',
      durationMonths: 12,
      preventiveVisitsPerUnit: 4,
      breakdownVisitsIncluded: 6,
      labourCovered: true,
      partsCovered: true,
      frequency: 'Quarterly',
      annualFeePerUnit: 7999,
      exclusions: 'Physical damage, external power surges (Illustrative only)',
      eligibleCategories: ['Split AC', 'Inverter Split AC', 'Cassette AC', 'Floor-Standing AC'],
      active: true,
    },
    {
      id: 'plan-comm',
      code: 'COMM-CARE',
      name: 'Commercial Care',
      planType: 'Commercial Multi-Unit Plan',
      durationMonths: 12,
      preventiveVisitsPerUnit: 4,
      breakdownVisitsIncluded: 8,
      labourCovered: true,
      partsCovered: false,
      frequency: 'Quarterly',
      annualFeePerUnit: 5800,
      exclusions: 'Specialist lifting equipment and excluded consumables (Illustrative)',
      eligibleCategories: ['Cassette AC', 'Ducted AC', 'Multi-Split System', 'Commercial HVAC Unit'],
      active: true,
    },
    {
      id: 'plan-corp',
      code: 'CORP-FLEX',
      name: 'Corporate Flex Care',
      planType: 'Custom Corporate Maintenance Plan',
      durationMonths: 12,
      preventiveVisitsPerUnit: 6,
      breakdownVisitsIncluded: 10,
      labourCovered: true,
      partsCovered: false,
      frequency: 'Every Two Months',
      annualFeePerUnit: 6500,
      exclusions: 'Custom terms per accepted quotation snapshot',
      eligibleCategories: EQ_CATEGORIES,
      active: true,
    },
  ];

  // AMC Contracts & Equipment-level Maintenance Obligations
  const amcContracts: AMCContract[] = [];
  const amcObligations: AMCMaintenanceObligation[] = [];
  const amcQuotations: AMCQuotation[] = [];
  const amcRenewals: AMCRenewal[] = [];

  // Contract 1: Priya S. fixture (Care Plus — labour covered, parts chargeable => Partial Coverage!)
  const priyaContract: AMCContract = {
    id: 'amc-1',
    contractNo: 'LEO-AMC-0001',
    customerId: 'cust-priya',
    branchId: 'br-erode',
    planId: 'plan-plus',
    planNameSnapshot: 'Care Plus',
    startDate: fmtDate(subDays(today, 180)),
    endDate: fmtDate(addDays(today, 185)),
    frequency: 'Quarterly',
    preventiveVisitsPerUnit: 4,
    labourCovered: true,
    partsCovered: false,
    exclusionsSnapshot: 'Replacement spare parts are chargeable unless separately approved (Illustrative)',
    contractValue: 4499,
    invoicedAmount: 4499,
    collectedAmount: 4499,
    billingSchedule: 'Full Contract',
    accountManager: 'Anitha Velu — Demo',
    status: 'Active',
    coveredEquipmentIds: ['eq-42'],
    notes: 'Covers LEO-AC-0042 for labour; spare parts chargeable.',
    createdAt: fmtDate(subDays(today, 180)),
  };
  amcContracts.push(priyaContract);

  let oblSeq = 1;
  for (let c = 2; c <= 52; c++) {
    const cust = customers[c % customers.length];
    const custEqs = equipment.filter((e) => e.customerId === cust.id && e.amcStatus === 'Not Covered');
    if (custEqs.length === 0) continue;
    const plan = amcPlans[c % amcPlans.length];
    const selectedEqs = custEqs.slice(0, cust.companyName ? Math.min(4, custEqs.length) : 1);
    const contractId = `amc-${c}`;
    const startOffset = c % 6 === 0 ? -345 : c % 5 === 0 ? -315 : -120 - (c % 90);
    const startDate = addDays(today, startOffset);
    const endDate = addDays(startDate, 365);
    const daysLeft = Math.round((endDate.getTime() - today.getTime()) / 86400000);
    const status: AMCContract['status'] =
      daysLeft < 0 ? 'Expired' : daysLeft <= 45 ? 'Expiring Soon' : 'Active';
    const contractValue = plan.annualFeePerUnit * selectedEqs.length;

    const contract: AMCContract = {
      id: contractId,
      contractNo: `LEO-AMC-${String(c).padStart(4, '0')}`,
      customerId: cust.id,
      branchId: cust.branchId,
      planId: plan.id,
      planNameSnapshot: plan.name,
      startDate: fmtDate(startDate),
      endDate: fmtDate(endDate),
      frequency: plan.frequency,
      preventiveVisitsPerUnit: plan.preventiveVisitsPerUnit,
      labourCovered: plan.labourCovered,
      partsCovered: plan.partsCovered,
      exclusionsSnapshot: plan.exclusions,
      contractValue,
      invoicedAmount: contractValue,
      collectedAmount: c % 4 === 0 ? Math.round(contractValue * 0.5) : contractValue,
      billingSchedule: cust.companyName ? 'Quarterly' : 'Full Contract',
      accountManager: 'Anitha Velu — Demo',
      status,
      coveredEquipmentIds: selectedEqs.map((e) => e.id),
      createdAt: fmtDate(startDate),
    };
    amcContracts.push(contract);

    for (const eq of selectedEqs) {
      eq.amcStatus = status === 'Expired' ? 'Expired' : status === 'Expiring Soon' ? 'Expiring Soon' : 'Active';
      eq.activeAmcContractId = contractId;

      for (let v = 1; v <= plan.preventiveVisitsPerUnit; v++) {
        const planned = addDays(startDate, Math.round(((v - 0.5) * 365) / plan.preventiveVisitsPerUnit));
        const isPast = planned < today;
        amcObligations.push({
          id: `obl-${oblSeq}`,
          visitRef: `AMC-V-${String(oblSeq).padStart(4, '0')}`,
          contractId,
          customerId: cust.id,
          locationId: eq.locationId,
          equipmentId: eq.id,
          branchId: cust.branchId,
          periodLabel: `Visit ${v} of ${plan.preventiveVisitsPerUnit}`,
          plannedDate: fmtDate(planned),
          completedDate: isPast && v <= 2 ? fmtDate(planned) : undefined,
          entitlementConsumed: isPast && v <= 2,
          status: isPast && v <= 2 ? 'Completed' : isPast ? 'Missed' : v === 3 ? 'Scheduling Pending' : 'Upcoming',
        });
        oblSeq++;
      }
    }

    if (status === 'Expiring Soon' || status === 'Expired') {
      amcRenewals.push({
        id: `ren-${c}`,
        contractId,
        customerId: cust.id,
        branchId: cust.branchId,
        currentPlanName: plan.name,
        proposedPlanId: plan.id,
        proposedPrice: Math.round(contractValue * 1.05),
        expiryDate: contract.endDate,
        followUpDate: fmtDate(addDays(today, (c % 10) + 1)),
        assignedExecutive: 'Anitha Velu — Demo',
        status: c % 3 === 0 ? 'Quotation Prepared' : 'Contact Required',
      });
    }

    if (c <= 30) {
      amcQuotations.push({
        id: `aq-${c}`,
        quotationNo: `LEO-AMQ-${String(c).padStart(4, '0')}`,
        customerId: cust.id,
        branchId: cust.branchId,
        planId: plan.id,
        equipmentIds: selectedEqs.map((e) => e.id),
        unitCount: selectedEqs.length,
        durationMonths: 12,
        subtotal: contractValue,
        discount: 0,
        taxAmount: Math.round(contractValue * 0.18),
        totalValue: Math.round(contractValue * 1.18),
        validityDate: fmtDate(addDays(today, 30)),
        status: c % 3 === 0 ? 'Issued' : c % 2 === 0 ? 'Accepted' : 'Converted to Contract',
        createdAt: fmtDate(subDays(today, c * 2)),
      });
    }
  }

  // Priya's obligations
  for (let v = 1; v <= 4; v++) {
    const planned = addDays(subDays(today, 180), v * 85 - 45);
    const done = v <= 2;
    amcObligations.push({
      id: `obl-priya-${v}`,
      visitRef: `AMC-V-${String(oblSeq++).padStart(4, '0')}`,
      contractId: 'amc-1',
      customerId: 'cust-priya',
      locationId: 'cloc-priya',
      equipmentId: 'eq-42',
      branchId: 'br-erode',
      periodLabel: `Visit ${v} of 4`,
      plannedDate: fmtDate(planned),
      completedDate: done ? fmtDate(planned) : undefined,
      entitlementConsumed: done,
      status: done ? 'Completed' : v === 3 ? 'Scheduling Pending' : 'Upcoming',
    });
  }

  // Enquiries
  const enquiries: CustomerEnquiry[] = [];
  const enqSources: CustomerEnquiry['source'][] = [
    'Telephone Enquiry', 'Website Enquiry', 'Walk-in', 'Customer Referral',
    'Existing AMC Customer', 'Corporate Enquiry', 'Social Media Campaign',
  ];
  const enqStatuses: CustomerEnquiry['status'][] = [
    'New', 'Contacted', 'Service Details Collected', 'Appointment Pending',
    'Quotation Required', 'Converted', 'Closed',
  ];
  for (let i = 1; i <= 60; i++) {
    const branch = branches[i % branches.length];
    enquiries.push({
      id: `enq-${i}`,
      enquiryNo: `LEO-ENQ-${String(i).padStart(4, '0')}`,
      customerName: `${pick(FIRST_NAMES, rand)} ${pick(LAST_INIT, rand)} — Demo`,
      phone: `+91 97800 ${String(10000 + i).padStart(5, '0')}`,
      email: `enq${i}@example.invalid`,
      city: branch.city,
      branchId: branch.id,
      customerType: i % 4 === 0 ? 'Office Customer' : 'Residential Customer',
      enquiryDate: fmtDate(subDays(today, i % 45)),
      interestedService: pick(serviceCategories, rand).name,
      equipmentCategory: pick(EQ_CATEGORIES.slice(0, 4), rand),
      brandName: pick(BRAND_NAMES, rand),
      unitCount: i % 4 === 0 ? 4 : 1,
      reportedIssue: pick(COMPLAINTS, rand),
      preferredDate: fmtDate(addDays(today, (i % 7) + 1)),
      preferredWindow: i % 2 === 0 ? '10:00 – 13:00' : '14:00 – 17:00',
      source: pick(enqSources, rand),
      assignedToName: 'Divya Bharathi — Demo',
      followUpDate: fmtDate(addDays(today, i % 5)),
      status: enqStatuses[i % enqStatuses.length],
    });
  }

  // Service Tickets (200+, including exact LEO-SVC-0128 fixture)
  const serviceTickets: ServiceTicket[] = [];
  const appointments: ServiceAppointment[] = [];
  const jobCards: ServiceJobCard[] = [];
  const inspections: InspectionRecord[] = [];
  const repairEstimates: RepairEstimate[] = [];
  const safetyEscalations: SafetyEscalation[] = [];
  const invoices: ServiceInvoice[] = [];
  const payments: PaymentRecord[] = [];

  // Mandatory fixture ticket: LEO-SVC-0128
  const priyaTicket: ServiceTicket = {
    id: 'tkt-128',
    ticketNo: 'LEO-SVC-0128',
    customerId: 'cust-priya',
    locationId: 'cloc-priya',
    equipmentId: 'eq-42',
    branchId: 'br-erode',
    zoneId: 'zn-erd-1',
    serviceCategoryId: 'svc-4',
    serviceCategoryName: 'Breakdown Inspection',
    complaintCategory: 'Cooling Concern',
    complaintDetails: 'Reduced Cooling reported in Master Bedroom unit LEO-AC-0042.',
    priority: 'Priority',
    status: 'Awaiting Parts',
    assignedTechnicianId: 'tech-1',
    scheduledDate: fmtDate(today),
    scheduledStart: '10:00',
    scheduledEnd: '11:00',
    amcCoverageStatus: 'Partially Covered',
    amcContractId: 'amc-1',
    warrantyEligible: false,
    approvedLabourCharge: 600,
    approvedPartsCharge: 450,
    amcLabourAdjustment: 600,
    estimatedTotal: 450,
    createdAt: subDays(today, 1).toISOString(),
    updatedAt: today.toISOString(),
    slaTargetHours: 24,
    notes: 'Fixture: Labour ₹600 covered by Care Plus AMC; Spare Part ₹450 payable before demo taxes.',
  };
  serviceTickets.push(priyaTicket);

  appointments.push({
    id: 'apt-128',
    appointmentNo: 'LEO-APT-0128',
    ticketId: 'tkt-128',
    customerId: 'cust-priya',
    locationId: 'cloc-priya',
    equipmentId: 'eq-42',
    branchId: 'br-erode',
    zoneId: 'zn-erd-1',
    technicianId: 'tech-1',
    serviceCategoryName: 'Breakdown Inspection',
    date: fmtDate(today),
    startTime: '10:00',
    endTime: '11:00',
    travelBufferMinutes: 15,
    status: 'In Progress',
  });

  jobCards.push({
    id: 'jc-128',
    jobCardNo: 'LEO-JC-0128',
    ticketId: 'tkt-128',
    customerId: 'cust-priya',
    locationId: 'cloc-priya',
    equipmentId: 'eq-42',
    branchId: 'br-erode',
    technicianId: 'tech-1',
    serviceCategoryName: 'Breakdown Inspection',
    status: 'Awaiting Parts',
    reportedProblem: 'Reduced Cooling',
    recordedObservations: 'Fictional demo observation: Indoor filter dusty, capacitor replacement part requested for review.',
    approvedScope: 'Breakdown inspection and approved spare part replacement pending part allocation.',
    actualLabourHours: 1.0,
    scheduledStart: `${fmtDate(today)}T10:00:00`,
    recordedArrival: `${fmtDate(today)}T10:08:00`,
    checklistCompleted: false,
    checklistItems: [
      { label: 'Original complaint reviewed', checked: true },
      { label: 'Approved work scope reviewed', checked: true },
      { label: 'Consumed parts recorded', checked: false },
      { label: 'Customer handover information prepared', checked: false },
    ],
    createdAt: subDays(today, 1).toISOString(),
  });

  repairEstimates.push({
    id: 'est-128',
    estimateNo: 'LEO-EST-0128',
    ticketId: 'tkt-128',
    customerId: 'cust-priya',
    equipmentId: 'eq-42',
    branchId: 'br-erode',
    revision: 1,
    lineItems: [
      { id: 'li-1', type: 'Labour', description: 'Breakdown Inspection & Service Labour', qty: 1, unitPrice: 600, amcCovered: true, total: 600 },
      { id: 'li-2', type: 'Spare Part', partId: 'prt-1', description: 'Replacement Dual Run Capacitor (Demo)', qty: 1, unitPrice: 450, amcCovered: false, total: 450 },
    ],
    subtotal: 1050,
    discount: 0,
    amcAdjustment: 600,
    warrantyAdjustment: 0,
    taxRate: 18,
    taxAmount: 81,
    estimatedTotal: 531,
    validityDate: fmtDate(addDays(today, 15)),
    status: 'Approved',
    approvedAt: today.toISOString(),
    approvedBy: 'Priya S. (Demo local approval)',
    notes: 'Subtotal payable before demo taxes: ₹450.',
    createdAt: today.toISOString(),
  });

  const ticketStatuses: TicketStatus[] = [
    'New', 'Awaiting Scheduling', 'Technician Assigned', 'Scheduled',
    'Inspection In Progress', 'Estimate Pending', 'Awaiting Approval',
    'Awaiting Parts', 'Service In Progress', 'Quality Review', 'Completed',
  ];
  const priorities: TicketPriority[] = ['Standard', 'Priority', 'Urgent Review'];
  const slotHours = ['09:00', '11:00', '13:30', '15:30', '17:00'];

  // Track slots per tech/date to prevent overlaps
  const occupiedSlots = new Set<string>(['tech-1|' + fmtDate(today) + '|10:00']);

  for (let i = 1; i <= 180; i++) {
    if (i === 128) continue;
    const eq = equipment[i % equipment.length];
    const cust = customers.find((c) => c.id === eq.customerId) || customers[0];
    const loc = customerLocations.find((l) => l.id === eq.locationId) || customerLocations[0];
    const svc = serviceCategories[i % serviceCategories.length];
    const status = i > 70 ? 'Completed' : ticketStatuses[i % ticketStatuses.length];
    const daysOffset = status === 'Completed' ? -(i % 95) - 1 : i % 6;
    const svcDate = fmtDate(addDays(today, daysOffset));

    const branchTechs = technicians.filter((t) => t.branchId === eq.branchId && t.availabilityStatus === 'Available');
    const tech = status === 'New' || status === 'Awaiting Scheduling' ? undefined : branchTechs[i % branchTechs.length];
    let startTime: string | undefined;
    let endTime: string | undefined;

    if (tech) {
      for (const slot of slotHours) {
        const key = `${tech.id}|${svcDate}|${slot}`;
        if (!occupiedSlots.has(key)) {
          occupiedSlots.add(key);
          startTime = slot;
          const [h, m] = slot.split(':').map(Number);
          endTime = `${String(h + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
          break;
        }
      }
      if (!startTime) {
        startTime = '11:00';
        endTime = '12:00';
      }
    }

    const amcCovered = eq.amcStatus === 'Active' || eq.amcStatus === 'Expiring Soon';
    const labour = svc.defaultCharge;
    const parts = status === 'Completed' && i % 3 === 0 ? 450 + (i % 5) * 200 : 0;
    const amcAdj = amcCovered ? labour : 0;
    const netSub = Math.max(0, labour + parts - amcAdj);

    const ticketId = `tkt-${i}`;
    const isSafety = i === 15 || i === 38;
    serviceTickets.push({
      id: ticketId,
      ticketNo: `LEO-SVC-${String(i).padStart(4, '0')}`,
      customerId: cust.id,
      locationId: loc.id,
      equipmentId: eq.id,
      branchId: eq.branchId,
      zoneId: loc.zoneId,
      serviceCategoryId: svc.id,
      serviceCategoryName: svc.name,
      complaintCategory: isSafety ? 'Electrical Concern' : COMPLAINTS[i % COMPLAINTS.length],
      complaintDetails: isSafety
        ? 'Reported intermittent burning smell / electrical concern — safety review required.'
        : `Reported ${COMPLAINTS[i % COMPLAINTS.length].toLowerCase()} on ${eq.brandName} ${eq.category}.`,
      priority: isSafety ? 'Urgent Review' : priorities[i % priorities.length],
      status: isSafety ? 'Safety Review Required' : status,
      assignedTechnicianId: tech?.id,
      scheduledDate: tech ? svcDate : undefined,
      scheduledStart: startTime,
      scheduledEnd: endTime,
      amcCoverageStatus: amcCovered ? (parts > 0 ? 'Partially Covered' : 'Fully Covered') : 'Not Covered',
      amcContractId: eq.activeAmcContractId,
      warrantyEligible: eq.warrantyStatus === 'Active',
      approvedLabourCharge: labour,
      approvedPartsCharge: parts,
      amcLabourAdjustment: amcAdj,
      estimatedTotal: netSub,
      safetyEscalationActive: isSafety,
      createdAt: addDays(today, Math.min(daysOffset, -1)).toISOString(),
      updatedAt: today.toISOString(),
      completedAt: status === 'Completed' ? addDays(today, daysOffset).toISOString() : undefined,
      slaTargetHours: 24,
    });

    if (isSafety && tech) {
      safetyEscalations.push({
        id: `esc-${i}`,
        escalationNo: `LEO-SAF-${String(i).padStart(3, '0')}`,
        ticketId,
        equipmentId: eq.id,
        branchId: eq.branchId,
        technicianId: tech.id,
        escalationDate: fmtDate(today),
        category: i === 15 ? 'Burning Odour Complaint' : 'Reported Electrical Hazard',
        reason: 'Demonstration stop-work triggered pending manual specialist review workflow.',
        assignedManager: 'Meenakshi R. — Demo',
        status: 'Open — Stop Work',
      });
    }

    if (tech && startTime && endTime) {
      appointments.push({
        id: `apt-${i}`,
        appointmentNo: `LEO-APT-${String(i).padStart(4, '0')}`,
        ticketId,
        customerId: cust.id,
        locationId: loc.id,
        equipmentId: eq.id,
        branchId: eq.branchId,
        zoneId: loc.zoneId,
        technicianId: tech.id,
        serviceCategoryName: svc.name,
        date: svcDate,
        startTime,
        endTime,
        travelBufferMinutes: 20,
        status: status === 'Completed' ? 'Completed' : status === 'Service In Progress' ? 'In Progress' : 'Scheduled',
      });

      jobCards.push({
        id: `jc-${i}`,
        jobCardNo: `LEO-JC-${String(i).padStart(4, '0')}`,
        ticketId,
        customerId: cust.id,
        locationId: loc.id,
        equipmentId: eq.id,
        branchId: eq.branchId,
        technicianId: tech.id,
        serviceCategoryName: svc.name,
        status: status === 'Completed' ? 'Completed' : isSafety ? 'Safety Review Required' : 'Assigned',
        reportedProblem: COMPLAINTS[i % COMPLAINTS.length],
        recordedObservations: 'Demo technician observation recorded for operational preview.',
        approvedScope: svc.name,
        actualLabourHours: Number((1 + (i % 3) * 0.5).toFixed(1)),
        checklistCompleted: status === 'Completed',
        createdAt: addDays(today, daysOffset).toISOString(),
      });
    }

    if (i <= 90 && tech) {
      inspections.push({
        id: `ins-${i}`,
        inspectionNo: `LEO-INS-${String(i).padStart(4, '0')}`,
        ticketId,
        equipmentId: eq.id,
        technicianId: tech.id,
        inspectionDate: svcDate,
        reportedComplaint: COMPLAINTS[i % COMPLAINTS.length],
        conditionObservation: 'Normal visible casing condition (Demo)',
        airflowObservation: i % 3 === 0 ? 'Reduced airflow noted' : 'Adequate airflow observed',
        coolingObservation: i % 2 === 0 ? 'Below typical comfort level' : 'Normal cooling observed',
        noiseObservation: 'Within normal demo observation',
        leakageObservation: i % 5 === 0 ? 'Minor condensation drip observed' : 'None visible',
        filterObservation: i % 2 === 0 ? 'Dust accumulation — cleaning advised' : 'Clean',
        electricalConcernFlag: isSafety,
        refrigerantConcernFlag: i % 19 === 0,
        outcomeCategory: isSafety ? 'Safety Review Required' : parts > 0 ? 'Replacement Part Recommended' : 'Routine Maintenance Required',
        proposedScope: svc.name,
      });
    }

    if (status === 'Completed' && netSub > 0) {
      const invId = `inv-svc-${i}`;
      const taxAmount = Number((netSub * 0.18).toFixed(2));
      const total = Number((netSub + taxAmount).toFixed(2));
      const paid = i % 5 === 0 ? 0 : i % 4 === 0 ? Math.round(total * 0.5) : total;
      const balance = Number((total - paid).toFixed(2));
      invoices.push({
        id: invId,
        invoiceNo: `LEO-INV-${String(i).padStart(4, '0')}`,
        invoiceKind: 'Service',
        customerId: cust.id,
        branchId: eq.branchId,
        ticketId,
        equipmentId: eq.id,
        issueDate: svcDate,
        dueDate: fmtDate(addDays(new Date(svcDate), 15)),
        lines: [
          { description: svc.name, type: 'Labour', qty: 1, unitPrice: labour, total: labour },
          ...(parts > 0 ? [{ description: 'Approved Spare Part (Demo)', type: 'Spare Part' as const, qty: 1, unitPrice: parts, total: parts }] : []),
          ...(amcAdj > 0 ? [{ description: 'AMC Labour Coverage Adjustment', type: 'Adjustment' as const, qty: 1, unitPrice: -amcAdj, total: -amcAdj }] : []),
        ],
        subtotal: labour + parts,
        discount: 0,
        amcAdjustment: amcAdj,
        taxRate: 18,
        taxAmount,
        totalAmount: total,
        paidAmount: paid,
        balanceAmount: balance,
        status: balance <= 0 ? 'Paid' : paid > 0 ? 'Partially Paid' : 'Unpaid',
      });

      if (paid > 0) {
        const methods: PaymentRecord['method'][] = ['UPI', 'Cash', 'Card' as any, 'Bank Transfer', 'Debit Card', 'Credit Card'];
        const method = i % 3 === 0 ? 'UPI' : i % 3 === 1 ? 'Cash' : 'Bank Transfer';
        payments.push({
          id: `pay-svc-${i}`,
          receiptNo: `LEO-RCP-${String(payments.length + 1).padStart(4, '0')}`,
          invoiceId: invId,
          customerId: cust.id,
          branchId: eq.branchId,
          invoiceKind: 'Service',
          paymentDate: svcDate,
          amount: paid,
          method,
          referenceNo: `DEMO-${method}-${1000 + i}`,
          receivedBy: 'Lakshmi P. — Demo',
        });
      }
    }
  }

  // AMC Invoices & Payments
  for (const contract of amcContracts.slice(0, 40)) {
    const taxAmount = Number((contract.contractValue * 0.18).toFixed(2));
    const total = Number((contract.contractValue + taxAmount).toFixed(2));
    const paid = contract.collectedAmount >= contract.contractValue ? total : Math.round(total * 0.5);
    const balance = Number((total - paid).toFixed(2));
    const invId = `inv-${contract.id}`;
    invoices.push({
      id: invId,
      invoiceNo: `LEO-AMCI-${contract.contractNo.slice(-4)}`,
      invoiceKind: 'AMC',
      customerId: contract.customerId,
      branchId: contract.branchId,
      amcContractId: contract.id,
      billingPeriod: `${contract.startDate} to ${contract.endDate}`,
      issueDate: contract.startDate,
      dueDate: fmtDate(addDays(new Date(contract.startDate), 15)),
      lines: [
        {
          description: `${contract.planNameSnapshot} (${contract.coveredEquipmentIds.length} AC unit${contract.coveredEquipmentIds.length > 1 ? 's' : ''})`,
          type: 'AMC Contract',
          qty: contract.coveredEquipmentIds.length,
          unitPrice: Math.round(contract.contractValue / contract.coveredEquipmentIds.length),
          total: contract.contractValue,
        },
      ],
      subtotal: contract.contractValue,
      discount: 0,
      amcAdjustment: 0,
      taxRate: 18,
      taxAmount,
      totalAmount: total,
      paidAmount: paid,
      balanceAmount: balance,
      status: balance <= 0 ? 'Paid' : 'Partially Paid',
    });

    payments.push({
      id: `pay-${contract.id}`,
      receiptNo: `LEO-RCP-${String(payments.length + 1).padStart(4, '0')}`,
      invoiceId: invId,
      customerId: contract.customerId,
      branchId: contract.branchId,
      invoiceKind: 'AMC',
      paymentDate: contract.startDate,
      amount: paid,
      method: 'Bank Transfer',
      referenceNo: `DEMO-AMC-${contract.contractNo}`,
      receivedBy: 'Lakshmi P. — Demo',
    });
  }

  // Suppliers
  const suppliers: Supplier[] = [
    'Southern Cooling Components — Demo', 'Kongu HVAC Spares — Demo', 'Apex Airtech Parts — Demo',
    'Tamil Nadu Thermal Supplies — Demo', 'Kovai Electricals & Motors — Demo', 'Salem Refrigeration House — Demo',
    'Cauvery AC Accessories — Demo', 'Tiruppur Climate Logistics — Demo',
  ].map((name, i) => ({
    id: `sup-${i + 1}`,
    code: `SUP-${String(i + 1).padStart(3, '0')}`,
    name,
    city: branches[i % branches.length].city,
    contactName: `${FIRST_NAMES[i]} K.`,
    phone: `+91 94430 ${String(20000 + i).padStart(5, '0')}`,
    email: `supplier${i + 1}@example.invalid`,
    partCategories: i % 2 === 0 ? 'Capacitors, Filters, Sensors' : 'Fan Motors, Control Boards, Remotes',
    paymentTermsDays: 30,
    leadTimeDays: 2 + (i % 5),
    outstandingBalance: i % 3 === 0 ? 18500 + i * 2500 : 0,
    active: true,
  }));

  // Spare Parts Catalogue & Stock Balances
  const partDefs: Array<[string, SparePart['category'], string, number, number, number]> = [
    ['Dual Run Capacitor 45/5 µF (Demo)', 'Capacitors', 'pcs', 280, 450, 12],
    ['Single Run Capacitor 36 µF (Demo)', 'Capacitors', 'pcs', 190, 340, 10],
    ['Indoor Air Filter Mesh — Split', 'Filters', 'set', 120, 260, 20],
    ['Carbon Deodorising Filter Strip', 'Filters', 'pcs', 95, 210, 15],
    ['Universal AC Remote Control', 'Remote Controls', 'pcs', 220, 420, 15],
    ['OEM-Style Split Remote (Demo)', 'Remote Controls', 'pcs', 350, 620, 8],
    ['Indoor Blower Fan Motor', 'Fan Motors', 'pcs', 1450, 2200, 6],
    ['Outdoor Condenser Fan Motor', 'Fan Motors', 'pcs', 1680, 2600, 5],
    ['Temperature Sensor Probe (NTC)', 'Sensors', 'pcs', 160, 320, 12],
    ['Room Air Sensor Assembly', 'Sensors', 'pcs', 240, 480, 10],
    ['Drain Hose Pipe (Flexible 2m)', 'Drain Accessories', 'pcs', 85, 190, 25],
    ['Drain Tray Assembly — Split', 'Drain Accessories', 'pcs', 390, 680, 6],
    ['Universal Split Mounting Bracket', 'Mounting Accessories', 'pair', 340, 600, 12],
    ['Foam Pipe Insulation Sleeve', 'Insulation Materials', 'mtr', 65, 140, 30],
    ['Swing Louver Motor', 'Fan Motors', 'pcs', 310, 550, 8],
    ['PCB Control Board — Standard', 'Control Boards', 'pcs', 2400, 3600, 4],
    ['Condenser Fan Blade 16"', 'Fan Blades', 'pcs', 420, 720, 6],
    ['Connector Terminal Block', 'Connectors', 'pcs', 70, 150, 20],
    ['Specialised Service Cylinder (Admin Ref)', 'Specialised Materials (Admin)', 'unit', 1800, 2800, 4],
    ['Copper Flare Nut Set', 'Connectors', 'set', 110, 240, 18],
  ];

  const spareParts: SparePart[] = partDefs.map(([name, category, unit, cost, price, reorder], i) => ({
    id: `prt-${i + 1}`,
    partCode: `LEO-PRT-${String(i + 1).padStart(3, '0')}`,
    name,
    category,
    manufacturerRef: `MFG-REF-${100 + i}`,
    compatibleCategories: ['Split AC', 'Inverter Split AC', 'Window AC'],
    unit,
    acquisitionCost: cost,
    sellingPrice: price,
    reorderLevel: reorder,
    supplierId: suppliers[i % suppliers.length].id,
    warrantyMonths: 6,
    active: true,
  }));

  const stockBalances: StockBalance[] = [];
  const stockMovements: StockMovement[] = [];

  for (let i = 0; i < spareParts.length; i++) {
    const p = spareParts[i];
    const centralQty = i === 15 ? 3 : i === 7 ? 4 : 28 + ((i * 7) % 45);
    stockBalances.push({
      id: `loc-central:${p.id}`,
      locationId: 'loc-central',
      partId: p.id,
      physicalQty: centralQty,
      allocatedQty: i === 0 ? 1 : 0,
      damagedQty: 0,
    });
    stockMovements.push({
      id: `mov-rcpt-${i}`,
      refNo: `GRN-${String(i + 1).padStart(4, '0')}`,
      partId: p.id,
      movementType: 'Receipt',
      toLocationId: 'loc-central',
      qty: centralQty + 6,
      unitCost: p.acquisitionCost,
      date: fmtDate(subDays(today, 30 + i)),
      notes: 'Opening purchase receipt (Demo)',
    });

    // Distribute small stock to first 4 technician vans
    for (let v = 1; v <= 4; v++) {
      if ((i + v) % 2 === 0) {
        stockBalances.push({
          id: `van-${v}:${p.id}`,
          locationId: `van-${v}`,
          partId: p.id,
          physicalQty: 2 + (i % 4),
          allocatedQty: 0,
          damagedQty: 0,
        });
      }
    }

    if (i < 10) {
      stockMovements.push({
        id: `mov-con-${i}`,
        refNo: `CON-${String(i + 1).padStart(4, '0')}`,
        partId: p.id,
        movementType: 'Consumption',
        fromLocationId: 'loc-central',
        qty: 2,
        unitCost: p.acquisitionCost,
        ticketId: `tkt-${75 + i}`,
        technicianId: `tech-${(i % 4) + 1}`,
        date: fmtDate(subDays(today, 5 + i)),
        notes: 'Recorded service job part consumption (Demo)',
      });
    }
  }

  // Purchase Orders
  const purchaseOrders: PurchaseOrder[] = [];
  for (let i = 1; i <= 14; i++) {
    const sup = suppliers[i % suppliers.length];
    const part = spareParts[i % spareParts.length];
    const qty = 10 + (i % 10);
    const sub = qty * part.acquisitionCost;
    const tax = Math.round(sub * 0.18);
    purchaseOrders.push({
      id: `po-${i}`,
      poNo: `LEO-PO-${String(i).padStart(4, '0')}`,
      supplierId: sup.id,
      branchId: 'br-erode',
      receivingLocationId: 'loc-central',
      orderDate: fmtDate(subDays(today, i * 3)),
      expectedDate: fmtDate(addDays(today, 4 - (i % 5))),
      items: [{ partId: part.id, partName: part.name, qty, receivedQty: i <= 8 ? qty : 0, unitCost: part.acquisitionCost, total: sub }],
      subtotal: sub,
      taxAmount: tax,
      totalAmount: sub + tax,
      status: i <= 8 ? 'Fully Received' : i <= 11 ? 'Issued Locally' : 'Approved',
    });
  }

  // Installations
  const installations: InstallationRequest[] = [];
  const instStatuses: InstallationRequest['status'][] = [
    'New Request', 'Survey Scheduled', 'Survey Completed', 'Quotation Prepared',
    'Approved', 'Installation Scheduled', 'Completed',
  ];
  for (let i = 1; i <= 18; i++) {
    const cust = customers[(i * 3) % customers.length];
    const loc = customerLocations.find((l) => l.customerId === cust.id) || customerLocations[0];
    installations.push({
      id: `inst-${i}`,
      requestNo: `LEO-INST-${String(i).padStart(4, '0')}`,
      customerId: cust.id,
      locationId: loc.id,
      branchId: cust.branchId,
      category: i % 3 === 0 ? 'Cassette AC' : 'Inverter Split AC',
      brandName: pick(BRAND_NAMES, rand),
      modelRef: equipmentModels[i % equipmentModels.length].modelRef,
      unitCount: i % 3 === 0 ? 2 : 1,
      requestedDate: fmtDate(addDays(today, (i % 10) - 3)),
      surveyRequired: i % 2 === 0,
      assignedCoordinator: 'Prakash M. — Demo',
      quotedAmount: i % 3 === 0 ? 6400 : 2800,
      status: instStatuses[i % instStatuses.length],
      indoorLocationNote: 'Wall mounting observation recorded (Demo planning only)',
      outdoorLocationNote: 'Balcony / Terrace bracket location noted (Demo)',
      createdAt: fmtDate(subDays(today, i * 2)),
    });
  }

  // Warranties & Claims
  const warranties: WarrantyRecord[] = [];
  for (let i = 1; i <= 35; i++) {
    const eq = equipment[i % equipment.length];
    const start = new Date(eq.installationDate);
    const exp = addDays(start, 365);
    const left = Math.round((exp.getTime() - today.getTime()) / 86400000);
    warranties.push({
      id: `war-${i}`,
      warrantyNo: `LEO-WRN-${String(i).padStart(4, '0')}`,
      customerId: eq.customerId,
      equipmentId: eq.id,
      branchId: eq.branchId,
      type: i % 2 === 0 ? 'Manufacturer Warranty Record' : 'Installation Service Warranty',
      provider: i % 2 === 0 ? `${eq.brandName} (Record Only)` : 'LEO ClimateCare (Demo)',
      startDate: eq.installationDate,
      expiryDate: fmtDate(exp),
      coverageDescription: 'Illustrative warranty record — not verified with manufacturer.',
      status: left < 0 ? 'Expired' : left <= 30 ? 'Expiring Soon' : 'Active',
    });
  }

  const warrantyClaims: WarrantyClaim[] = warranties.slice(0, 8).map((w, i) => ({
    id: `wcl-${i + 1}`,
    claimNo: `LEO-CLM-${String(i + 1).padStart(4, '0')}`,
    warrantyId: w.id,
    customerId: w.customerId,
    equipmentId: w.equipmentId,
    branchId: w.branchId,
    issueSummary: 'Reported cooling / component concern under demo warranty review.',
    claimDate: fmtDate(subDays(today, i * 4)),
    status: i < 3 ? 'Coverage Review' : i < 6 ? 'Approved' : 'Resolved',
  }));

  // Complaints & Feedback
  const complaints: CustomerComplaint[] = [];
  for (let i = 1; i <= 14; i++) {
    const tkt = serviceTickets[i % serviceTickets.length];
    complaints.push({
      id: `cmp-${i}`,
      complaintNo: `LEO-CMP-${String(i).padStart(4, '0')}`,
      customerId: tkt.customerId,
      ticketId: tkt.id,
      equipmentId: tkt.equipmentId,
      branchId: tkt.branchId,
      category: i % 3 === 0 ? 'Delayed Technician Arrival' : i % 2 === 0 ? 'Repeat Equipment Concern' : 'Billing Query',
      reportedDate: fmtDate(subDays(today, i * 2)),
      priority: i % 4 === 0 ? 'Priority' : 'Standard',
      assignedReviewer: 'Meenakshi R. — Demo',
      targetDate: fmtDate(addDays(today, 3)),
      status: i <= 5 ? 'Under Review' : i <= 10 ? 'Resolved' : 'Closed',
    });
  }

  const feedbacks: CustomerFeedback[] = serviceTickets
    .filter((t) => t.status === 'Completed')
    .slice(0, 35)
    .map((t, i) => ({
      id: `fb-${i + 1}`,
      ticketId: t.id,
      customerId: t.customerId,
      branchId: t.branchId,
      technicianId: t.assignedTechnicianId,
      date: t.scheduledDate || fmtDate(today),
      punctuality: 4 + (i % 2),
      communication: 4 + ((i + 1) % 2),
      serviceProcess: i % 5 === 0 ? 3 : 5,
      overall: i % 5 === 0 ? 4 : 5,
      comment: 'Demonstration customer feedback rating.',
    }));

  // Expenses
  const technicianExpenses: TechnicianExpense[] = [];
  for (let i = 1; i <= 32; i++) {
    const tech = technicians[i % technicians.length];
    technicianExpenses.push({
      id: `texp-${i}`,
      expenseNo: `LEO-TEX-${String(i).padStart(4, '0')}`,
      technicianId: tech.id,
      branchId: tech.branchId,
      date: fmtDate(subDays(today, i % 28)),
      category: i % 2 === 0 ? 'Vehicle Fuel' : 'Local Transportation',
      amount: 180 + (i % 6) * 75,
      paymentMethod: i % 2 === 0 ? 'Cash' : 'UPI',
      status: i <= 20 ? 'Approved' : 'Pending',
    });
  }

  const operatingExpenses: OperatingExpense[] = [
    { id: 'opex-1', expenseNo: 'LEO-OPX-001', branchId: 'br-erode', date: fmtDate(subDays(today, 12)), category: 'Branch Rent', description: 'Erode Service Centre Monthly Lease (Demo)', amount: 32000, method: 'Bank Transfer', status: 'Paid' },
    { id: 'opex-2', expenseNo: 'LEO-OPX-002', branchId: 'br-cbe', date: fmtDate(subDays(today, 10)), category: 'Branch Rent', description: 'Coimbatore HVAC Centre Lease (Demo)', amount: 45000, method: 'Bank Transfer', status: 'Paid' },
    { id: 'opex-3', expenseNo: 'LEO-OPX-003', branchId: 'br-slm', date: fmtDate(subDays(today, 8)), category: 'Utilities', description: 'Electricity & Workshop Utilities (Demo)', amount: 9800, method: 'UPI', status: 'Paid' },
    { id: 'opex-4', expenseNo: 'LEO-OPX-004', branchId: 'br-tpr', date: fmtDate(subDays(today, 5)), category: 'Software & Telecom', description: 'Office Broadband & Demo Lines', amount: 4200, method: 'Bank Transfer', status: 'Approved' },
  ];

  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
    await db.settings.put(settings);
    await db.branches.bulkPut(branches);
    await db.serviceZones.bulkPut(serviceZones);
    await db.staff.bulkPut(staff);
    await db.equipmentBrands.bulkPut(equipmentBrands);
    await db.equipmentModels.bulkPut(equipmentModels);
    await db.serviceCategories.bulkPut(serviceCategories);
    await db.customers.bulkPut(customers);
    await db.customerLocations.bulkPut(customerLocations);
    await db.enquiries.bulkPut(enquiries);
    await db.equipment.bulkPut(equipment);
    await db.serviceTickets.bulkPut(serviceTickets);
    await db.appointments.bulkPut(appointments);
    await db.jobCards.bulkPut(jobCards);
    await db.inspections.bulkPut(inspections);
    await db.safetyEscalations.bulkPut(safetyEscalations);
    await db.repairEstimates.bulkPut(repairEstimates);
    await db.installations.bulkPut(installations);
    await db.amcPlans.bulkPut(amcPlans);
    await db.amcQuotations.bulkPut(amcQuotations);
    await db.amcContracts.bulkPut(amcContracts);
    await db.amcObligations.bulkPut(amcObligations);
    await db.amcRenewals.bulkPut(amcRenewals);
    await db.technicians.bulkPut(technicians);
    await db.availabilityExceptions.bulkPut(availabilityExceptions);
    await db.technicianExpenses.bulkPut(technicianExpenses);
    await db.spareParts.bulkPut(spareParts);
    await db.stockLocations.bulkPut(stockLocations);
    await db.stockBalances.bulkPut(stockBalances);
    await db.stockMovements.bulkPut(stockMovements);
    await db.suppliers.bulkPut(suppliers);
    await db.purchaseOrders.bulkPut(purchaseOrders);
    await db.warranties.bulkPut(warranties);
    await db.warrantyClaims.bulkPut(warrantyClaims);
    await db.complaints.bulkPut(complaints);
    await db.feedbacks.bulkPut(feedbacks);
    await db.invoices.bulkPut(invoices);
    await db.payments.bulkPut(payments);
    await db.operatingExpenses.bulkPut(operatingExpenses);
    await db.activityLogs.add({
      id: 'log-init',
      timestamp: today.toISOString(),
      userName: 'System Initialiser',
      roleName: 'Administrator',
      branchId: 'br-erode',
      module: 'System',
      action: 'Seeded Demonstration Dataset',
      recordRef: 'DB-v1',
      details: `Populated ${customers.length} customers, ${equipment.length} AC units, ${serviceTickets.length} tickets, ${amcContracts.length} AMC contracts.`,
    });
    await db.metadata.put({ key: 'seeded_version', value: String(DB_SCHEMA_VERSION) });
    await db.metadata.put({ key: 'seeded_at', value: today.toISOString() });
  });
}
