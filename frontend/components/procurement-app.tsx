"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bot,
  ChevronDown,
  CircleDollarSign,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  FilePlus2,
  Landmark,
  LayoutDashboard,
  Menu,
  PackageCheck,
  PackagePlus,
  Search,
  Send,
  ShoppingCart,
  Store,
  Sun,
  Moon,
  TrendingUp,
  UserRound,
  X,
} from "lucide-react";
import {
  approvals as demoApprovals,
  goodsReceipts as demoReceipts,
  invoices as demoInvoices,
  payments as demoPayments,
  purchaseOrders as demoPurchaseOrders,
  purchaseRequests as demoRequests,
  quotations as demoQuotations,
  rfqs as demoRfqs,
  suppliers as demoSuppliers,
} from "@/lib/demo-data";
import { createClient } from "@/lib/supabase/client";
import type {
  Approval,
  ApprovalStatus,
  GoodsReceipt,
  Invoice,
  Payment,
  PurchaseOrder,
  PurchaseRequest,
  Quotation,
  Rfq,
  Supplier,
} from "@/lib/types";

type Section =
  | "Dashboard"
  | "Suppliers"
  | "Purchase Requests"
  | "RFQ Management"
  | "Quotations"
  | "Comparative Statement"
  | "Approval Workflow"
  | "Purchase Orders"
  | "Goods Receipt"
  | "Invoice Verification"
  | "Payment Process"
  | "AI Assistant";

type SearchResult = {
  id: string;
  title: string;
  detail: string;
  section: Section;
};

