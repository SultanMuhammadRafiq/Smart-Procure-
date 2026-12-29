export type PRStatus = "Draft" | "In Review" | "Approved" | "Rejected";

export type PurchaseRequest = {
  id: string;
  prNumber: string;
  title: string;
  department: string;
  requester: string;
  requiredBy: string;
  status: PRStatus;
  estimatedAmount: number;
  budgetStatus: "Within budget" | "Over budget";
  createdAt: string;
};

export type Supplier = {
  id: string;
  name: string;
  category: string;
  email: string;
  phone: string;
  rating: number;
  status: "Active" | "Pending" | "Inactive";
};

export type Quotation = {
  id: string;
  prId: string;
  supplierId: string;
  quotedAmount: number;
  deliveryDays: number;
  paymentTerms: string;
  validUntil: string;
  receivedAt: string;
};

export type RfqStatus = "Draft" | "Sent" | "Closed";

export type Rfq = {
  id: string;
  rfqNumber: string;
  prId: string;
  supplierIds: string[];
  issueDate: string;
  responseDue: string;
  status: RfqStatus;
};

export type ApprovalStatus = "Pending" | "Approved" | "Rejected";

export type Approval = {
  id: string;
  transactionType: "Purchase Requisition" | "Supplier Selection";
  transactionId: string;
  requester: string;
  approver: string;
  status: ApprovalStatus;
  submittedAt: string;
  decisionAt?: string;
  comments?: string;
};

export type PurchaseOrderStatus = "Draft" | "Issued" | "Closed";

export type PurchaseOrder = {
  id: string;
  poNumber: string;
  prId: string;
  supplierId: string;
  quotationId: string;
  amount: number;
  issueDate: string;
  status: PurchaseOrderStatus;
};

export type GoodsReceiptStatus = "Pending" | "Received" | "Partially Received";

export type GoodsReceipt = {
  id: string;
  receiptNumber: string;
  poId: string;
  receivedDate: string;
  receivedBy: string;
  quantityExpected: number;
  quantityReceived: number;
  status: GoodsReceiptStatus;
};

export type InvoiceStatus = "Received" | "Verified" | "Disputed";

export type Invoice = {
  id: string;
  invoiceNumber: string;
  poId: string;
  receiptId: string;
  supplierId: string;
  invoiceAmount: number;
  invoiceDate: string;
  status: InvoiceStatus;
};

export type PaymentStatus = "Scheduled" | "Processing" | "Paid";

export type Payment = {
  id: string;
  paymentReference: string;
  invoiceId: string;
  amount: number;
  dueDate: string;
  paidDate?: string;
  status: PaymentStatus;
};
