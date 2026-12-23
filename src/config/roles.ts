export type RoleId =
  | 'admin'
  | 'owner'
  | 'service_manager'
  | 'support_executive'
  | 'dispatch_coordinator'
  | 'technician'
  | 'amc_coordinator'
  | 'inventory_manager'
  | 'purchase_manager'
  | 'accountant';

export type Permission =
  | 'customers.manage'
  | 'equipment.manage'
  | 'tickets.create'
  | 'tickets.manage'
  | 'dispatch.assign'
  | 'estimates.approve'
  | 'parts.issue'
  | 'inventory.adjust'
  | 'purchases.manage'
  | 'service.complete'
  | 'safety.review'
  | 'amc.create'
  | 'amc.renew'
  | 'invoices.finalize'
  | 'payments.record'
  | 'finance.view'
  | 'reports.view'
  | 'settings.manage'
  | 'backup.restore'
  | 'staff.manage';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  shortLabel: string;
  description: string;
  defaultUserName: string;
  defaultUserCode: string;
  permissions: Permission[];
}

const ALL_PERMISSIONS: Permission[] = [
  'customers.manage',
  'equipment.manage',
  'tickets.create',
  'tickets.manage',
  'dispatch.assign',
  'estimates.approve',
  'parts.issue',
  'inventory.adjust',
  'purchases.manage',
  'service.complete',
  'safety.review',
  'amc.create',
  'amc.renew',
  'invoices.finalize',
  'payments.record',
  'finance.view',
  'reports.view',
  'settings.manage',
  'backup.restore',
  'staff.manage',
];

export const ROLES: Record<RoleId, RoleDefinition> = {
  admin: {
    id: 'admin',
    name: 'Administrator',
    shortLabel: 'Admin',
    description: 'Full demonstration access to configuration, staff, permissions, data backup and all operations.',
    defaultUserName: 'Karthik Subramanian — Demo',
    defaultUserCode: 'EMP-001',
    permissions: ALL_PERMISSIONS,
  },
  owner: {
    id: 'owner',
    name: 'Business Owner',
    shortLabel: 'Owner',
    description: 'Revenue monitoring, profitability, AMC value, renewals, technician utilisation and branch comparison.',
    defaultUserName: 'Senthil Nathan — Demo',
    defaultUserCode: 'EMP-002',
    permissions: [
      'customers.manage', 'equipment.manage', 'tickets.manage', 'estimates.approve',
      'safety.review', 'amc.create', 'amc.renew', 'finance.view', 'reports.view',
      'staff.manage', 'invoices.finalize', 'payments.record',
    ],
  },
  service_manager: {
    id: 'service_manager',
    name: 'Service Manager',
    shortLabel: 'Svc Mgr',
    description: 'Service operations, technician assignments, repair approvals, escalations and AMC performance.',
    defaultUserName: 'Meenakshi R. — Demo',
    defaultUserCode: 'EMP-003',
    permissions: [
      'customers.manage', 'equipment.manage', 'tickets.create', 'tickets.manage',
      'dispatch.assign', 'estimates.approve', 'parts.issue', 'service.complete',
      'safety.review', 'amc.create', 'reports.view',
    ],
  },
  support_executive: {
    id: 'support_executive',
    name: 'Customer Support Executive',
    shortLabel: 'Support',
    description: 'Customer enquiries, complaint registration, service bookings and appointment follow-ups.',
    defaultUserName: 'Divya Bharathi — Demo',
    defaultUserCode: 'EMP-004',
    permissions: [
      'customers.manage', 'equipment.manage', 'tickets.create', 'tickets.manage',
    ],
  },
  dispatch_coordinator: {
    id: 'dispatch_coordinator',
    name: 'Dispatch Coordinator',
    shortLabel: 'Dispatch',
    description: 'Technician availability, allocation, service appointment scheduling and workload balancing.',
    defaultUserName: 'Prakash M. — Demo',
    defaultUserCode: 'EMP-005',
    permissions: [
      'tickets.create', 'tickets.manage', 'dispatch.assign', 'reports.view',
    ],
  },
  technician: {
    id: 'technician',
    name: 'Field Technician',
    shortLabel: 'Tech',
    description: 'Assigned jobs, equipment details, service observations, job cards, parts requests and completions.',
    defaultUserName: 'Arun Kumar — Demo',
    defaultUserCode: 'TECH-001',
    permissions: [
      'tickets.manage', 'service.complete',
    ],
  },
  amc_coordinator: {
    id: 'amc_coordinator',
    name: 'AMC Coordinator',
    shortLabel: 'AMC',
    description: 'AMC quotations, contract creation, covered equipment, preventive schedules and renewals.',
    defaultUserName: 'Anitha Velu — Demo',
    defaultUserCode: 'EMP-006',
    permissions: [
      'customers.manage', 'equipment.manage', 'amc.create', 'amc.renew',
      'tickets.create', 'reports.view',
    ],
  },
  inventory_manager: {
    id: 'inventory_manager',
    name: 'Inventory Manager',
    shortLabel: 'Inventory',
    description: 'Spare parts catalogue, central stock, technician van stock, issues, returns and audits.',
    defaultUserName: 'Murugan S. — Demo',
    defaultUserCode: 'EMP-007',
    permissions: [
      'parts.issue', 'inventory.adjust', 'reports.view',
    ],
  },
  purchase_manager: {
    id: 'purchase_manager',
    name: 'Purchase Manager',
    shortLabel: 'Purchase',
    description: 'Suppliers, spare part procurement, purchase orders, goods receipts and supplier returns.',
    defaultUserName: 'Balaji K. — Demo',
    defaultUserCode: 'EMP-008',
    permissions: [
      'purchases.manage', 'reports.view',
    ],
  },
  accountant: {
    id: 'accountant',
    name: 'Accountant',
    shortLabel: 'Finance',
    description: 'Service & AMC invoices, payment receipts, receivables, payables, expenses and daybook.',
    defaultUserName: 'Lakshmi P. — Demo',
    defaultUserCode: 'EMP-009',
    permissions: [
      'invoices.finalize', 'payments.record', 'finance.view', 'reports.view',
    ],
  },
};

export const ROLE_LIST = Object.values(ROLES);

export function hasPermission(roleId: RoleId, permission: Permission): boolean {
  const role = ROLES[roleId];
  return role ? role.permissions.includes(permission) : false;
}
