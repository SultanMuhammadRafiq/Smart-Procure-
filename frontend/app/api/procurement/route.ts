import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const resources = [
  "suppliers",
  "purchase_requests",
  "quotations",
  "rfqs",
  "approvals",
  "purchase_orders",
  "goods_receipts",
  "invoices",
  "payments",
] as const;

type Resource = (typeof resources)[number];
type Payload = Record<string, unknown>;

const today = () => new Date().toISOString().slice(0, 10);

function jsonError(message: string, status: number) {
  return NextResponse.json({ message }, { status });
}

function isPayload(value: unknown): value is Payload {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getString(data: Payload, key: string, maxLength = 240): string | null {
  const value = data[key];
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return normalized.length > 0 && normalized.length <= maxLength ? normalized : null;
}

function getNumber(data: Payload, key: string, integer = false): number | null {
  const value = data[key];
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return null;
  if (integer && !Number.isInteger(value)) return null;
  return value;
}

function getDate(data: Payload, key: string): string | null {
  const value = getString(data, key, 10);
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`))) return null;
  return value;
}

function hasRole(role: string, allowed: string[]) {
  return allowed.includes(role);
}

function databaseError(error: { code?: string; message: string }) {
  console.error(`Procurement API database error [${error.code ?? "unknown"}]: ${error.message}`);
  if (error.code === "23505") return jsonError("A record with this identifier already exists.", 409);
  if (error.code === "23503" || error.code === "22023") return jsonError("The record references invalid procurement data.", 400);
  if (error.code === "P0002") return jsonError(error.message, 409);
  if (error.code === "42501") return jsonError("You are not authorized to perform this action.", 403);
  return jsonError("The procurement data operation failed.", 500);
}

async function getAuthenticatedContext() {
  const client = await createServerSupabaseClient();
  if (!client) return { response: jsonError("Supabase is not configured.", 503) } as const;

  const { data, error } = await client.auth.getUser();
  if (error && error.name !== "AuthSessionMissingError") {
    console.error("Supabase session verification failed:", error.message);
    return { response: jsonError("Unable to verify the current session.", 401) } as const;
  }
  if (!data.user) return { response: jsonError("Sign in to access procurement data.", 401) } as const;

  const metadataRole = data.user.app_metadata?.role;
  const role = typeof metadataRole === "string" ? metadataRole : "user";
  return { client, user: data.user, role } as const;
}

async function readRecords(client: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>) {
  const results = await Promise.all([
    client.from("purchase_requests").select("*").order("created_at", { ascending: false }),
    client.from("suppliers").select("*").order("name"),
    client.from("quotations").select("*").order("received_at", { ascending: false }),
    client.from("rfqs").select("*").order("issue_date", { ascending: false }),
    client.from("approvals").select("*").order("submitted_at", { ascending: false }),
    client.from("purchase_orders").select("*").order("issue_date", { ascending: false }),
    client.from("goods_receipts").select("*").order("received_date", { ascending: false }),
    client.from("invoices").select("*").order("invoice_date", { ascending: false }),
    client.from("payments").select("*").order("due_date"),
  ]);
  const failed = results.find((result) => result.error);
  if (failed?.error) return { response: databaseError(failed.error) };

  const [requestResult, supplierResult, quotationResult, rfqResult, approvalResult, orderResult, receiptResult, invoiceResult, paymentResult] = results;
  return {
    records: {
      requests: (requestResult.data ?? []).map((row) => ({
        id: row.id,
        prNumber: row.pr_number,
        title: row.title,
        department: row.department,
        requester: row.requester,
        requiredBy: row.required_by,
        status: row.status,
        estimatedAmount: Number(row.estimated_amount),
        budgetStatus: row.budget_status,
        createdAt: row.created_at,
      })),
      suppliers: (supplierResult.data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        category: row.category,
        email: row.email,
        phone: row.phone ?? "",
        rating: Number(row.rating ?? 0),
        status: row.status,
      })),
      quotations: (quotationResult.data ?? []).map((row) => ({
        id: row.id,
        prId: row.pr_id,
        supplierId: row.supplier_id,
        quotedAmount: Number(row.quoted_amount),
        deliveryDays: row.delivery_days,
        paymentTerms: row.payment_terms,
        validUntil: row.valid_until,
        receivedAt: row.received_at,
      })),
      rfqs: (rfqResult.data ?? []).map((row) => ({
        id: row.id,
        rfqNumber: row.rfq_number,
        prId: row.pr_id,
        supplierIds: row.supplier_ids,
        issueDate: row.issue_date,
        responseDue: row.response_due,
        status: row.status,
      })),
      approvals: (approvalResult.data ?? []).map((row) => ({
        id: row.id,
        transactionType: row.transaction_type,
        transactionId: row.transaction_id,
        requester: row.requester,
        approver: row.approver ?? "",
        status: row.status,
        submittedAt: row.submitted_at,
        decisionAt: row.decision_at ?? undefined,
        comments: row.comments ?? undefined,
      })),
      purchaseOrders: (orderResult.data ?? []).map((row) => ({
        id: row.id,
        poNumber: row.po_number,
        prId: row.pr_id,
        supplierId: row.supplier_id,
        quotationId: row.quotation_id,
        amount: Number(row.amount),
        issueDate: row.issue_date,
        status: row.status,
      })),
      goodsReceipts: (receiptResult.data ?? []).map((row) => ({
        id: row.id,
        receiptNumber: row.receipt_number,
        poId: row.po_id,
        receivedDate: row.received_date,
        receivedBy: row.received_by,
        quantityExpected: row.quantity_expected,
        quantityReceived: row.quantity_received,
        status: row.status,
      })),
      invoices: (invoiceResult.data ?? []).map((row) => ({
        id: row.id,
        invoiceNumber: row.invoice_number,
        poId: row.po_id,
        receiptId: row.receipt_id,
        supplierId: row.supplier_id,
        invoiceAmount: Number(row.invoice_amount),
        invoiceDate: row.invoice_date,
        status: row.status,
      })),
      payments: (paymentResult.data ?? []).map((row) => ({
        id: row.id,
        paymentReference: row.payment_reference,
        invoiceId: row.invoice_id,
        amount: Number(row.amount),
        dueDate: row.due_date,
        paidDate: row.paid_date ?? undefined,
        status: row.status,
      })),
    },
  };
}

export async function GET() {
  const context = await getAuthenticatedContext();
  if ("response" in context) return context.response;

  const result = await readRecords(context.client);
  if ("response" in result) return result.response;
  return NextResponse.json({
    user: { id: context.user.id, email: context.user.email, role: context.role },
    records: result.records,
  }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const context = await getAuthenticatedContext();
  if ("response" in context) return context.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Provide a valid JSON request body.", 400);
  }
  if (!isPayload(body) || !resources.includes(body.resource as Resource) || !isPayload(body.record)) {
    return jsonError("A valid procurement resource and record are required.", 400);
  }

  const resource = body.resource as Resource;
  const record = body.record;
  const adminProcurementOnly = ["admin", "procurement"];
  const adminFinanceOnly = ["admin", "finance"];
  const adminWarehouseOnly = ["admin", "warehouse"];
  const allowedRoles: Record<Resource, string[]> = {
    suppliers: adminProcurementOnly,
    purchase_requests: adminProcurementOnly,
    quotations: adminProcurementOnly,
    rfqs: adminProcurementOnly,
    approvals: adminProcurementOnly,
    purchase_orders: adminProcurementOnly,
    goods_receipts: adminWarehouseOnly,
    invoices: adminFinanceOnly,
    payments: adminFinanceOnly,
  };
  if (!hasRole(context.role, allowedRoles[resource])) {
    return jsonError("Your workspace role cannot create this record.", 403);
  }

  const id = getString(record, "id", 120);
  if (!id) return jsonError("A record ID is required.", 400);

  if (resource === "suppliers") {
    const name = getString(record, "name");
    const category = getString(record, "category");
    const email = getString(record, "email", 320);
    if (!name || !category || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonError("Provide a supplier name, category, and valid email address.", 400);
    }
    const { data, error } = await context.client.from("suppliers").insert({
      id,
      name,
      category,
      email,
      phone: getString(record, "phone", 80),
      rating: 0,
      status: "Pending",
    }).select().single();
    if (error) return databaseError(error);
    return NextResponse.json({ record: data }, { status: 201 });
  }

  if (resource === "purchase_requests") {
    const prNumber = getString(record, "pr_number", 80);
    const title = getString(record, "title");
    const department = getString(record, "department", 100);
    const requester = getString(record, "requester", 160);
    const requiredBy = getDate(record, "required_by");
    const amount = getNumber(record, "estimated_amount");
    if (!prNumber || !title || !department || !requester || !requiredBy || !amount) {
      return jsonError("Provide a PR number, title, department, requester, required date, and positive estimate.", 400);
    }
    const { data, error } = await context.client.from("purchase_requests").insert({
      id,
      pr_number: prNumber,
      title,
      department,
      requester,
      required_by: requiredBy,
      status: "Draft",
      estimated_amount: amount,
      budget_status: "Within budget",
      created_at: today(),
    }).select().single();
    if (error) return databaseError(error);
    return NextResponse.json({ record: data }, { status: 201 });
  }

  if (resource === "quotations") {
    const prId = getString(record, "pr_id", 120);
    const supplierId = getString(record, "supplier_id", 120);
    const amount = getNumber(record, "quoted_amount");
    const deliveryDays = getNumber(record, "delivery_days", true);
    const paymentTerms = getString(record, "payment_terms", 80);
    const validUntil = getDate(record, "valid_until");
    if (!prId || !supplierId || !amount || !deliveryDays || !paymentTerms || !validUntil) {
      return jsonError("Provide a PR, supplier, positive amount, delivery time, payment terms, and validity date.", 400);
    }
    const [prResult, supplierResult] = await Promise.all([
      context.client.from("purchase_requests").select("status").eq("id", prId).maybeSingle(),
      context.client.from("suppliers").select("status").eq("id", supplierId).maybeSingle(),
    ]);
    if (prResult.error) return databaseError(prResult.error);
    if (supplierResult.error) return databaseError(supplierResult.error);
    if (prResult.data?.status !== "Approved") return jsonError("Quotations require an approved purchase request.", 409);
    if (supplierResult.data?.status !== "Active") return jsonError("Quotations can only be recorded for active suppliers.", 409);
    const { data, error } = await context.client.from("quotations").insert({
      id,
      pr_id: prId,
      supplier_id: supplierId,
      quoted_amount: amount,
      delivery_days: deliveryDays,
      payment_terms: paymentTerms,
      valid_until: validUntil,
      received_at: today(),
    }).select().single();
    if (error) return databaseError(error);
    return NextResponse.json({ record: data }, { status: 201 });
  }

  if (resource === "rfqs") {
    const rfqNumber = getString(record, "rfq_number", 80);
    const prId = getString(record, "pr_id", 120);
    const supplierIds = record.supplier_ids;
    const issueDate = getDate(record, "issue_date") ?? today();
    const responseDue = getDate(record, "response_due");
    if (!rfqNumber || !prId || !Array.isArray(supplierIds) || !supplierIds.length || supplierIds.length > 50
      || !supplierIds.every((value) => typeof value === "string") || !responseDue || responseDue < issueDate) {
      return jsonError("Provide an approved PR, at least one supplier, and a valid response due date.", 400);
    }
    const prResult = await context.client.from("purchase_requests").select("status").eq("id", prId).maybeSingle();
    if (prResult.error) return databaseError(prResult.error);
    if (prResult.data?.status !== "Approved") return jsonError("RFQs require an approved purchase request.", 409);
    const supplierResult = await context.client.from("suppliers").select("id").in("id", supplierIds).eq("status", "Active");
    if (supplierResult.error) return databaseError(supplierResult.error);
    if (supplierResult.data.length !== supplierIds.length) return jsonError("All RFQ suppliers must be active.", 409);
    const { data, error } = await context.client.from("rfqs").insert({
      id,
      rfq_number: rfqNumber,
      pr_id: prId,
      supplier_ids: supplierIds,
      issue_date: issueDate,
      response_due: responseDue,
      status: "Sent",
    }).select().single();
    if (error) return databaseError(error);
    return NextResponse.json({ record: data }, { status: 201 });
  }

  if (resource === "approvals") {
    const transactionType = record.transaction_type;
    const transactionId = getString(record, "transaction_id", 120);
    if (!transactionId || (transactionType !== "Purchase Requisition" && transactionType !== "Supplier Selection")) {
      return jsonError("Provide a valid approval transaction.", 400);
    }
    if (transactionType === "Purchase Requisition") {
      const { data, error } = await context.client.rpc("submit_purchase_request_approval", {
        p_request_id: transactionId,
        p_approval_id: id,
      });
      if (error) return databaseError(error);
      return NextResponse.json({ record: data }, { status: 201 });
    }
    const quoteResult = await context.client.from("quotations").select("pr_id").eq("id", transactionId).maybeSingle();
    if (quoteResult.error) return databaseError(quoteResult.error);
    if (!quoteResult.data) return jsonError("Supplier selection must reference an existing quotation.", 400);
    const prResult = await context.client.from("purchase_requests").select("status").eq("id", quoteResult.data.pr_id).maybeSingle();
    if (prResult.error) return databaseError(prResult.error);
    if (prResult.data?.status !== "Approved") return jsonError("Supplier selection requires an approved purchase request.", 409);
    const existingResult = await context.client.from("approvals").select("id")
      .eq("transaction_type", "Supplier Selection")
      .eq("transaction_id", transactionId)
      .in("status", ["Pending", "Approved"])
      .limit(1);
    if (existingResult.error) return databaseError(existingResult.error);
    if (existingResult.data.length) return jsonError("A pending or approved selection already exists for this quotation.", 409);
    const { data, error } = await context.client.from("approvals").insert({
      id,
      transaction_type: transactionType,
      transaction_id: transactionId,
      requester: context.user.email ?? "Procurement",
      approver: null,
      status: "Pending",
      submitted_at: today(),
    }).select().single();
    if (error) return databaseError(error);
    return NextResponse.json({ record: data }, { status: 201 });
  }

  if (resource === "purchase_orders") {
    const quotationId = getString(record, "quotation_id", 120);
    const poNumber = getString(record, "po_number", 80);
    if (!quotationId || !poNumber) return jsonError("An approved quotation and PO number are required.", 400);
    const [approvalResult, quotationResult] = await Promise.all([
      context.client.from("approvals").select("id")
        .eq("transaction_type", "Supplier Selection")
        .eq("transaction_id", quotationId)
        .eq("status", "Approved")
        .maybeSingle(),
      context.client.from("quotations").select("id,pr_id,supplier_id,quoted_amount").eq("id", quotationId).maybeSingle(),
    ]);
    if (approvalResult.error) return databaseError(approvalResult.error);
    if (quotationResult.error) return databaseError(quotationResult.error);
    if (!approvalResult.data || !quotationResult.data) return jsonError("A PO requires a valid approved supplier selection.", 409);
    const prResult = await context.client.from("purchase_requests").select("status").eq("id", quotationResult.data.pr_id).maybeSingle();
    if (prResult.error) return databaseError(prResult.error);
    if (prResult.data?.status !== "Approved") return jsonError("The purchase request must remain approved before PO issue.", 409);
    const existingOrder = await context.client.from("purchase_orders").select("id").eq("quotation_id", quotationId).maybeSingle();
    if (existingOrder.error) return databaseError(existingOrder.error);
    if (existingOrder.data) return jsonError("A purchase order already exists for this selection.", 409);
    const { data, error } = await context.client.from("purchase_orders").insert({
      id,
      po_number: poNumber,
      pr_id: quotationResult.data.pr_id,
      supplier_id: quotationResult.data.supplier_id,
      quotation_id: quotationId,
      amount: quotationResult.data.quoted_amount,
      issue_date: today(),
      status: "Issued",
    }).select().single();
    if (error) return databaseError(error);
    return NextResponse.json({ record: data }, { status: 201 });
  }

  if (resource === "goods_receipts") {
    const poId = getString(record, "po_id", 120);
    const receiptNumber = getString(record, "receipt_number", 80);
    const receivedBy = getString(record, "received_by", 160);
    const receivedDate = getDate(record, "received_date");
    const expected = getNumber(record, "quantity_expected", true);
    const received = getNumber(record, "quantity_received", true);
    if (!poId || !receiptNumber || !receivedBy || !receivedDate || !expected || !received || received > expected) {
      return jsonError("Provide a valid issued PO, receipt date, receiver, and quantities.", 400);
    }
    const poResult = await context.client.from("purchase_orders").select("status").eq("id", poId).maybeSingle();
    if (poResult.error) return databaseError(poResult.error);
    if (poResult.data?.status !== "Issued") return jsonError("Goods receipts must reference an issued purchase order.", 409);
    const existingResult = await context.client.from("goods_receipts").select("quantity_expected,quantity_received").eq("po_id", poId);
    if (existingResult.error) return databaseError(existingResult.error);
    const alreadyReceived = existingResult.data.reduce((sum, receipt) => sum + receipt.quantity_received, 0);
    const existingExpected = existingResult.data[0]?.quantity_expected;
    if ((existingExpected !== undefined && existingExpected !== expected) || alreadyReceived + received > expected) {
      return jsonError("The received quantity exceeds or conflicts with the remaining PO quantity.", 409);
    }
    const { data, error } = await context.client.from("goods_receipts").insert({
      id,
      receipt_number: receiptNumber,
      po_id: poId,
      received_date: receivedDate,
      received_by: receivedBy,
      quantity_expected: expected,
      quantity_received: received,
      status: alreadyReceived + received >= expected ? "Received" : "Partially Received",
    }).select().single();
    if (error) return databaseError(error);
    return NextResponse.json({ record: data }, { status: 201 });
  }

  if (resource === "invoices") {
    const invoiceNumber = getString(record, "invoice_number", 100);
    const poId = getString(record, "po_id", 120);
    const receiptId = getString(record, "receipt_id", 120);
    const amount = getNumber(record, "invoice_amount");
    const invoiceDate = getDate(record, "invoice_date");
    if (!invoiceNumber || !poId || !receiptId || !amount || !invoiceDate) {
      return jsonError("Provide an invoice number, amount, date, issued PO, and received goods receipt.", 400);
    }
    const [poResult, receiptResult] = await Promise.all([
      context.client.from("purchase_orders").select("status,supplier_id").eq("id", poId).maybeSingle(),
      context.client.from("goods_receipts").select("status,po_id").eq("id", receiptId).maybeSingle(),
    ]);
    if (poResult.error) return databaseError(poResult.error);
    if (receiptResult.error) return databaseError(receiptResult.error);
    if (poResult.data?.status !== "Issued" || receiptResult.data?.status !== "Received" || receiptResult.data.po_id !== poId) {
      return jsonError("Invoices require a received goods receipt linked to an issued PO.", 409);
    }
    const { data, error } = await context.client.from("invoices").insert({
      id,
      invoice_number: invoiceNumber,
      po_id: poId,
      receipt_id: receiptId,
      supplier_id: poResult.data.supplier_id,
      invoice_amount: amount,
      invoice_date: invoiceDate,
      status: "Received",
    }).select().single();
    if (error) return databaseError(error);
    return NextResponse.json({ record: data }, { status: 201 });
  }

  if (resource === "payments") {
    const paymentReference = getString(record, "payment_reference", 100);
    const invoiceId = getString(record, "invoice_id", 120);
    const dueDate = getDate(record, "due_date");
    if (!paymentReference || !invoiceId || !dueDate) return jsonError("Provide a payment reference, verified invoice, and due date.", 400);
    const invoiceResult = await context.client.from("invoices").select("status,invoice_amount").eq("id", invoiceId).maybeSingle();
    if (invoiceResult.error) return databaseError(invoiceResult.error);
    if (invoiceResult.data?.status !== "Verified") return jsonError("Payments can only be scheduled for verified invoices.", 409);
    const existingPayment = await context.client.from("payments").select("id").eq("invoice_id", invoiceId).maybeSingle();
    if (existingPayment.error) return databaseError(existingPayment.error);
    if (existingPayment.data) return jsonError("A payment already exists for this invoice.", 409);
    const { data, error } = await context.client.from("payments").insert({
      id,
      payment_reference: paymentReference,
      invoice_id: invoiceId,
      amount: invoiceResult.data.invoice_amount,
      due_date: dueDate,
      paid_date: null,
      status: "Scheduled",
    }).select().single();
    if (error) return databaseError(error);
    return NextResponse.json({ record: data }, { status: 201 });
  }

  return jsonError("Unsupported procurement resource.", 400);
}

export async function PATCH(request: Request) {
  const context = await getAuthenticatedContext();
  if ("response" in context) return context.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Provide a valid JSON request body.", 400);
  }
  if (!isPayload(body) || !resources.includes(body.resource as Resource) || !isPayload(body.record)) {
    return jsonError("A valid procurement resource and record are required.", 400);
  }
  const resource = body.resource as Resource;
  const record = body.record;
  const id = getString(record, "id", 120);
  if (!id) return jsonError("A record ID is required.", 400);

  if (resource === "approvals") {
    const status = record.status;
    if (!hasRole(context.role, ["admin", "approver"]) || (status !== "Approved" && status !== "Rejected")) {
      return jsonError("Only authorized approvers can decide pending approvals.", 403);
    }
    const { data, error } = await context.client.rpc("decide_procurement_approval", {
      p_approval_id: id,
      p_decision: status,
      p_comments: getString(record, "comments", 1000),
    });
    if (error) return databaseError(error);
    return NextResponse.json({ record: data });
  }

  if (resource === "invoices") {
    if (!hasRole(context.role, ["admin", "finance"])) return jsonError("Only finance users can verify invoices.", 403);
    const { data, error } = await context.client.rpc("verify_procurement_invoice", { p_invoice_id: id });
    if (error) return databaseError(error);
    return NextResponse.json({
      record: data,
      message: data.status === "Verified" ? "Invoice verified." : "Invoice discrepancy found.",
    });
  }

  if (resource === "payments") {
    if (!hasRole(context.role, ["admin", "finance"]) || record.status !== "Paid") {
      return jsonError("Only finance users can mark scheduled payments as paid.", 403);
    }
    const { data, error } = await context.client.rpc("mark_procurement_payment_paid", { p_payment_id: id });
    if (error) return databaseError(error);
    return NextResponse.json({ record: data });
  }

  return jsonError("Updates are not supported for this resource.", 405);
}