function createLocalSequence(prefix: string) {
  const uniquePart = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().replaceAll("-", "").slice(0, 12)
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}-${uniquePart}`;
}

function readSavedDemoData() {
  if (typeof window === "undefined") return null;
  const saved = window.localStorage.getItem("smartprocure-data");
  if (!saved) return null;
  try {
    return JSON.parse(saved) as {
      requests: PurchaseRequest[];
      suppliers: Supplier[];
      quotations: Quotation[];
      rfqs?: Rfq[];
      approvals?: Approval[];
      purchaseOrders?: PurchaseOrder[];
      goodsReceipts?: GoodsReceipt[];
      invoices?: Invoice[];
      payments?: Payment[];
    };
  } catch (error) {
    console.error("Unable to load saved demo data:", error);
    return null;
  }
}

const navItems: { label: Section; icon: typeof LayoutDashboard }[] = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Suppliers", icon: Store },
  { label: "Purchase Requests", icon: FilePlus2 },
  { label: "RFQ Management", icon: Send },
  { label: "Quotations", icon: ShoppingCart },
  { label: "Comparative Statement", icon: CircleDollarSign },
  { label: "Approval Workflow", icon: ClipboardCheck },
  { label: "Purchase Orders", icon: Landmark },
  { label: "Goods Receipt", icon: PackagePlus },
  { label: "Invoice Verification", icon: FileCheck2 },
  { label: "Payment Process", icon: CreditCard },
  { label: "AI Assistant", icon: Bot },
];

export default function ProcurementApp() {
  const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const savedDemoData = readSavedDemoData();
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    const savedTheme = window.localStorage.getItem("smartprocure-theme");
    return savedTheme === "dark" ? "dark" : "light";
  });
  const [section, setSection] = useState<Section>("Dashboard");
  const [globalSearch, setGlobalSearch] = useState("");
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [requests, setRequests] = useState<PurchaseRequest[]>(supabaseConfigured ? [] : savedDemoData?.requests ?? demoRequests);
  const [suppliers, setSuppliers] = useState<Supplier[]>(supabaseConfigured ? [] : savedDemoData?.suppliers ?? demoSuppliers);
  const [quotations, setQuotations] = useState<Quotation[]>(supabaseConfigured ? [] : savedDemoData?.quotations ?? demoQuotations);
  const [rfqs, setRfqs] = useState<Rfq[]>(supabaseConfigured ? [] : savedDemoData?.rfqs ?? demoRfqs);
  const [approvals, setApprovals] = useState<Approval[]>(supabaseConfigured ? [] : savedDemoData?.approvals ?? demoApprovals);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(supabaseConfigured ? [] : savedDemoData?.purchaseOrders ?? demoPurchaseOrders);
  const [goodsReceipts, setGoodsReceipts] = useState<GoodsReceipt[]>(supabaseConfigured ? [] : savedDemoData?.goodsReceipts ?? demoReceipts);
  const [invoices, setInvoices] = useState<Invoice[]>(supabaseConfigured ? [] : savedDemoData?.invoices ?? demoInvoices);
  const [payments, setPayments] = useState<Payment[]>(supabaseConfigured ? [] : savedDemoData?.payments ?? demoPayments);
  const [workspaceUser, setWorkspaceUser] = useState<{ email: string; role: string } | null>(null);
  const [modal, setModal] = useState<"supplier" | "request" | "quotation" | "rfq" | "purchase-order" | "goods-receipt" | "invoice" | "payment" | null>(null);
  const [authModal, setAuthModal] = useState(false);
  const [toast, setToast] = useState("");

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  }, []);

  const refreshRecords = useCallback(async () => {
    try {
      const response = await fetch("/api/procurement", { cache: "no-store" });
      const result = await response.json() as {
        message?: string;
        user?: { email?: string; role?: string };
        records?: {
          requests: PurchaseRequest[];
          suppliers: Supplier[];
          quotations: Quotation[];
          rfqs: Rfq[];
          approvals: Approval[];
          purchaseOrders: PurchaseOrder[];
          goodsReceipts: GoodsReceipt[];
          invoices: Invoice[];
          payments: Payment[];
        };
      };
      if (!response.ok || !result.records) {
        if (response.status === 401) setWorkspaceUser(null);
        notify(result.message ?? "Unable to load procurement records");
        return false;
      }
      setWorkspaceUser({ email: result.user?.email ?? "", role: result.user?.role ?? "user" });
      setRequests(result.records.requests);
      setSuppliers(result.records.suppliers);
      setQuotations(result.records.quotations);
      setRfqs(result.records.rfqs);
      setApprovals(result.records.approvals);
      setPurchaseOrders(result.records.purchaseOrders);
      setGoodsReceipts(result.records.goodsReceipts);
      setInvoices(result.records.invoices);
      setPayments(result.records.payments);
      return true;
    } catch (error) {
      console.error("Procurement record request failed:", error);
      notify("Unable to reach the procurement service");
      return false;
    }
  }, [notify]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("smartprocure-theme");
    document.documentElement.dataset.theme =
      savedTheme === "dark" || savedTheme === "light" ? savedTheme : "light";

    if (supabaseConfigured) {
      const refreshTimeout = window.setTimeout(() => {
        void refreshRecords();
      }, 0);
      return () => window.clearTimeout(refreshTimeout);
    }
  }, [refreshRecords, supabaseConfigured]);

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem("smartprocure-theme", nextTheme);
  }

  useEffect(() => {
    if (supabaseConfigured) return;
    localStorage.setItem("smartprocure-data", JSON.stringify({
      requests,
      suppliers,
      quotations,
      rfqs,
      approvals,
      purchaseOrders,
      goodsReceipts,
      invoices,
      payments,
    }));
  }, [requests, suppliers, quotations, rfqs, approvals, purchaseOrders, goodsReceipts, invoices, payments, supabaseConfigured]);

  async function persist(table: string, record: object, mode: "insert" | "upsert" = "insert") {
    if (!supabaseConfigured) return true;

    let row: Record<string, unknown> = record as Record<string, unknown>;
    if (table === "suppliers") {
      const supplier = record as Supplier;
      row = { id: supplier.id, name: supplier.name, category: supplier.category, email: supplier.email, phone: supplier.phone };
    } else if (table === "purchase_requests") {
      const request = record as PurchaseRequest;
      row = { id: request.id, pr_number: request.prNumber, title: request.title, department: request.department, requester: request.requester, required_by: request.requiredBy, status: request.status, estimated_amount: request.estimatedAmount, budget_status: request.budgetStatus, created_at: request.createdAt };
    } else if (table === "quotations") {
      const quotation = record as Quotation;
      row = { id: quotation.id, pr_id: quotation.prId, supplier_id: quotation.supplierId, quoted_amount: quotation.quotedAmount, delivery_days: quotation.deliveryDays, payment_terms: quotation.paymentTerms, valid_until: quotation.validUntil, received_at: quotation.receivedAt };
    } else if (table === "rfqs") {
      const rfq = record as Rfq;
      row = { id: rfq.id, rfq_number: rfq.rfqNumber, pr_id: rfq.prId, supplier_ids: rfq.supplierIds, issue_date: rfq.issueDate, response_due: rfq.responseDue, status: rfq.status };
    } else if (table === "approvals") {
      const approval = record as Approval;
      row = { id: approval.id, transaction_type: approval.transactionType, transaction_id: approval.transactionId, requester: approval.requester, approver: approval.approver, status: approval.status, submitted_at: approval.submittedAt, decision_at: approval.decisionAt, comments: approval.comments };
    } else if (table === "purchase_orders") {
      const po = record as PurchaseOrder;
      row = { id: po.id, po_number: po.poNumber, pr_id: po.prId, supplier_id: po.supplierId, quotation_id: po.quotationId, amount: po.amount, issue_date: po.issueDate, status: po.status };
    } else if (table === "goods_receipts") {
      const receipt = record as GoodsReceipt;
      row = { id: receipt.id, receipt_number: receipt.receiptNumber, po_id: receipt.poId, received_date: receipt.receivedDate, received_by: receipt.receivedBy, quantity_expected: receipt.quantityExpected, quantity_received: receipt.quantityReceived, status: receipt.status };
    } else if (table === "invoices") {
      const invoice = record as Invoice;
      row = { id: invoice.id, invoice_number: invoice.invoiceNumber, po_id: invoice.poId, receipt_id: invoice.receiptId, supplier_id: invoice.supplierId, invoice_amount: invoice.invoiceAmount, invoice_date: invoice.invoiceDate, status: invoice.status };
    } else if (table === "payments") {
      const payment = record as Payment;
      row = { id: payment.id, payment_reference: payment.paymentReference, invoice_id: payment.invoiceId, amount: payment.amount, due_date: payment.dueDate, paid_date: payment.paidDate, status: payment.status };
    }

    try {
      const response = await fetch("/api/procurement", {
        method: mode === "upsert" ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resource: table, record: row }),
      });
      const result = await response.json() as { message?: string };
      if (!response.ok) {
        notify(result.message ?? "Unable to save the procurement record");
        return false;
      }
    } catch (error) {
      console.error("Procurement API request failed:", error);
      notify("Unable to reach the procurement service");
      return false;
    }
    void refreshRecords();
    return true;
  }

  function openSection(next: Section) {
    setSection(next);
    setMobileNav(false);
  }

  async function signOut() {
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      notify(error.message);
      return;
    }
    setWorkspaceUser(null);
    setRequests([]);
    setSuppliers([]);
    setQuotations([]);
    setRfqs([]);
    setApprovals([]);
    setPurchaseOrders([]);
    setGoodsReceipts([]);
    setInvoices([]);
    setPayments([]);
    notify("Signed out successfully");
  }

  const approvedRequests = requests.filter((request) => request.status === "Approved");
  const approvedSelectionQuotes = approvals
    .filter((approval) => approval.transactionType === "Supplier Selection" && approval.status === "Approved")
    .map((approval) => quotations.find((quotation) => quotation.id === approval.transactionId))
    .filter((quotation): quotation is Quotation => quotation !== undefined
      && requests.some((request) => request.id === quotation.prId && request.status === "Approved")
      && !purchaseOrders.some((po) => po.quotationId === quotation.id));
  const issuedOrders = purchaseOrders.filter((order) => order.status === "Issued");
  const invoiceReadyOrders = issuedOrders.filter((order) => goodsReceipts.some((receipt) => receipt.poId === order.id && receipt.status === "Received"));
  const payableInvoices = invoices.filter((invoice) => invoice.status === "Verified" && !payments.some((payment) => payment.invoiceId === invoice.id));
  const normalizedSearch = globalSearch.trim().toLowerCase();
  const searchResults: SearchResult[] = normalizedSearch ? [
    ...requests.filter((request) => `${request.prNumber} ${request.title} ${request.department} ${request.requester}`.toLowerCase().includes(normalizedSearch))
      .map((request) => ({ id: request.id, title: request.prNumber, detail: `${request.title} · ${request.status}`, section: "Purchase Requests" as const })),
    ...suppliers.filter((supplier) => `${supplier.name} ${supplier.category} ${supplier.email}`.toLowerCase().includes(normalizedSearch))
      .map((supplier) => ({ id: supplier.id, title: supplier.name, detail: `${supplier.category} supplier`, section: "Suppliers" as const })),
    ...quotations.filter((quotation) => {
      const supplier = suppliers.find((item) => item.id === quotation.supplierId)?.name ?? "";
      return `${quotation.id} ${supplier} ${quotation.prId}`.toLowerCase().includes(normalizedSearch);
    }).map((quotation) => ({ id: quotation.id, title: quotation.id, detail: `${suppliers.find((item) => item.id === quotation.supplierId)?.name ?? quotation.supplierId} · ${formatCurrency(quotation.quotedAmount)}`, section: "Quotations" as const })),
    ...rfqs.filter((rfq) => `${rfq.rfqNumber} ${rfq.prId} ${rfq.status}`.toLowerCase().includes(normalizedSearch))
      .map((rfq) => ({ id: rfq.id, title: rfq.rfqNumber, detail: `RFQ · ${rfq.status}`, section: "RFQ Management" as const })),
    ...approvals.filter((approval) => `${approval.id} ${approval.transactionId} ${approval.transactionType} ${approval.status}`.toLowerCase().includes(normalizedSearch))
      .map((approval) => ({ id: approval.id, title: approval.transactionId, detail: `${approval.transactionType} · ${approval.status}`, section: "Approval Workflow" as const })),
    ...purchaseOrders.filter((order) => `${order.poNumber} ${order.prId} ${order.supplierId}`.toLowerCase().includes(normalizedSearch))
      .map((order) => ({ id: order.id, title: order.poNumber, detail: `Purchase order · ${formatCurrency(order.amount)}`, section: "Purchase Orders" as const })),
    ...goodsReceipts.filter((receipt) => `${receipt.receiptNumber} ${receipt.poId} ${receipt.receivedBy}`.toLowerCase().includes(normalizedSearch))
      .map((receipt) => ({ id: receipt.id, title: receipt.receiptNumber, detail: `Goods receipt · ${receipt.status}`, section: "Goods Receipt" as const })),
    ...invoices.filter((invoice) => `${invoice.invoiceNumber} ${invoice.poId} ${invoice.supplierId}`.toLowerCase().includes(normalizedSearch))
      .map((invoice) => ({ id: invoice.id, title: invoice.invoiceNumber, detail: `Invoice · ${invoice.status}`, section: "Invoice Verification" as const })),
    ...payments.filter((payment) => `${payment.paymentReference} ${payment.invoiceId} ${payment.status}`.toLowerCase().includes(normalizedSearch))
      .map((payment) => ({ id: payment.id, title: payment.paymentReference, detail: `Payment · ${payment.status}`, section: "Payment Process" as const })),
  ].slice(0, 7) : [];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><PackageCheck size={21} /></div>
          <div>
            <strong>SmartProcure</strong>
            <span>Procurement Suite</span>
          </div>
          <button className="nav-close" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>
        <nav>
          <p className="nav-label">Workspace</p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.label} className={section === item.label ? "nav-item active" : "nav-item"} onClick={() => openSection(item.label)}>
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <div className="workspace-status"><span className="status-dot" />{workspaceUser ? `${workspaceUser.role} workspace` : supabaseConfigured ? "Sign in required" : "Demo workspace"}</div>
          <button className="profile" onClick={() => workspaceUser ? void signOut() : setAuthModal(true)}>
            <div className="avatar">{workspaceUser ? workspaceUser.email.slice(0, 2).toUpperCase() : "AR"}</div>
            <div><strong>{workspaceUser?.email ?? "Alex Rivera"}</strong><span>{workspaceUser ? "Sign out" : "Sign in"}</span></div>
            <ChevronDown size={16} />
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="menu-button" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <div className="search-container">
            <div className="search"><Search size={17} /><input
              aria-label="Search procurement records"
              value={globalSearch}
              onChange={(event) => { setGlobalSearch(event.target.value); setGlobalSearchOpen(true); }}
              onFocus={() => setGlobalSearchOpen(true)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setGlobalSearchOpen(false);
                if (event.key === "Enter" && searchResults[0]) {
                  openSection(searchResults[0].section);
                  setGlobalSearch("");
                  setGlobalSearchOpen(false);
                }
              }}
              placeholder="Search procurement records..."
            /></div>
            {globalSearchOpen && normalizedSearch && (
              <div className="global-search-results" id="global-search-results" role="listbox" aria-label="Search results">
                {searchResults.length ? searchResults.map((result) => (
                  <button key={`${result.section}-${result.id}`} role="option" aria-selected="false" onClick={() => {
                    openSection(result.section);
                    setGlobalSearch("");
                    setGlobalSearchOpen(false);
                  }}>
                    <strong>{result.title}</strong><span>{result.detail}</span>
                  </button>
                )) : <p>No matching procurement records.</p>}
              </div>
            )}
          </div>
          <div className="top-actions">
            <button className="icon-button theme-toggle" aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`} aria-pressed={theme === "dark"} title={`Switch to ${theme === "light" ? "dark" : "light"} mode`} onClick={toggleTheme}>
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button className="icon-button" aria-label={workspaceUser ? "Sign out" : "Sign in"} onClick={() => workspaceUser ? void signOut() : setAuthModal(true)}><UserRound size={18} /></button>
          </div>
        </header>

        <div className="content">
          {section === "Dashboard" && <Dashboard requests={requests} suppliers={suppliers} quotations={quotations} openSection={openSection} />}
          {section === "Suppliers" && <SuppliersView suppliers={suppliers} onAdd={() => setModal("supplier")} />}
          {section === "Purchase Requests" && (
            <RequestsView
              requests={requests}
              approvals={approvals}
              onAdd={() => setModal("request")}
              onSubmit={async (request) => {
                if (approvals.some((approval) => approval.transactionType === "Purchase Requisition" && approval.transactionId === request.id && approval.status === "Pending")) {
                  notify("This request already has a pending approval");
                  return;
                }
                const approval: Approval = {
                  id: createLocalSequence("APR"),
                  transactionType: "Purchase Requisition",
                  transactionId: request.id,
                  requester: request.requester,
                  approver: "",
                  status: "Pending",
                  submittedAt: new Date().toISOString().slice(0, 10),
                };
                if (await persist("approvals", approval)) {
                  if (!supabaseConfigured) {
                    setRequests((current) => current.map((item) => item.id === request.id ? { ...item, status: "In Review" } : item));
                    setApprovals((current) => [approval, ...current]);
                  }
                  notify("Purchase request submitted for approval");
                }
              }}
            />
          )}
          {section === "RFQ Management" && <RfqView rfqs={rfqs} requests={approvedRequests} suppliers={suppliers} onCreate={() => setModal("rfq")} />}
          {section === "Quotations" && <QuotationsView quotations={quotations} requests={approvedRequests} suppliers={suppliers} onAdd={() => setModal("quotation")} />}
          {section === "Comparative Statement" && <ComparisonView quotations={quotations} requests={requests} suppliers={suppliers} approvals={approvals} notify={notify} onSubmitSelection={async (quotation) => {
            if (approvals.some((approval) => approval.transactionType === "Supplier Selection" && approval.transactionId === quotation.id && approval.status === "Pending")) {
              notify("This supplier selection is already pending approval");
              return;
            }
            const approval: Approval = {
              id: createLocalSequence("APR"),
              transactionType: "Supplier Selection",
              transactionId: quotation.id,
              requester: "Alex Rivera",
              approver: "Procurement Approver",
              status: "Pending",
              submittedAt: new Date().toISOString().slice(0, 10),
            };
            if (await persist("approvals", approval)) {
              if (!supabaseConfigured) setApprovals((current) => [approval, ...current]);
              notify("Supplier selection submitted for authorized approval");
            }
          }} />}
          {section === "Approval Workflow" && (
            <ApprovalView
              approvals={approvals}
              onDecision={async (id, status) => {
                const updated = approvals.find((item) => item.id === id);
                if (!updated) return;
                const decision = { ...updated, status, approver: "Alex Rivera", decisionAt: new Date().toISOString().slice(0, 10) };
                if (await persist("approvals", decision, "upsert")) {
                  if (!supabaseConfigured) {
                    setApprovals((current) => current.map((item) => item.id === id ? decision : item));
                    if (updated.transactionType === "Purchase Requisition") {
                      const requestStatus = status === "Approved" ? "Approved" : "Rejected";
                      setRequests((current) => current.map((item) => item.id === updated.transactionId ? { ...item, status: requestStatus } : item));
                    }
                  }
                  notify(`Approval ${status.toLowerCase()}`);
                }
              }}
            />
          )}
          {section === "Purchase Orders" && (
            <PurchaseOrdersView
              purchaseOrders={purchaseOrders}
              requests={requests}
              suppliers={suppliers}
              quotations={quotations}
              onIssue={() => {
                if (!approvedSelectionQuotes.length) {
                  notify("A supplier selection must be approved before issuing a PO");
                  return;
                }
                setModal("purchase-order");
              }}
            />
          )}
          {section === "Goods Receipt" && (
            <GoodsReceiptView receipts={goodsReceipts} purchaseOrders={purchaseOrders}             onReceive={() => setModal("goods-receipt")} />
          )}
          {section === "Invoice Verification" && (
            <InvoiceView invoices={invoices} purchaseOrders={purchaseOrders} receipts={goodsReceipts} suppliers={suppliers} onAdd={() => setModal("invoice")}             onVerify={async (id) => {
              const invoice = invoices.find((item) => item.id === id);
              const po = invoice && purchaseOrders.find((item) => item.id === invoice.poId);
              const receipt = invoice && goodsReceipts.find((item) => item.id === invoice.receiptId && item.poId === invoice.poId);
              if (!invoice || !po || po.status !== "Issued" || !receipt || receipt.status !== "Received" || po.supplierId !== invoice.supplierId || !sameMoney(po.amount, invoice.invoiceAmount)) {
                if (invoice) {
                  const disputed = { ...invoice, status: "Disputed" as const };
                  if (await persist("invoices", disputed, "upsert")) {
                    if (!supabaseConfigured) setInvoices((current) => current.map((item) => item.id === id ? disputed : item));
                    notify("Invoice discrepancy found; review the PO, receipt, supplier, and amount");
                  }
                }
                return;
              }
              const verified = { ...invoice, status: "Verified" as const };
              if (await persist("invoices", verified, "upsert")) {
                if (!supabaseConfigured) setInvoices((current) => current.map((item) => item.id === id ? verified : item));
                notify("Invoice verified against its PO and goods receipt");
              }
            }} />
          )}
          {section === "Payment Process" && (
            <PaymentView payments={payments} invoices={invoices}             onSchedule={() => setModal("payment")} onPay={async (id) => {
              const payment = payments.find((item) => item.id === id);
              if (!payment) return;
              const updated = { ...payment, status: "Paid" as const, paidDate: new Date().toISOString().slice(0, 10) };
              if (await persist("payments", updated, "upsert")) {
                if (!supabaseConfigured) setPayments((current) => current.map((item) => item.id === id ? updated : item));
                notify("Payment status updated");
              }
            }} />
          )}
          {section === "AI Assistant" && <AIView />}
        </div>
      </main>

      {modal === "supplier" && (
        <SupplierModal onClose={() => setModal(null)} onSave={async (supplier) => {
          if (!await persist("suppliers", supplier)) return;
          if (!supabaseConfigured) setSuppliers((current) => [supplier, ...current]);
          setModal(null);
          notify("Supplier added successfully");
        }} />
      )}
      {modal === "request" && (
        <RequestModal onClose={() => setModal(null)} onSave={async (request) => {
          if (!await persist("purchase_requests", request)) return;
          if (!supabaseConfigured) setRequests((current) => [request, ...current]);
          setModal(null);
          notify("Purchase request created");
        }} />
      )}
      {modal === "quotation" && (
        <QuotationModal requests={approvedRequests} suppliers={suppliers.filter((supplier) => supplier.status === "Active")} existingQuotations={quotations} onClose={() => setModal(null)} onSave={async (quotation) => {
          if (!await persist("quotations", quotation)) return;
          if (!supabaseConfigured) setQuotations((current) => [quotation, ...current]);
          setModal(null);
          notify("Quotation recorded");
        }} />
      )}
      {modal === "rfq" && (
        <RfqModal requests={approvedRequests} suppliers={suppliers.filter((supplier) => supplier.status === "Active")} onClose={() => setModal(null)} onSave={async (rfq) => {
          if (!await persist("rfqs", rfq)) return;
          if (!supabaseConfigured) setRfqs((current) => [rfq, ...current]);
          setModal(null);
          notify("RFQ sent to selected suppliers");
        }} />
      )}
      {modal === "purchase-order" && (
        <PurchaseOrderModal quotations={approvedSelectionQuotes} requests={requests} suppliers={suppliers} onClose={() => setModal(null)} onSave={async (purchaseOrder) => {
          if (!await persist("purchase_orders", purchaseOrder)) return;
          if (!supabaseConfigured) setPurchaseOrders((current) => [purchaseOrder, ...current]);
          setModal(null);
          notify("Purchase order issued");
        }} />
      )}
      {modal === "goods-receipt" && (
        <GoodsReceiptModal purchaseOrders={issuedOrders} receipts={goodsReceipts} onClose={() => setModal(null)} onSave={async (receipt) => {
          if (!await persist("goods_receipts", receipt)) return;
          if (!supabaseConfigured) setGoodsReceipts((current) => [receipt, ...current]);
          setModal(null);
          notify("Goods receipt recorded");
        }} />
      )}
      {modal === "invoice" && (
        <InvoiceModal purchaseOrders={invoiceReadyOrders} receipts={goodsReceipts} onClose={() => setModal(null)} onSave={async (invoice) => {
          if (!await persist("invoices", invoice)) return;
          if (!supabaseConfigured) setInvoices((current) => [invoice, ...current]);
          setModal(null);
          notify("Invoice received and ready for verification");
        }} />
      )}
      {modal === "payment" && (
        <PaymentModal invoices={payableInvoices} onClose={() => setModal(null)} onSave={async (payment) => {
          if (!await persist("payments", payment)) return;
          if (!supabaseConfigured) setPayments((current) => [payment, ...current]);
          setModal(null);
          notify("Payment scheduled");
        }} />
      )}
      {authModal && <AuthModal onClose={() => setAuthModal(false)} notify={notify} onSignedIn={refreshRecords} />}
      {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
    </div>
  );
}

