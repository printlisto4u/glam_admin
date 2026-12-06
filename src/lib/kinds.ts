export type DocKind = 'quotation' | 'purchase-order' | 'bill';

export interface KindConfig {
  kind: DocKind;
  path: string; // API + route segment
  title: string;
  single: string;
  eyebrow: string;
  partyPath: 'customers' | 'suppliers';
  partyLabel: string;
  statuses: string[];
  extraDate: { key: 'validTill' | 'expectedDelivery' | 'dueDate'; label: string };
}

export const KINDS: Record<DocKind, KindConfig> = {
  quotation: {
    kind: 'quotation', path: 'quotations', title: 'Quotations', single: 'Quotation', eyebrow: 'Sales',
    partyPath: 'customers', partyLabel: 'Customer',
    statuses: ['draft', 'sent', 'accepted', 'rejected', 'expired'],
    extraDate: { key: 'validTill', label: 'Valid till' },
  },
  'purchase-order': {
    kind: 'purchase-order', path: 'purchase-orders', title: 'Purchase Orders', single: 'Purchase Order', eyebrow: 'Purchasing',
    partyPath: 'suppliers', partyLabel: 'Supplier',
    statuses: ['draft', 'sent', 'received', 'cancelled'],
    extraDate: { key: 'expectedDelivery', label: 'Expected delivery' },
  },
  bill: {
    kind: 'bill', path: 'bills', title: 'Bills', single: 'Bill', eyebrow: 'Billing',
    partyPath: 'customers', partyLabel: 'Customer',
    statuses: ['draft', 'finalized', 'cancelled'],
    extraDate: { key: 'dueDate', label: 'Due date' },
  },
};
