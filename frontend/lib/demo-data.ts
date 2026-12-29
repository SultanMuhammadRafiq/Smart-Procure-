import type {
  Approval,
  GoodsReceipt,
  Invoice,
  Payment,
  PurchaseOrder,
  PurchaseRequest,
  Quotation,
  Rfq,
  Supplier,
} from "./types";

export const suppliers: Supplier[] = [
  { id: "SUP-001", name: "Apex Industrial", category: "IT Hardware", email: "sales@apexindustrial.com", phone: "+1 555 0142", rating: 4.8, status: "Active" },
  { id: "SUP-002", name: "BluePeak Solutions", category: "IT Services", email: "procurement@bluepeak.io", phone: "+1 555 0188", rating: 4.6, status: "Active" },
  { id: "SUP-003", name: "Northstar Office", category: "Office Supplies", email: "team@northstaroffice.com", phone: "+1 555 0119", rating: 4.4, status: "Active" },
  { id: "SUP-004", name: "Cedar Components", category: "Manufacturing", email: "bids@cedarcomponents.com", phone: "+1 555 0167", rating: 4.2, status: "Pending" },
];

export const purchaseRequests: PurchaseRequest[] = [
  { id: "PR-001", prNumber: "PR-2026-001", title: "Laptop refresh - Engineering", department: "Engineering", requester: "Sarah Chen", requiredBy: "2026-01-18", status: "Approved", estimatedAmount: 48000, budgetStatus: "Within budget", createdAt: "2026-12-20" },
  { id: "PR-002", prNumber: "PR-2026-002", title: "Cloud security tools", department: "IT Security", requester: "Marcus Webb", requiredBy: "2026-01-24", status: "In Review", estimatedAmount: 28000, budgetStatus: "Within budget", createdAt: "2026-12-22" },
  { id: "PR-003", prNumber: "PR-2026-003", title: "Office furniture - West", department: "Facilities", requester: "Nina Patel", requiredBy: "2026-02-06", status: "Draft", estimatedAmount: 16200, budgetStatus: "Within budget", createdAt: "2026-12-25" },
];

export const quotations: Quotation[] = [
  { id: "QT-001", prId: "PR-001", supplierId: "SUP-001", quotedAmount: 46400, deliveryDays: 12, paymentTerms: "Net 30", validUntil: "2027-01-12", receivedAt: "2026-12-24" },
  { id: "QT-002", prId: "PR-001", supplierId: "SUP-002", quotedAmount: 44100, deliveryDays: 18, paymentTerms: "Net 45", validUntil: "2027-01-15", receivedAt: "2026-12-25" },
  { id: "QT-003", prId: "PR-001", supplierId: "SUP-004", quotedAmount: 47800, deliveryDays: 9, paymentTerms: "Net 30", validUntil: "2027-01-10", receivedAt: "2026-12-26" },
];

export const rfqs: Rfq[] = [
  { id: "RFQ-001", rfqNumber: "RFQ-2026-001", prId: "PR-001", supplierIds: ["SUP-001", "SUP-002", "SUP-004"], issueDate: "2026-12-21", responseDue: "2026-12-28", status: "Closed" },
];

export const approvals: Approval[] = [
  { id: "APR-001", transactionType: "Purchase Requisition", transactionId: "PR-001", requester: "Sarah Chen", approver: "Alex Rivera", status: "Approved", submittedAt: "2026-12-20", decisionAt: "2026-12-21", comments: "Within delegated budget." },
  { id: "APR-002", transactionType: "Supplier Selection", transactionId: "QT-002", requester: "Alex Rivera", approver: "Jennifer Cole", status: "Pending", submittedAt: "2026-12-27" },
  { id: "APR-003", transactionType: "Purchase Requisition", transactionId: "PR-002", requester: "Marcus Webb", approver: "Jennifer Cole", status: "Pending", submittedAt: "2026-12-22" },
];

export const purchaseOrders: PurchaseOrder[] = [
  { id: "PO-001", poNumber: "PO-2026-001", prId: "PR-001", supplierId: "SUP-002", quotationId: "QT-002", amount: 44100, issueDate: "2026-12-27", status: "Issued" },
];

export const goodsReceipts: GoodsReceipt[] = [
  { id: "GR-001", receiptNumber: "GR-2026-001", poId: "PO-001", receivedDate: "2026-12-28", receivedBy: "Warehouse Team", quantityExpected: 24, quantityReceived: 24, status: "Received" },
];

export const invoices: Invoice[] = [
  { id: "INV-001", invoiceNumber: "INV-BP-1842", poId: "PO-001", receiptId: "GR-001", supplierId: "SUP-002", invoiceAmount: 44100, invoiceDate: "2026-12-28", status: "Verified" },
];

export const payments: Payment[] = [
  { id: "PAY-001", paymentReference: "PAY-2027-001", invoiceId: "INV-001", amount: 44100, dueDate: "2027-02-11", status: "Scheduled" },
];