function Dashboard({ requests, suppliers, quotations, openSection }: {
  requests: PurchaseRequest[];
  suppliers: Supplier[];
  quotations: Quotation[];
  openSection: (section: Section) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<PurchaseRequest["status"] | null>(null);
  const approved = requests.filter((request) => request.status === "Approved").length;
  const spend = requests.reduce((sum, request) => sum + request.estimatedAmount, 0);
  const filteredRequests = statusFilter
    ? requests.filter((request) => request.status === statusFilter)
    : requests;
  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow">Overview</p><h1>Procurement Dashboard</h1></div>
        <button className="primary" onClick={() => openSection("Purchase Requests")}><FilePlus2 size={17} /> New request</button>
      </div>
      <div className="metric-grid">
        <Metric icon={FileCheck2} label="Approved requests" value={String(approved)} detail={`Of ${requests.length} total requests`} color="blue" />
        <Metric icon={Store} label="Active suppliers" value={String(suppliers.filter((item) => item.status === "Active").length)} detail={`${new Set(suppliers.map((item) => item.category)).size} supplier categories`} color="green" />
        <Metric icon={ShoppingCart} label="Open quotations" value={String(quotations.length)} detail="Available for comparison" color="amber" />
        <Metric icon={TrendingUp} label="Estimated spend" value={formatCurrency(spend)} detail={`Across ${requests.length} requests`} color="purple" />
      </div>
      <div className="insight-grid">
        <DepartmentSpendChart requests={requests} />
        <RequestStatusChart requests={requests} selectedStatus={statusFilter} onSelectStatus={(status) => setStatusFilter((current) => current === status ? null : status)} />
      </div>
      <QuotationAnalysisChart requests={requests} quotations={quotations} suppliers={suppliers} />
      <div className="dashboard-grid">
        <section className="panel activity-panel">
          <PanelHeading title={statusFilter ? `${statusFilter} requests` : "Recent activity"} action="View all" onAction={() => openSection("Purchase Requests")} />
          <div className="activity-list">
            {filteredRequests.slice(0, 5).map((request) => (
              <div className="activity-row" key={request.id}>
                <div className="activity-icon"><FileCheck2 size={16} /></div>
                <div><strong>{request.prNumber}</strong><span>{request.title}</span></div>
                <Status status={request.status} />
                <span className="row-date">{request.createdAt}</span>
              </div>
            ))}
            {filteredRequests.length === 0 && <p className="chart-empty">No requests match this status.</p>}
          </div>
        </section>
        <section className="panel lifecycle-panel">
          <PanelHeading title="Procurement lifecycle" action="Track" onAction={() => openSection("Approval Workflow")} />
          <div className="lifecycle">
            {["Requisition", "Approval", "Sourcing", "Quotation", "Comparison", "PO"].map((step, index) => (
              <div className={index < 4 ? "life-step complete" : "life-step"} key={step}>
                <div className="life-dot">{index < 4 ? "✓" : index + 1}</div>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

function Metric({ icon: Icon, label, value, detail, color }: { icon: typeof FileCheck2; label: string; value: string; detail: string; color: string }) {
  return (
    <section className="metric-card">
      <div className={`metric-icon ${color}`}><Icon size={20} /></div>
      <div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>
    </section>
  );
}

function DepartmentSpendChart({ requests }: { requests: PurchaseRequest[] }) {
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null);
  const departments = Array.from(
    requests.reduce((totals, request) => {
      const current = totals.get(request.department) ?? { amount: 0, count: 0 };
      totals.set(request.department, {
        amount: current.amount + request.estimatedAmount,
        count: current.count + 1,
      });
      return totals;
    }, new Map<string, { amount: number; count: number }>()),
    ([department, totals]) => ({ department, ...totals }),
  ).sort((a, b) => b.amount - a.amount);
  const maxAmount = Math.max(...departments.map((item) => item.amount), 1);
  const selected = departments.find((item) => item.department === selectedDepartment);

  return (
    <section className="panel chart-panel">
      <div className="chart-heading">
        <div><h2>Estimated request value</h2><span>By department · click a bar to focus</span></div>
        <span className="chart-total">{formatCurrency(departments.reduce((sum, item) => sum + item.amount, 0))}</span>
      </div>
      <div className="spend-bars">
        {departments.map((item) => (
          <button
            key={item.department}
            className={`spend-bar-row ${selectedDepartment === item.department ? "selected" : ""}`}
            onClick={() => setSelectedDepartment((current) => current === item.department ? null : item.department)}
            aria-pressed={selectedDepartment === item.department}
            title={`${item.department}: ${formatCurrency(item.amount)} across ${item.count} requests`}
          >
            <span className="spend-bar-label">{item.department}</span>
            <span className="spend-bar-track"><span className="spend-bar-fill" style={{ width: `${(item.amount / maxAmount) * 100}%` }} /></span>
            <span className="spend-bar-value">{formatCurrency(item.amount)}</span>
          </button>
        ))}
        {departments.length === 0 && <p className="chart-empty">No purchase requests yet.</p>}
      </div>
      <div className="chart-footnote">
        {selected
          ? `${selected.department}: ${selected.count} request${selected.count === 1 ? "" : "s"} · ${formatCurrency(selected.amount)} estimated`
          : "Values reflect request estimates, not approved or paid spend."}
      </div>
    </section>
  );
}

function RequestStatusChart({ requests, selectedStatus, onSelectStatus }: {
  requests: PurchaseRequest[];
  selectedStatus: PurchaseRequest["status"] | null;
  onSelectStatus: (status: PurchaseRequest["status"]) => void;
}) {
  const statuses: { status: PurchaseRequest["status"]; color: string }[] = [
    { status: "Approved", color: "var(--chart-approved)" },
    { status: "In Review", color: "var(--chart-review)" },
    { status: "Draft", color: "var(--chart-draft)" },
  ];
  const counts = statuses.map(({ status, color }) => ({
    status,
    color,
    count: requests.filter((request) => request.status === status).length,
  }));
  const total = requests.length;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <section className="panel chart-panel">
      <div className="chart-heading">
        <div><h2>Request pipeline</h2><span>Click a status to filter recent activity</span></div>
        <span className="chart-total">{total} total</span>
      </div>
      <div className="status-chart-content">
        <div className="status-donut">
          <svg viewBox="0 0 120 120" role="img" aria-label={`Purchase requests by status. ${total} total requests.`}>
            <circle className="donut-track" cx="60" cy="60" r={radius} />
            <g transform="rotate(-90 60 60)">
              {counts.map(({ status, color, count }) => {
                const length = total ? (count / total) * circumference : 0;
                const currentOffset = offset;
                offset += length;
                return (
                  <circle
                    key={status}
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke={color}
                    strokeWidth="13"
                    strokeDasharray={`${length} ${circumference - length}`}
                    strokeDashoffset={-currentOffset}
                    className={selectedStatus && selectedStatus !== status ? "donut-segment dimmed" : "donut-segment"}
                  />
                );
              })}
            </g>
          </svg>
          <div className="donut-center"><strong>{total}</strong><span>requests</span></div>
        </div>
        <div className="status-legend">
          {counts.map(({ status, color, count }) => (
            <button
              key={status}
              className={`status-legend-item ${selectedStatus === status ? "selected" : ""}`}
              onClick={() => onSelectStatus(status)}
              aria-pressed={selectedStatus === status}
            >
              <span className="legend-label"><i style={{ backgroundColor: color }} />{status}</span>
              <strong>{count}</strong>
            </button>
          ))}
        </div>
      </div>
      {selectedStatus && <button className="chart-reset" onClick={() => onSelectStatus(selectedStatus)}>Clear status filter</button>}
    </section>
  );
}

function QuotationAnalysisChart({ requests, quotations, suppliers }: {
  requests: PurchaseRequest[];
  quotations: Quotation[];
  suppliers: Supplier[];
}) {
  const eligibleRequests = requests.filter((request) => request.status === "Approved");
  const [selectedRequestId, setSelectedRequestId] = useState(eligibleRequests[0]?.id ?? "");
  const [focusedQuotationId, setFocusedQuotationId] = useState<string | null>(null);
  const [hoveredQuotationId, setHoveredQuotationId] = useState<string | null>(null);
  const activeRequest = eligibleRequests.find((request) => request.id === selectedRequestId) ?? eligibleRequests[0];
  const chartQuotes = activeRequest ? quotations.filter((quotation) => quotation.prId === activeRequest.id) : [];
  const focusedQuotation = chartQuotes.find((quotation) => quotation.id === hoveredQuotationId)
    ?? chartQuotes.find((quotation) => quotation.id === focusedQuotationId)
    ?? chartQuotes[0];
  const width = 640;
  const height = 280;
  const left = 72;
  const right = 580;
  const top = 22;
  const bottom = 225;
  const quotedPrices = chartQuotes.map((quote) => quote.quotedAmount);
  const rawMinPrice = quotedPrices.length ? Math.min(...quotedPrices) : 0;
  const rawMaxPrice = quotedPrices.length ? Math.max(...quotedPrices) : 1;
  const pricePadding = rawMinPrice === rawMaxPrice ? Math.max(rawMinPrice * 0.05, 1) : 0;
  const minPrice = Math.max(0, rawMinPrice - pricePadding);
  const maxPrice = rawMaxPrice + pricePadding;
  const maxDays = Math.max(10, Math.ceil(Math.max(...chartQuotes.map((quote) => quote.deliveryDays), 10) / 5) * 5);
  const priceRange = Math.max(maxPrice - minPrice, 1);
  const supplierColors = ["var(--chart-approved)", "var(--chart-purple)", "var(--chart-amber)", "var(--chart-teal)", "var(--chart-blue)"];

  function pointFor(quotation: Quotation) {
    return {
      x: left + ((quotation.quotedAmount - minPrice) / priceRange) * (right - left),
      y: bottom - (quotation.deliveryDays / maxDays) * (bottom - top),
    };
  }

  return (
    <section className="panel chart-panel quote-analysis-panel">
      <div className="chart-heading quote-chart-heading">
        <div><h2>Quotation trade-off</h2><span>Compare quoted price against delivery time · lower left is generally preferable</span></div>
        {eligibleRequests.length > 0 && (
          <select aria-label="Purchase request for quotation analysis" value={activeRequest?.id ?? ""} onChange={(event) => {
            setSelectedRequestId(event.target.value);
            setFocusedQuotationId(null);
            setHoveredQuotationId(null);
          }}>
            {eligibleRequests.map((request) => <option key={request.id} value={request.id}>{request.prNumber}</option>)}
          </select>
        )}
      </div>
      {!activeRequest ? <p className="chart-empty">An approved purchase request is needed to compare quotations.</p> : chartQuotes.length === 0 ? (
        <p className="chart-empty">No quotations have been recorded for {activeRequest.prNumber}.</p>
      ) : (
        <>
          <div className="scatter-wrap">
            <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Quotation chart comparing price and delivery time">
              {Array.from({ length: 5 }, (_, index) => {
                const fraction = index / 4;
                const y = bottom - fraction * (bottom - top);
                const days = Math.round(fraction * maxDays);
                const price = minPrice + fraction * (maxPrice - minPrice);
                const x = left + fraction * (right - left);
                return (
                  <g key={index} className="scatter-grid">
                    <line x1={left} y1={y} x2={right} y2={y} />
                    <text x={left - 12} y={y + 4} textAnchor="end">{days}d</text>
                    <line x1={x} y1={top} x2={x} y2={bottom} />
                    <text x={x} y={bottom + 20} textAnchor="middle">{formatCurrency(price)}</text>
                  </g>
                );
              })}
              <line className="scatter-axis" x1={left} y1={top} x2={left} y2={bottom} />
              <line className="scatter-axis" x1={left} y1={bottom} x2={right} y2={bottom} />
              <text className="scatter-axis-label" x={(left + right) / 2} y="270" textAnchor="middle">Quoted price (USD)</text>
              <text className="scatter-axis-label" transform={`translate(18 ${(top + bottom) / 2}) rotate(-90)`} textAnchor="middle">Delivery time</text>
              {chartQuotes.map((quotation, index) => {
                const point = pointFor(quotation);
                const supplierName = suppliers.find((supplier) => supplier.id === quotation.supplierId)?.name ?? quotation.supplierId;
                return (
                  <g
                    key={quotation.id}
                    className={`scatter-point ${focusedQuotation?.id === quotation.id ? "focused" : ""}`}
                    tabIndex={0}
                    role="button"
                    aria-label={`${supplierName}: ${formatCurrency(quotation.quotedAmount)}, ${quotation.deliveryDays} days delivery`}
                    onMouseEnter={() => setHoveredQuotationId(quotation.id)}
                    onMouseLeave={() => setHoveredQuotationId(null)}
                    onFocus={() => setHoveredQuotationId(quotation.id)}
                    onBlur={() => setHoveredQuotationId(null)}
                    onClick={() => setFocusedQuotationId(quotation.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setFocusedQuotationId(quotation.id);
                      }
                    }}
                  >
                    <circle cx={point.x} cy={point.y} r="8" fill={supplierColors[index % supplierColors.length]} />
                    <text x={Math.min(point.x + 11, right - 6)} y={Math.max(point.y - 11, top + 8)}>{supplierName}</text>
                  </g>
                );
              })}
            </svg>
          </div>
          {focusedQuotation && (
            <div className="quote-insight">
              <strong>{suppliers.find((supplier) => supplier.id === focusedQuotation.supplierId)?.name ?? focusedQuotation.supplierId}</strong>
              <span>{formatCurrency(focusedQuotation.quotedAmount)} total</span>
              <span>{focusedQuotation.deliveryDays} days delivery</span>
              <span>{focusedQuotation.paymentTerms}</span>
            </div>
          )}
          <p className="chart-footnote">Hover or focus a point for quote details. The visualization supports comparison; it does not select or approve a supplier.</p>
        </>
      )}
    </section>
  );
}

function PanelHeading({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <div className="panel-heading"><h2>{title}</h2>{action && <button onClick={onAction}>{action}</button>}</div>;
}

function SuppliersView({ suppliers, onAdd }: { suppliers: Supplier[]; onAdd: () => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const categories = Array.from(new Set(suppliers.map((supplier) => supplier.category)));
  const visibleSuppliers = suppliers.filter((supplier) => {
    const matchesQuery = `${supplier.name} ${supplier.email} ${supplier.category}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (category === "All categories" || supplier.category === category);
  });
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Vendor network</p><h1>Suppliers</h1></div><button className="primary" onClick={onAdd}><Store size={17} /> Add supplier</button></div>
      <section className="panel table-panel">
        <div className="table-toolbar">
          <div className="filter-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search suppliers" /></div>
          <label className="filter-select-label"><span className="sr-only">Supplier category</span><select className="secondary" value={category} onChange={(event) => setCategory(event.target.value)}><option>All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
        </div>
        <div className="table-scroll"><table><thead><tr><th>Supplier</th><th>Category</th><th>Email</th><th>Rating</th><th>Status</th></tr></thead><tbody>
          {visibleSuppliers.map((supplier) => (
            <tr key={supplier.id}>
              <td><div className="supplier-cell"><div className="supplier-logo">{supplier.name.slice(0, 2).toUpperCase()}</div><div><strong>{supplier.name}</strong><span>{supplier.id}</span></div></div></td>
              <td>{supplier.category}</td><td>{supplier.email}</td><td><span className="rating">★ {supplier.rating}</span></td>
              <td><span className={`badge ${supplier.status.toLowerCase()}`}>{supplier.status}</span></td>
            </tr>
          ))}
          {visibleSuppliers.length === 0 && <tr><td colSpan={5} className="table-empty">No suppliers match the current filters.</td></tr>}
        </tbody></table></div>
      </section>
    </>
  );
}

function RequestsView({ requests, approvals, onAdd, onSubmit }: { requests: PurchaseRequest[]; approvals: Approval[]; onAdd: () => void; onSubmit: (request: PurchaseRequest) => void }) {
  const [query, setQuery] = useState("");
  const visibleRequests = requests.filter((request) => `${request.prNumber} ${request.title} ${request.department} ${request.requester}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Requisition control</p><h1>Purchase Requests</h1></div><button className="primary" onClick={onAdd}><FilePlus2 size={17} /> Create request</button></div>
      <section className="panel table-panel">
        <div className="table-toolbar"><div className="filter-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search PR number or title" /></div></div>
        <div className="table-scroll"><table><thead><tr><th>PR number</th><th>Request</th><th>Department</th><th>Required by</th><th>Estimate</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {visibleRequests.map((request) => {
            const hasPendingApproval = approvals.some((approval) => approval.transactionType === "Purchase Requisition" && approval.transactionId === request.id && approval.status === "Pending");
            return (
            <tr key={request.id}>
              <td><strong className="pr-link">{request.prNumber}</strong></td><td><strong>{request.title}</strong><span className="cell-subtext">{request.requester}</span></td><td>{request.department}</td>
              <td>{request.requiredBy}</td><td>{formatCurrency(request.estimatedAmount)}</td><td><Status status={request.status} /></td>
              <td>{(request.status === "Draft" || request.status === "Rejected") && !hasPendingApproval ? <button className="table-button approve" onClick={() => onSubmit(request)}>{request.status === "Rejected" ? "Resubmit" : "Submit"}</button> : hasPendingApproval ? <span className="cell-subtext">Awaiting approval</span> : "—"}</td>
            </tr>
            );
          })}
          {visibleRequests.length === 0 && <tr><td colSpan={7} className="table-empty">No requests match your search.</td></tr>}
        </tbody></table></div>
      </section>
    </>
  );
}

function QuotationsView({ quotations, requests, suppliers, onAdd }: { quotations: Quotation[]; requests: PurchaseRequest[]; suppliers: Supplier[]; onAdd: () => void }) {
  const [query, setQuery] = useState("");
  const supplierMap = new Map(suppliers.map((supplier) => [supplier.id, supplier]));
  const requestMap = new Map(requests.map((request) => [request.id, request]));
  const canAdd = requests.some((request) => suppliers.some((supplier) =>
    supplier.status === "Active"
    && !quotations.some((quotation) => quotation.prId === request.id && quotation.supplierId === supplier.id),
  ));
  const visibleQuotations = quotations.filter((quotation) => {
    const supplier = supplierMap.get(quotation.supplierId)?.name ?? "";
    const prNumber = requestMap.get(quotation.prId)?.prNumber ?? quotation.prId;
    return `${quotation.id} ${supplier} ${prNumber}`.toLowerCase().includes(query.toLowerCase());
  });
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Sourcing</p><h1>Quotations</h1></div><button className="primary" onClick={onAdd} disabled={!canAdd}><ShoppingCart size={17} /> Record quotation</button></div>
      {requests.length === 0 ? <EmptyState title="No approved requests" text="A quotation can only be linked to an approved purchase request." /> : (
        <section className="panel table-panel">
          <div className="table-toolbar"><div className="filter-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search quotations" /></div></div>
          <div className="table-scroll"><table><thead><tr><th>Quotation</th><th>PR / Supplier</th><th>Total</th><th>Delivery</th><th>Payment</th><th>Valid until</th></tr></thead><tbody>
            {visibleQuotations.map((quotation) => (
              <tr key={quotation.id}>
                <td><strong>{quotation.id}</strong></td><td><strong>{supplierMap.get(quotation.supplierId)?.name ?? "Unknown supplier"}</strong><span className="cell-subtext">{requestMap.get(quotation.prId)?.prNumber ?? quotation.prId}</span></td>
                <td><strong>{formatCurrency(quotation.quotedAmount)}</strong></td><td>{quotation.deliveryDays} days</td><td>{quotation.paymentTerms}</td><td>{quotation.validUntil}</td>
              </tr>
            ))}
            {visibleQuotations.length === 0 && <tr><td colSpan={6} className="table-empty">No quotations match your search.</td></tr>}
          </tbody></table></div>
        </section>
      )}
    </>
  );
}

function ComparisonView({ quotations, requests, suppliers, approvals, notify, onSubmitSelection }: {
  quotations: Quotation[];
  requests: PurchaseRequest[];
  suppliers: Supplier[];
  approvals: Approval[];
  notify: (message: string) => void;
  onSubmitSelection: (quotation: Quotation) => void;
}) {
  const [selectedQuotationId, setSelectedQuotationId] = useState<string | null>(null);
  const eligibleRequests = requests.filter((request) => request.status === "Approved");
  const [selectedPrId, setSelectedPrId] = useState(eligibleRequests[0]?.id ?? "");
  const activePr = eligibleRequests.find((request) => request.id === selectedPrId) ?? eligibleRequests[0];
  const compared = quotations.filter((quotation) => quotation.prId === activePr?.id);
  const lowest = compared.length ? Math.min(...compared.map((quotation) => quotation.quotedAmount)) : 0;
  const selectedQuotation = compared.find((quotation) => quotation.id === selectedQuotationId);
  const activeSelectionApproval = approvals.find((approval) =>
    approval.transactionType === "Supplier Selection"
    && compared.some((quotation) => quotation.id === approval.transactionId)
    && (approval.status === "Pending" || approval.status === "Approved"),
  );

  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Authorized evaluation</p><h1>Comparative Statement</h1></div><button className="primary" disabled={!selectedQuotation || Boolean(activeSelectionApproval)} onClick={() => {
        if (selectedQuotation) onSubmitSelection(selectedQuotation);
        else notify("Select a supplier quotation first");
      }}><FileCheck2 size={17} /> {activeSelectionApproval?.status === "Approved" ? "Selection approved" : activeSelectionApproval ? "Awaiting approval" : "Submit selection"}</button></div>
      {activePr ? (
        <section className="panel comparison-panel">
          <div className="comparison-header"><div><span>Comparing for</span><strong>{activePr.prNumber} — {activePr.title}</strong></div>
            <div className="comparison-controls">
              {eligibleRequests.length > 1 && <select aria-label="Purchase request for comparison" value={activePr.id} onChange={(event) => {
                setSelectedPrId(event.target.value);
                setSelectedQuotationId(null);
              }}>{eligibleRequests.map((request) => <option key={request.id} value={request.id}>{request.prNumber}</option>)}</select>}
              <span className="badge approved">Approved PR</span>
            </div>
          </div>
          <div className="quote-cards">
            {compared.map((quotation) => {
              const supplier = suppliers.find((item) => item.id === quotation.supplierId);
              return (
                <article className={quotation.quotedAmount === lowest ? "quote-card recommended" : "quote-card"} key={quotation.id}>
                  {quotation.quotedAmount === lowest && <div className="value-label">Lowest price</div>}
                  <div className="quote-supplier"><div className="supplier-logo">{supplier?.name.slice(0, 2).toUpperCase()}</div><div><strong>{supplier?.name}</strong><span>{supplier?.rating} supplier rating</span></div></div>
                  <div className="quote-main"><span>Quoted total</span><strong>{formatCurrency(quotation.quotedAmount)}</strong></div>
                  <div className="quote-facts"><div><span>Delivery</span><strong>{quotation.deliveryDays} days</strong></div><div><span>Payment</span><strong>{quotation.paymentTerms}</strong></div></div>
                  <button className={`secondary full ${selectedQuotationId === quotation.id ? "selected-quote" : ""}`} aria-pressed={selectedQuotationId === quotation.id} onClick={() => setSelectedQuotationId(quotation.id)}>
                    {selectedQuotationId === quotation.id ? "Selected supplier" : "Select supplier"}
                  </button>
                </article>
              );
            })}
          </div>
          <div className="decision-note"><Bot size={18} /><p><strong>Decision safeguard</strong> Lowest price is not the automatic winner. Evaluate delivery, payment terms, supplier risk and your authorization policy.</p></div>
        </section>
      ) : <EmptyState title="No approved PR available" text="Only approved purchase requests can enter comparative evaluation." />}
    </>
  );
}

function AIView() {
  const [messages, setMessages] = useState<{ role: "assistant" | "user"; text: string }[]>([
    { role: "assistant", text: "I can analyze quotations, flag sourcing risks, and summarize comparison factors. I cannot approve or execute a procurement decision." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    if (!input.trim()) return;
    const question = input.trim();
    setMessages((current) => [...current, { role: "user", text: question }]);
    setInput("");
    setLoading(true);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: question,
          context: "PR-2026-001: three quotations — Apex Industrial $46,400 / 12 days / Net 30; BluePeak Solutions $44,100 / 18 days / Net 45; Cedar Components $47,800 / 9 days / Net 30.",
        }),
      });
      const data = await response.json();
      setMessages((current) => [...current, { role: "assistant", text: data.message }]);
    } catch {
      setMessages((current) => [...current, { role: "assistant", text: "The assistant is currently unavailable. Please try again." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Decision support</p><h1>AI Assistant</h1></div><span className="ai-status"><span /> OpenRouter connected in demo mode</span></div>
      <section className="panel chat-panel">
        <div className="chat-header"><div className="bot-avatar"><Bot size={20} /></div><div><strong>Procurement Advisor</strong><span>Analysis only · No approval authority</span></div></div>
        <div className="chat-messages">
          {messages.map((message, index) => <div className={`chat-message ${message.role}`} key={index}><div>{message.text}</div></div>)}
          {loading && <div className="chat-message assistant"><div className="typing"><span /><span /><span /></div></div>}
        </div>
        <div className="chat-input"><input value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void send(); }} placeholder="Ask about supplier risk, terms, or a quote..." /><button onClick={() => void send()} aria-label="Send message"><Send size={17} /></button></div>
      </section>
    </>
  );
}

function Status({ status }: { status: PurchaseRequest["status"] }) {
  return <span className={`badge ${status.toLowerCase().replace(" ", "-")}`}>{status}</span>;
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return <section className="empty-state"><div><PackageCheck size={24} /></div><h2>{title}</h2><p>{text}</p></section>;
}

function RfqView({ rfqs, requests, suppliers, onCreate }: { rfqs: Rfq[]; requests: PurchaseRequest[]; suppliers: Supplier[]; onCreate: () => void }) {
  const [query, setQuery] = useState("");
  const visibleRfqs = rfqs.filter((rfq) => {
    const pr = requests.find((request) => request.id === rfq.prId)?.prNumber ?? rfq.prId;
    return `${rfq.rfqNumber} ${pr} ${rfq.status}`.toLowerCase().includes(query.toLowerCase());
  });
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Request for quotation</p><h1>RFQ Management</h1></div><button className="primary" onClick={onCreate} disabled={!requests.length || !suppliers.some((supplier) => supplier.status === "Active")}><Send size={17} /> Create RFQ</button></div>
      <section className="panel table-panel">
        <div className="table-toolbar"><div className="filter-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search RFQs" /></div></div>
        <div className="table-scroll"><table><thead><tr><th>RFQ number</th><th>Purchase request</th><th>Invited suppliers</th><th>Response due</th><th>Status</th></tr></thead><tbody>
          {visibleRfqs.map((rfq) => (
            <tr key={rfq.id}>
              <td><strong className="pr-link">{rfq.rfqNumber}</strong></td>
              <td>{requests.find((request) => request.id === rfq.prId)?.prNumber ?? rfq.prId}</td>
              <td>{rfq.supplierIds.map((id) => suppliers.find((supplier) => supplier.id === id)?.name).filter(Boolean).join(", ")}</td>
              <td>{rfq.responseDue}</td>
              <td><span className={`badge ${rfq.status.toLowerCase()}`}>{rfq.status}</span></td>
            </tr>
          ))}
          {visibleRfqs.length === 0 && <tr><td colSpan={5} className="table-empty">No RFQs match your search.</td></tr>}
        </tbody></table></div>
      </section>
    </>
  );
}

function ApprovalView({ approvals, onDecision }: { approvals: Approval[]; onDecision: (id: string, status: ApprovalStatus) => void }) {
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Authorized workflow</p><h1>Approval Workflow</h1></div><span className="ai-status"><span /> Decisions require authority</span></div>
      <section className="panel table-panel">
        <div className="table-scroll"><table><thead><tr><th>Request</th><th>Transaction</th><th>Requester</th><th>Submitted</th><th>Decision</th><th>Action</th></tr></thead><tbody>
          {approvals.map((approval) => (
            <tr key={approval.id}>
              <td><strong>{approval.id}</strong></td>
              <td><strong>{approval.transactionType}</strong><span className="cell-subtext">{approval.transactionId}</span></td>
              <td>{approval.requester}</td><td>{approval.submittedAt}</td>
              <td><span className={`badge ${approval.status.toLowerCase()}`}>{approval.status}</span></td>
              <td>
                {approval.status === "Pending" ? (
                  <div className="table-actions">
                    <button className="table-button approve" onClick={() => onDecision(approval.id, "Approved")}>Approve</button>
                    <button className="table-button reject" onClick={() => onDecision(approval.id, "Rejected")}>Reject</button>
                  </div>
                ) : <span className="cell-subtext">{approval.approver}</span>}
              </td>
            </tr>
          ))}
        </tbody></table></div>
      </section>
    </>
  );
}

function PurchaseOrdersView({ purchaseOrders, requests, suppliers, quotations, onIssue }: { purchaseOrders: PurchaseOrder[]; requests: PurchaseRequest[]; suppliers: Supplier[]; quotations: Quotation[]; onIssue: () => void }) {
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Supplier commitment</p><h1>Purchase Orders</h1></div><button className="primary" onClick={onIssue}><Landmark size={17} /> Issue PO</button></div>
      {purchaseOrders.length === 0 ? <EmptyState title="No purchase orders" text="A purchase order requires an approved supplier selection." /> : (
        <section className="panel table-panel">
          <div className="table-scroll"><table><thead><tr><th>PO number</th><th>Purchase request</th><th>Supplier</th><th>Quotation</th><th>Amount</th><th>Status</th></tr></thead><tbody>
            {purchaseOrders.map((po) => (
              <tr key={po.id}>
                <td><strong className="pr-link">{po.poNumber}</strong></td>
                <td>{requests.find((request) => request.id === po.prId)?.prNumber ?? po.prId}</td>
                <td>{suppliers.find((supplier) => supplier.id === po.supplierId)?.name ?? po.supplierId}</td>
                <td>{quotations.find((quotation) => quotation.id === po.quotationId)?.id ?? po.quotationId}</td>
                <td><strong>{formatCurrency(po.amount)}</strong></td>
                <td><span className={`badge ${po.status.toLowerCase().replace(" ", "-")}`}>{po.status}</span></td>
              </tr>
            ))}
          </tbody></table></div>
        </section>
      )}
    </>
  );
}

function GoodsReceiptView({ receipts, purchaseOrders, onReceive }: { receipts: GoodsReceipt[]; purchaseOrders: PurchaseOrder[]; onReceive: () => void }) {
  const receivableOrders = purchaseOrders.filter((order) => order.status === "Issued" && (receipts.filter((receipt) => receipt.poId === order.id).reduce((sum, receipt) => sum + receipt.quantityReceived, 0) < (receipts.find((receipt) => receipt.poId === order.id)?.quantityExpected ?? 24)));
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Physical receipt</p><h1>Goods Receipt</h1></div><button className="primary" onClick={onReceive} disabled={!receivableOrders.length}><PackagePlus size={17} /> Record receipt</button></div>
      <section className="panel table-panel">
        <div className="table-scroll"><table><thead><tr><th>Receipt</th><th>Purchase order</th><th>Received date</th><th>Quantity</th><th>Received by</th><th>Status</th></tr></thead><tbody>
          {receipts.map((receipt) => (
            <tr key={receipt.id}>
              <td><strong className="pr-link">{receipt.receiptNumber}</strong></td>
              <td>{purchaseOrders.find((po) => po.id === receipt.poId)?.poNumber ?? receipt.poId}</td>
              <td>{receipt.receivedDate}</td>
              <td>{receipt.quantityReceived} / {receipt.quantityExpected}</td>
              <td>{receipt.receivedBy}</td>
              <td><span className={`badge ${receipt.status.toLowerCase().replace(" ", "-")}`}>{receipt.status}</span></td>
            </tr>
          ))}
        </tbody></table></div>
      </section>
    </>
  );
}

function InvoiceView({ invoices, purchaseOrders, receipts, suppliers, onAdd, onVerify }: { invoices: Invoice[]; purchaseOrders: PurchaseOrder[]; receipts: GoodsReceipt[]; suppliers: Supplier[]; onAdd: () => void; onVerify: (id: string) => void }) {
  const canReceiveInvoice = purchaseOrders.some((po) => po.status === "Issued" && receipts.some((receipt) => receipt.poId === po.id && receipt.status === "Received"));
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Three-way validation</p><h1>Invoice Verification</h1></div><button className="primary" onClick={onAdd} disabled={!canReceiveInvoice}><FilePlus2 size={17} /> Receive invoice</button></div>
      <section className="panel table-panel">
        <div className="table-scroll"><table><thead><tr><th>Invoice</th><th>Supplier</th><th>PO / Goods receipt</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {invoices.map((invoice) => {
            const po = purchaseOrders.find((order) => order.id === invoice.poId);
            const receipt = receipts.find((item) => item.id === invoice.receiptId);
            const recordsLinked = Boolean(po?.status === "Issued" && receipt?.status === "Received" && receipt.poId === po.id);
            return (
              <tr key={invoice.id}>
                <td><strong className="pr-link">{invoice.invoiceNumber}</strong><span className="cell-subtext">{invoice.invoiceDate}</span></td>
                <td>{suppliers.find((supplier) => supplier.id === invoice.supplierId)?.name ?? invoice.supplierId}</td>
                <td>{purchaseOrders.find((po) => po.id === invoice.poId)?.poNumber ?? invoice.poId}<span className="cell-subtext">{receipts.find((receipt) => receipt.id === invoice.receiptId)?.receiptNumber ?? invoice.receiptId}</span></td>
                <td><strong>{formatCurrency(invoice.invoiceAmount)}</strong></td>
                <td><span className={`badge ${invoice.status.toLowerCase()}`}>{invoice.status}</span></td>
                <td>{invoice.status === "Verified" ? <span className="cell-subtext">Validated</span> : <button className={`table-button ${po && sameMoney(po.amount, invoice.invoiceAmount) && po.supplierId === invoice.supplierId ? "approve" : "reject"}`} disabled={!recordsLinked} onClick={() => onVerify(invoice.id)}>{po && sameMoney(po.amount, invoice.invoiceAmount) && po.supplierId === invoice.supplierId ? "Verify" : "Review discrepancy"}</button>}</td>
              </tr>
            );
          })}
        </tbody></table></div>
      </section>
    </>
  );
}

function PaymentView({ payments, invoices, onSchedule, onPay }: { payments: Payment[]; invoices: Invoice[]; onSchedule: () => void; onPay: (id: string) => void }) {
  const hasPayableInvoice = invoices.some((invoice) => invoice.status === "Verified" && !payments.some((payment) => payment.invoiceId === invoice.id));
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Accounts payable</p><h1>Payment Process</h1></div><button className="primary" onClick={onSchedule} disabled={!hasPayableInvoice}><CreditCard size={17} /> Schedule payment</button></div>
      <section className="panel table-panel">
        <div className="table-scroll"><table><thead><tr><th>Payment</th><th>Invoice</th><th>Amount</th><th>Due date</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {payments.map((payment) => {
            const invoiceVerified = invoices.find((invoice) => invoice.id === payment.invoiceId)?.status === "Verified";
            return (
              <tr key={payment.id}>
                <td><strong className="pr-link">{payment.paymentReference}</strong></td>
                <td>{invoices.find((invoice) => invoice.id === payment.invoiceId)?.invoiceNumber ?? payment.invoiceId}</td>
                <td><strong>{formatCurrency(payment.amount)}</strong></td>
                <td>{payment.dueDate}</td>
                <td><span className={`badge ${payment.status.toLowerCase()}`}>{payment.status}</span></td>
                <td>{payment.status === "Paid" ? <span className="cell-subtext">Paid {payment.paidDate}</span> : <button className="table-button approve" disabled={!invoiceVerified} onClick={() => onPay(payment.id)}>Mark paid</button>}</td>
              </tr>
            );
          })}
        </tbody></table></div>
      </section>
    </>
  );
}

function AuthModal({ onClose, notify, onSignedIn }: { onClose: () => void; notify: (message: string) => void; onSignedIn: () => Promise<boolean> }) {
  const [activeTab, setActiveTab] = useState<"sign-in" | "create-account">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "status"; message: string } | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setFeedback(null);

    if (activeTab === "create-account") {
      if (password.length < 8) {
        setFeedback({ type: "error", message: "Password must be at least 8 characters." });
        return;
      }
      if (password !== confirmPassword) {
        setFeedback({ type: "error", message: "Passwords do not match." });
        return;
      }
    }

    const supabase = createClient();
    if (!supabase) {
      setFeedback({ type: "error", message: "Add Supabase credentials to enable workspace authentication." });
      return;
    }

    setIsLoading(true);
    try {
      if (activeTab === "sign-in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setFeedback({ type: "error", message: error.message });
          return;
        }
        if (await onSignedIn()) {
          notify("Signed in successfully");
          onClose();
        } else {
          setFeedback({ type: "error", message: "You are signed in, but the workspace could not be loaded." });
        }
        return;
      }

      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setFeedback({ type: "error", message: error.message });
        return;
      }

      if (data.session) {
        if (await onSignedIn()) {
          notify("Account created and signed in successfully");
          onClose();
        } else {
          setFeedback({ type: "error", message: "Your account was created, but the workspace could not be loaded." });
        }
      } else {
        setFeedback({ type: "status", message: "Account created. Check your email to confirm your account before signing in." });
        setPassword("");
        setConfirmPassword("");
      }
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Authentication failed. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Modal title="Workspace sign in" onClose={onClose}>
      <div className="auth-tabs" role="tablist" aria-label="Workspace authentication">
        <button
          id="sign-in-tab"
          type="button"
          role="tab"
          aria-selected={activeTab === "sign-in"}
          aria-controls="auth-form"
          className={activeTab === "sign-in" ? "auth-tab active" : "auth-tab"}
          onClick={() => { setActiveTab("sign-in"); setFeedback(null); }}
        >Sign in</button>
        <button
          id="create-account-tab"
          type="button"
          role="tab"
          aria-selected={activeTab === "create-account"}
          aria-controls="auth-form"
          className={activeTab === "create-account" ? "auth-tab active" : "auth-tab"}
          onClick={() => { setActiveTab("create-account"); setFeedback(null); }}
        >Create account</button>
      </div>
      <form id="auth-form" role="tabpanel" aria-labelledby={activeTab === "sign-in" ? "sign-in-tab" : "create-account-tab"} onSubmit={(event) => void submit(event)}>
        <div className="form-grid">
          <label className="full-field">Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" autoComplete="email" disabled={isLoading} /></label>
          <label className="full-field">Password<input required type="password" minLength={activeTab === "create-account" ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" autoComplete={activeTab === "sign-in" ? "current-password" : "new-password"} disabled={isLoading} /></label>
          {activeTab === "create-account" && (
            <label className="full-field">Confirm password<input required type="password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="••••••••" autoComplete="new-password" disabled={isLoading} /></label>
          )}
        </div>
        {feedback && <p className={`auth-feedback ${feedback.type}`} role={feedback.type === "error" ? "alert" : "status"}>{feedback.message}</p>}
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onClose} disabled={isLoading}>Cancel</button>
          <button type="submit" className="primary" disabled={isLoading}>{isLoading ? (activeTab === "sign-in" ? "Signing in..." : "Creating account...") : activeTab === "sign-in" ? "Sign in" : "Create account"}</button>
        </div>
      </form>
    </Modal>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

function sameMoney(left: number, right: number) {
  return Math.round(left * 100) === Math.round(right * 100);
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}>
        <div className="modal-heading"><h2 id="modal-title">{title}</h2><button onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        {children}
      </div>
    </div>
  );
}

function SupplierModal({ onClose, onSave }: { onClose: () => void; onSave: (supplier: Supplier) => void }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("IT Hardware");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  return (
    <Modal title="Add supplier" onClose={onClose}>
      <form onSubmit={(event) => {
        event.preventDefault();
        onSave({ id: createLocalSequence("SUP"), name, category, email, phone, rating: 0, status: "Pending" });
      }}>
        <div className="form-grid">
          <label>Supplier name<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Acme Suppliers" /></label>
          <label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}><option>IT Hardware</option><option>IT Services</option><option>Office Supplies</option><option>Manufacturing</option></select></label>
          <label>Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="contact@company.com" /></label>
          <label>Phone<input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+1 555 0000" /></label>
        </div>
        <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary">Add supplier</button></div>
      </form>
    </Modal>
  );
}

function RequestModal({ onClose, onSave }: { onClose: () => void; onSave: (request: PurchaseRequest) => void }) {
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("Engineering");
  const [requester, setRequester] = useState("");
  const [requiredBy, setRequiredBy] = useState("");
  const [amount, setAmount] = useState("");

  return (
    <Modal title="Create purchase request" onClose={onClose}>
      <form onSubmit={(event) => {
        event.preventDefault();
        const id = createLocalSequence("PR");
        onSave({ id, prNumber: `PR-${new Date().getFullYear()}-${id.slice(-6).toUpperCase()}`, title, department, requester, requiredBy, status: "Draft", estimatedAmount: Number(amount), budgetStatus: "Within budget", createdAt: new Date().toISOString().slice(0, 10) });
      }}>
        <div className="form-grid">
          <label className="full-field">Request title<input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Describe what is needed" /></label>
          <label>Department<select value={department} onChange={(event) => setDepartment(event.target.value)}><option>Engineering</option><option>IT Security</option><option>Facilities</option><option>Operations</option></select></label>
          <label>Requester<input required value={requester} onChange={(event) => setRequester(event.target.value)} placeholder="Full name" /></label>
          <label>Required by<input required type="date" value={requiredBy} onChange={(event) => setRequiredBy(event.target.value)} /></label>
          <label>Estimated amount (USD)<input required type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="25000" /></label>
        </div>
        <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary">Create draft</button></div>
      </form>
    </Modal>
  );
}

function QuotationModal({ requests, suppliers, existingQuotations, onClose, onSave }: { requests: PurchaseRequest[]; suppliers: Supplier[]; existingQuotations: Quotation[]; onClose: () => void; onSave: (quotation: Quotation) => void }) {
  const [prId, setPrId] = useState(requests[0]?.id ?? "");
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("Net 30");
  const [validUntil, setValidUntil] = useState("");
  const availableSuppliers = suppliers.filter((supplier) => !existingQuotations.some((quotation) => quotation.prId === prId && quotation.supplierId === supplier.id));
  const selectedSupplierId = availableSuppliers.some((supplier) => supplier.id === supplierId) ? supplierId : availableSuppliers[0]?.id ?? "";

  return (
    <Modal title="Record quotation" onClose={onClose}>
      <form onSubmit={(event) => {
        event.preventDefault();
        onSave({ id: createLocalSequence("QT"), prId, supplierId: selectedSupplierId, quotedAmount: Number(amount), deliveryDays: Number(deliveryDays), paymentTerms, validUntil, receivedAt: new Date().toISOString().slice(0, 10) });
      }}>
        <div className="form-grid">
          <label>Approved purchase request<select value={prId} onChange={(event) => setPrId(event.target.value)}>{requests.map((request) => <option value={request.id} key={request.id}>{request.prNumber} — {request.title}</option>)}</select></label>
          <label>Supplier<select required value={selectedSupplierId} onChange={(event) => setSupplierId(event.target.value)}>{availableSuppliers.map((supplier) => <option value={supplier.id} key={supplier.id}>{supplier.name}</option>)}</select></label>
          <label>Quoted total (USD)<input required type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
          <label>Delivery (days)<input required type="number" min="1" value={deliveryDays} onChange={(event) => setDeliveryDays(event.target.value)} /></label>
          <label>Payment terms<select value={paymentTerms} onChange={(event) => setPaymentTerms(event.target.value)}><option>Net 15</option><option>Net 30</option><option>Net 45</option><option>Net 60</option></select></label>
          <label>Valid until<input required type="date" value={validUntil} onChange={(event) => setValidUntil(event.target.value)} /></label>
        </div>
        <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary" disabled={!prId || !selectedSupplierId}>Record quotation</button></div>
      </form>
    </Modal>
  );
}

function RfqModal({ requests, suppliers, onClose, onSave }: { requests: PurchaseRequest[]; suppliers: Supplier[]; onClose: () => void; onSave: (rfq: Rfq) => void }) {
  const [prId, setPrId] = useState(requests[0]?.id ?? "");
  const [supplierIds, setSupplierIds] = useState<string[]>([]);
  const [responseDue, setResponseDue] = useState("");

  return (
    <Modal title="Create request for quotation" onClose={onClose}>
      <form onSubmit={(event) => {
        event.preventDefault();
        const sequence = createLocalSequence("RFQ");
        onSave({
          id: sequence,
          rfqNumber: `RFQ-${new Date().getFullYear()}-${sequence.slice(-6).toUpperCase()}`,
          prId,
          supplierIds,
          issueDate: new Date().toISOString().slice(0, 10),
          responseDue,
          status: "Sent",
        });
      }}>
        <div className="form-grid">
          <label className="full-field">Approved purchase request<select required value={prId} onChange={(event) => setPrId(event.target.value)}>{requests.map((request) => <option key={request.id} value={request.id}>{request.prNumber} — {request.title}</option>)}</select></label>
          <label className="full-field">Response due<input required type="date" min={new Date().toISOString().slice(0, 10)} value={responseDue} onChange={(event) => setResponseDue(event.target.value)} /></label>
          <fieldset className="supplier-picker full-field">
            <legend>Invite suppliers</legend>
            {suppliers.map((supplier) => (
              <label className="check-option" key={supplier.id}>
                <input type="checkbox" checked={supplierIds.includes(supplier.id)} onChange={(event) => {
                  setSupplierIds((current) => event.target.checked ? [...current, supplier.id] : current.filter((id) => id !== supplier.id));
                }} />
                <span>{supplier.name}<small>{supplier.category}</small></span>
              </label>
            ))}
          </fieldset>
        </div>
        <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary" disabled={!prId || !supplierIds.length}>Send RFQ</button></div>
      </form>
    </Modal>
  );
}

function PurchaseOrderModal({ quotations, requests, suppliers, onClose, onSave }: { quotations: Quotation[]; requests: PurchaseRequest[]; suppliers: Supplier[]; onClose: () => void; onSave: (purchaseOrder: PurchaseOrder) => void }) {
  const [quotationId, setQuotationId] = useState(quotations[0]?.id ?? "");
  const quotation = quotations.find((item) => item.id === quotationId);
  const supplier = quotation && suppliers.find((item) => item.id === quotation.supplierId);
  const request = quotation && requests.find((item) => item.id === quotation.prId);

  return (
    <Modal title="Issue purchase order" onClose={onClose}>
      {quotations.length ? (
        <form onSubmit={(event) => {
          event.preventDefault();
          if (!quotation) return;
          const sequence = createLocalSequence("PO");
          onSave({
            id: sequence,
            poNumber: `PO-${new Date().getFullYear()}-${sequence.slice(-6).toUpperCase()}`,
            prId: quotation.prId,
            supplierId: quotation.supplierId,
            quotationId: quotation.id,
            amount: quotation.quotedAmount,
            issueDate: new Date().toISOString().slice(0, 10),
            status: "Issued",
          });
        }}>
          <div className="form-grid">
            <label className="full-field">Approved supplier selection<select value={quotationId} onChange={(event) => setQuotationId(event.target.value)}>{quotations.map((item) => (
              <option key={item.id} value={item.id}>{suppliers.find((supplierItem) => supplierItem.id === item.supplierId)?.name ?? item.supplierId} · {requests.find((requestItem) => requestItem.id === item.prId)?.prNumber ?? item.prId}</option>
            ))}</select></label>
            <div className="order-summary full-field">
              <span>{request?.prNumber} · {request?.title}</span>
              <strong>{supplier?.name} · {quotation ? formatCurrency(quotation.quotedAmount) : ""}</strong>
              <small>Only an approved supplier selection can be issued as a purchase order.</small>
            </div>
          </div>
          <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary" disabled={!quotation}>Issue PO</button></div>
        </form>
      ) : <div className="modal-empty">No approved supplier selections are available for a new PO.</div>}
    </Modal>
  );
}

function GoodsReceiptModal({ purchaseOrders, receipts, onClose, onSave }: { purchaseOrders: PurchaseOrder[]; receipts: GoodsReceipt[]; onClose: () => void; onSave: (receipt: GoodsReceipt) => void }) {
  const [poId, setPoId] = useState(purchaseOrders[0]?.id ?? "");
  const [expected, setExpected] = useState("24");
  const [received, setReceived] = useState("");
  const [receivedBy, setReceivedBy] = useState("");
  const [receivedDate, setReceivedDate] = useState(new Date().toISOString().slice(0, 10));
  const previousReceipts = receipts.filter((receipt) => receipt.poId === poId);
  const quantityExpected = Number(expected);
  const previouslyReceived = previousReceipts.reduce((total, receipt) => total + receipt.quantityReceived, 0);
  const remaining = Math.max(quantityExpected - previouslyReceived, 0);

  return (
    <Modal title="Record goods receipt" onClose={onClose}>
      {purchaseOrders.length ? (
        <form onSubmit={(event) => {
          event.preventDefault();
          const quantityReceived = Number(received);
          const totalReceived = previouslyReceived + quantityReceived;
          const sequence = createLocalSequence("GR");
          onSave({
            id: sequence,
            receiptNumber: `GR-${new Date().getFullYear()}-${sequence.slice(-6).toUpperCase()}`,
            poId,
            receivedDate,
            receivedBy,
            quantityExpected,
            quantityReceived,
            status: totalReceived >= quantityExpected ? "Received" : "Partially Received",
          });
        }}>
          <div className="form-grid">
            <label className="full-field">Issued purchase order<select value={poId} onChange={(event) => {
              setPoId(event.target.value);
              const previous = receipts.find((receipt) => receipt.poId === event.target.value);
              setExpected(String(previous?.quantityExpected ?? 24));
              setReceived("");
            }}>{purchaseOrders.map((po) => <option key={po.id} value={po.id}>{po.poNumber}</option>)}</select></label>
            <label>Expected quantity<input required type="number" min={previousReceipts.length ? quantityExpected : 1} value={expected} disabled={previousReceipts.length > 0} onChange={(event) => setExpected(event.target.value)} /></label>
            <label>Quantity received<input required type="number" min="1" max={remaining} value={received} onChange={(event) => setReceived(event.target.value)} /></label>
            <label>Received by<input required value={receivedBy} onChange={(event) => setReceivedBy(event.target.value)} placeholder="Name or team" /></label>
            <label>Received date<input required type="date" value={receivedDate} onChange={(event) => setReceivedDate(event.target.value)} /></label>
          </div>
          <p className="form-hint">{remaining} unit{remaining === 1 ? "" : "s"} remaining against this PO.</p>
          <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary" disabled={!poId || !received || Number(received) > remaining}>Record receipt</button></div>
        </form>
      ) : <div className="modal-empty">There are no issued purchase orders awaiting receipt.</div>}
    </Modal>
  );
}

function InvoiceModal({ purchaseOrders, receipts, onClose, onSave }: { purchaseOrders: PurchaseOrder[]; receipts: GoodsReceipt[]; onClose: () => void; onSave: (invoice: Invoice) => void }) {
  const [poId, setPoId] = useState(purchaseOrders[0]?.id ?? "");
  const eligibleReceipts = receipts.filter((receipt) => receipt.poId === poId && receipt.status === "Received");
  const [receiptId, setReceiptId] = useState(eligibleReceipts[0]?.id ?? "");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const purchaseOrder = purchaseOrders.find((order) => order.id === poId);

  return (
    <Modal title="Receive supplier invoice" onClose={onClose}>
      {purchaseOrders.length ? (
        <form onSubmit={(event) => {
          event.preventDefault();
          if (!purchaseOrder) return;
          onSave({
            id: createLocalSequence("INV"),
            invoiceNumber,
            poId,
            receiptId,
            supplierId: purchaseOrder.supplierId,
            invoiceAmount: Number(amount),
            invoiceDate,
            status: "Received",
          });
        }}>
          <div className="form-grid">
            <label className="full-field">Issued purchase order<select value={poId} onChange={(event) => {
              const nextPoId = event.target.value;
              setPoId(nextPoId);
              setReceiptId(receipts.find((receipt) => receipt.poId === nextPoId && receipt.status === "Received")?.id ?? "");
            }}>{purchaseOrders.map((po) => <option key={po.id} value={po.id}>{po.poNumber}</option>)}</select></label>
            <label className="full-field">Goods receipt<select required value={receiptId} onChange={(event) => setReceiptId(event.target.value)}>{eligibleReceipts.map((receipt) => <option key={receipt.id} value={receipt.id}>{receipt.receiptNumber} · {receipt.receivedDate}</option>)}</select></label>
            <label>Invoice number<input required value={invoiceNumber} onChange={(event) => setInvoiceNumber(event.target.value)} /></label>
            <label>Invoice amount (USD)<input required type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
            <label className="full-field">Invoice date<input required type="date" value={invoiceDate} onChange={(event) => setInvoiceDate(event.target.value)} /></label>
          </div>
          <p className="form-hint">Verification compares invoice supplier and amount against the selected PO and goods receipt.</p>
          <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary" disabled={!receiptId}>Receive invoice</button></div>
        </form>
      ) : <div className="modal-empty">A received goods receipt is required before entering an invoice.</div>}
    </Modal>
  );
}

function PaymentModal({ invoices, onClose, onSave }: { invoices: Invoice[]; onClose: () => void; onSave: (payment: Payment) => void }) {
  const [invoiceId, setInvoiceId] = useState(invoices[0]?.id ?? "");
  const [dueDate, setDueDate] = useState("");
  const invoice = invoices.find((item) => item.id === invoiceId);

  return (
    <Modal title="Schedule supplier payment" onClose={onClose}>
      {invoices.length ? (
        <form onSubmit={(event) => {
          event.preventDefault();
          if (!invoice) return;
          const sequence = createLocalSequence("PAY");
          onSave({
            id: sequence,
            paymentReference: `PAY-${new Date().getFullYear()}-${sequence.slice(-6).toUpperCase()}`,
            invoiceId,
            amount: invoice.invoiceAmount,
            dueDate,
            status: "Scheduled",
          });
        }}>
          <div className="form-grid">
            <label className="full-field">Verified invoice<select value={invoiceId} onChange={(event) => setInvoiceId(event.target.value)}>{invoices.map((item) => <option key={item.id} value={item.id}>{item.invoiceNumber} · {formatCurrency(item.invoiceAmount)}</option>)}</select></label>
            <label>Payment amount<input type="text" value={invoice ? formatCurrency(invoice.invoiceAmount) : ""} readOnly /></label>
            <label>Payment due date<input required type="date" min={new Date().toISOString().slice(0, 10)} value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label>
          </div>
          <p className="form-hint">Payment is scheduled only for a verified invoice. Marking it paid remains a separate action.</p>
          <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary" disabled={!invoice}>Schedule payment</button></div>
        </form>
      ) : <div className="modal-empty">There are no verified unpaid invoices available.</div>}
    </Modal>
  );
}
