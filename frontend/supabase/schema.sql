create extension if not exists "pgcrypto";

create table if not exists suppliers (
  id text primary key,
  name text not null,
  category text not null,
  email text not null,
  phone text,
  rating numeric default 0,
  status text not null default 'Pending',
  created_at timestamptz not null default now()
);

create table if not exists purchase_requests (
  id text primary key,
  pr_number text not null unique,
  title text not null,
  department text not null,
  requester text not null,
  required_by date,
  status text not null default 'Draft',
  estimated_amount numeric not null default 0,
  budget_status text not null default 'Within budget',
  created_at date not null default current_date
);

create table if not exists quotations (
  id text primary key,
  pr_id text not null references purchase_requests(id),
  supplier_id text not null references suppliers(id),
  quoted_amount numeric not null,
  delivery_days integer not null,
  payment_terms text not null,
  valid_until date,
  received_at date not null default current_date,
  unique (pr_id, supplier_id)
);

create table if not exists rfqs (
  id text primary key,
  rfq_number text not null unique,
  pr_id text not null references purchase_requests(id),
  supplier_ids text[] not null default '{}',
  issue_date date not null,
  response_due date not null,
  status text not null default 'Draft'
);

create table if not exists approvals (
  id text primary key,
  transaction_type text not null,
  transaction_id text not null,
  requester text not null,
  approver text,
  status text not null default 'Pending',
  submitted_at date not null,
  decision_at date,
  comments text
);

create table if not exists purchase_orders (
  id text primary key,
  po_number text not null unique,
  pr_id text not null references purchase_requests(id),
  supplier_id text not null references suppliers(id),
  quotation_id text not null references quotations(id),
  amount numeric not null,
  issue_date date not null,
  status text not null default 'Draft'
);

create table if not exists goods_receipts (
  id text primary key,
  receipt_number text not null unique,
  po_id text not null references purchase_orders(id),
  received_date date not null,
  received_by text not null,
  quantity_expected integer not null,
  quantity_received integer not null,
  status text not null
);

create table if not exists invoices (
  id text primary key,
  invoice_number text not null unique,
  po_id text not null references purchase_orders(id),
  receipt_id text not null references goods_receipts(id),
  supplier_id text not null references suppliers(id),
  invoice_amount numeric not null,
  invoice_date date not null,
  status text not null default 'Received'
);

create table if not exists payments (
  id text primary key,
  payment_reference text not null unique,
  invoice_id text not null references invoices(id),
  amount numeric not null,
  due_date date not null,
  paid_date date,
  status text not null default 'Scheduled'
);

create unique index if not exists approvals_one_active_supplier_selection
on approvals (transaction_id)
where transaction_type = 'Supplier Selection' and status in ('Pending', 'Approved');

create unique index if not exists purchase_orders_one_per_quotation
on purchase_orders (quotation_id);

create unique index if not exists payments_one_per_invoice
on payments (invoice_id);

alter table suppliers enable row level security;
alter table purchase_requests enable row level security;
alter table quotations enable row level security;
alter table rfqs enable row level security;
alter table approvals enable row level security;
alter table purchase_orders enable row level security;
alter table goods_receipts enable row level security;
alter table invoices enable row level security;
alter table payments enable row level security;

drop policy if exists "Authenticated users can read suppliers" on suppliers;
drop policy if exists "Authorized procurement users can manage suppliers" on suppliers;
drop policy if exists "Authenticated users can read purchase requests" on purchase_requests;
drop policy if exists "Authorized users can manage purchase requests" on purchase_requests;
drop policy if exists "Approvers can finalize requests" on purchase_requests;
drop policy if exists "Authenticated users can read quotations" on quotations;
drop policy if exists "Authorized users can manage quotations" on quotations;
drop policy if exists "Authenticated users can read rfqs" on rfqs;
drop policy if exists "Procurement users can manage rfqs" on rfqs;
drop policy if exists "Authenticated users can read approvals" on approvals;
drop policy if exists "Authorized approvers can decide approvals" on approvals;
drop policy if exists "Procurement users can submit approvals" on approvals;
drop policy if exists "Approvers can decide pending approvals" on approvals;
drop policy if exists "Authorized roles can read purchase requests" on purchase_requests;
drop policy if exists "Authorized roles can read quotations" on quotations;
drop policy if exists "Procurement roles can read rfqs" on rfqs;
drop policy if exists "Authorized roles can read approvals" on approvals;
drop policy if exists "Authorized roles can read purchase orders" on purchase_orders;
drop policy if exists "Authorized roles can read goods receipts" on goods_receipts;
drop policy if exists "Finance roles can read invoices" on invoices;
drop policy if exists "Finance roles can read payments" on payments;
drop policy if exists "Procurement users can add suppliers" on suppliers;
drop policy if exists "Procurement users can create draft requests" on purchase_requests;
drop policy if exists "Procurement users can add valid quotations" on quotations;
drop policy if exists "Procurement users can send valid rfqs" on rfqs;
drop policy if exists "Procurement users can request valid supplier selections" on approvals;
drop policy if exists "Procurement users can issue valid purchase orders" on purchase_orders;
drop policy if exists "Warehouse users can record valid receipts" on goods_receipts;
drop policy if exists "Finance users can record valid invoices" on invoices;
drop policy if exists "Finance users can schedule valid payments" on payments;
drop policy if exists "Authenticated users can read purchase orders" on purchase_orders;
drop policy if exists "Authorized procurement users can manage purchase orders" on purchase_orders;
drop policy if exists "Authenticated users can read goods receipts" on goods_receipts;
drop policy if exists "Warehouse users can manage goods receipts" on goods_receipts;
drop policy if exists "Authenticated users can read invoices" on invoices;
drop policy if exists "Finance users can manage invoices" on invoices;
drop policy if exists "Authenticated users can read payments" on payments;
drop policy if exists "Authorized finance users can manage payments" on payments;

create policy "Authenticated users can read suppliers"
on suppliers for select to authenticated using (true);

create policy "Procurement users can add suppliers"
on suppliers for insert to authenticated
with check (
  auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'procurement')
  and status = 'Pending'
);

create policy "Authorized roles can read purchase requests"
on purchase_requests for select to authenticated
using (auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'procurement', 'approver', 'warehouse', 'finance'));

create policy "Procurement users can create draft requests"
on purchase_requests for insert to authenticated
with check (
  auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'procurement')
  and status = 'Draft'
  and estimated_amount > 0
);

create policy "Authorized roles can read quotations"
on quotations for select to authenticated
using (auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'procurement', 'approver'));

create policy "Procurement users can add valid quotations"
on quotations for insert to authenticated
with check (
  auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'procurement')
  and exists (
    select 1 from purchase_requests pr
    join suppliers s on s.id = quotations.supplier_id
    where pr.id = quotations.pr_id
      and pr.status = 'Approved'
      and s.status = 'Active'
  )
  and quoted_amount > 0
  and delivery_days > 0
);

create policy "Procurement roles can read rfqs"
on rfqs for select to authenticated
using (auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'procurement'));

create policy "Procurement users can send valid rfqs"
on rfqs for insert to authenticated
with check (
  auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'procurement')
  and status = 'Sent'
  and exists (
    select 1 from purchase_requests pr
    where pr.id = rfqs.pr_id and pr.status = 'Approved'
  )
  and cardinality(supplier_ids) > 0
  and not exists (
    select 1 from unnest(supplier_ids) as selected(supplier_id)
    where not exists (
      select 1 from suppliers s where s.id = selected.supplier_id and s.status = 'Active'
    )
  )
);

create policy "Authorized roles can read approvals"
on approvals for select to authenticated
using (auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'procurement', 'approver'));

create policy "Procurement users can submit approvals"
on approvals for insert to authenticated
with check (
  auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'procurement')
  and transaction_type = 'Supplier Selection'
  and status = 'Pending'
  and exists (
    select 1 from quotations q
    join purchase_requests pr on pr.id = q.pr_id
    where q.id = approvals.transaction_id and pr.status = 'Approved'
  )
);

create policy "Authorized roles can read purchase orders"
on purchase_orders for select to authenticated
using (auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'procurement', 'warehouse', 'finance'));

create policy "Procurement users can issue valid purchase orders"
on purchase_orders for insert to authenticated
with check (
  auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'procurement')
  and status = 'Issued'
  and exists (
    select 1 from quotations q
    join purchase_requests pr on pr.id = q.pr_id
    join approvals a on a.transaction_type = 'Supplier Selection'
      and a.transaction_id = q.id and a.status = 'Approved'
    where q.id = purchase_orders.quotation_id
      and q.pr_id = purchase_orders.pr_id
      and q.supplier_id = purchase_orders.supplier_id
      and purchase_orders.amount = q.quoted_amount
      and pr.status = 'Approved'
  )
);

create policy "Authorized roles can read goods receipts"
on goods_receipts for select to authenticated
using (auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'procurement', 'warehouse', 'finance'));

create policy "Warehouse users can record valid receipts"
on goods_receipts for insert to authenticated
with check (
  auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'warehouse')
  and status in ('Received', 'Partially Received')
  and quantity_expected > 0
  and quantity_received > 0
  and quantity_received <= quantity_expected
  and exists (
    select 1 from purchase_orders po
    where po.id = goods_receipts.po_id and po.status = 'Issued'
  )
);

create policy "Finance roles can read invoices"
on invoices for select to authenticated
using (auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'finance'));

create policy "Finance users can record valid invoices"
on invoices for insert to authenticated
with check (
  auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'finance')
  and status = 'Received'
  and exists (
    select 1 from purchase_orders po
    join goods_receipts gr on gr.id = invoices.receipt_id and gr.po_id = po.id
    where po.id = invoices.po_id
      and po.status = 'Issued'
      and gr.status = 'Received'
      and invoices.supplier_id = po.supplier_id
  )
);

create policy "Finance roles can read payments"
on payments for select to authenticated
using (auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'finance'));

create policy "Finance users can schedule valid payments"
on payments for insert to authenticated
with check (
  auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'finance')
  and status = 'Scheduled'
  and paid_date is null
  and exists (
    select 1 from invoices i where i.id = payments.invoice_id and i.status = 'Verified'
  )
  and amount = (
    select i.invoice_amount from invoices i where i.id = payments.invoice_id
  )
);

revoke update (status) on purchase_requests from authenticated;
revoke update (status, approver, decision_at, comments) on approvals from authenticated;
revoke update, delete on table
  suppliers, purchase_requests, quotations, rfqs, approvals,
  purchase_orders, goods_receipts, invoices, payments
from authenticated;

create or replace function public.submit_purchase_request_approval(
  p_request_id text,
  p_approval_id text
)
returns public.approvals
language plpgsql
security definer
set search_path = public
as $$
declare
  request_row public.purchase_requests;
  approval_row public.approvals;
  user_role text := auth.jwt() -> 'app_metadata' ->> 'role';
begin
  if coalesce(user_role, '') not in ('admin', 'procurement') then
    raise exception using errcode = '42501', message = 'Procurement role required';
  end if;

  if exists (
    select 1 from public.approvals
    where transaction_type = 'Purchase Requisition'
      and transaction_id = p_request_id
      and status in ('Pending', 'Approved')
  ) then
    raise exception using errcode = '23505', message = 'An active approval already exists for this request';
  end if;

  update public.purchase_requests
  set status = 'In Review'
  where id = p_request_id and status in ('Draft', 'Rejected')
  returning * into request_row;

  if not found then
    raise exception using errcode = 'P0002', message = 'Only draft or rejected requests can be submitted';
  end if;

  insert into public.approvals (
    id, transaction_type, transaction_id, requester, approver, status, submitted_at
  ) values (
    p_approval_id, 'Purchase Requisition', p_request_id, request_row.requester, null, 'Pending', current_date
  )
  returning * into approval_row;

  return approval_row;
end;
$$;

create or replace function public.decide_procurement_approval(
  p_approval_id text,
  p_decision text,
  p_comments text default null
)
returns public.approvals
language plpgsql
security definer
set search_path = public
as $$
declare
  approval_row public.approvals;
  user_role text := auth.jwt() -> 'app_metadata' ->> 'role';
begin
  if coalesce(user_role, '') not in ('admin', 'approver') then
    raise exception using errcode = '42501', message = 'Authorized approver role required';
  end if;

  if p_decision not in ('Approved', 'Rejected') then
    raise exception using errcode = '22023', message = 'Invalid approval decision';
  end if;

  update public.approvals
  set status = p_decision,
      approver = coalesce(auth.jwt() ->> 'email', auth.uid()::text),
      decision_at = current_date,
      comments = coalesce(p_comments, comments)
  where id = p_approval_id and status = 'Pending'
  returning * into approval_row;

  if not found then
    raise exception using errcode = 'P0002', message = 'Approval is missing or no longer pending';
  end if;

  if approval_row.transaction_type = 'Purchase Requisition' then
    update public.purchase_requests
    set status = p_decision
    where id = approval_row.transaction_id and status = 'In Review';

    if not found then
      raise exception using errcode = 'P0002', message = 'Purchase request is not awaiting approval';
    end if;
  end if;

  return approval_row;
end;
$$;

create or replace function public.verify_procurement_invoice(p_invoice_id text)
returns public.invoices
language plpgsql
security definer
set search_path = public
as $$
declare
  invoice_row public.invoices;
  verified boolean;
  user_role text := auth.jwt() -> 'app_metadata' ->> 'role';
begin
  if coalesce(user_role, '') not in ('admin', 'finance') then
    raise exception using errcode = '42501', message = 'Finance role required';
  end if;

  select * into invoice_row
  from public.invoices
  where id = p_invoice_id
  for update;

  if not found or invoice_row.status not in ('Received', 'Disputed') then
    raise exception using errcode = 'P0002', message = 'Invoice is missing or unavailable for verification';
  end if;

  select exists (
    select 1
    from public.purchase_orders po
    join public.goods_receipts gr on gr.id = invoice_row.receipt_id
      and gr.po_id = invoice_row.po_id
    where po.id = invoice_row.po_id
      and po.status = 'Issued'
      and po.supplier_id = invoice_row.supplier_id
      and round(po.amount * 100) = round(invoice_row.invoice_amount * 100)
      and gr.status = 'Received'
  ) into verified;

  update public.invoices
  set status = case when verified then 'Verified' else 'Disputed' end
  where id = p_invoice_id
  returning * into invoice_row;

  return invoice_row;
end;
$$;

create or replace function public.mark_procurement_payment_paid(p_payment_id text)
returns public.payments
language plpgsql
security definer
set search_path = public
as $$
declare
  payment_row public.payments;
  user_role text := auth.jwt() -> 'app_metadata' ->> 'role';
begin
  if coalesce(user_role, '') not in ('admin', 'finance') then
    raise exception using errcode = '42501', message = 'Finance role required';
  end if;

  select * into payment_row
  from public.payments
  where id = p_payment_id
  for update;

  if not found or payment_row.status <> 'Scheduled' then
    raise exception using errcode = 'P0002', message = 'Payment is missing or not scheduled';
  end if;

  if not exists (
    select 1 from public.invoices
    where id = payment_row.invoice_id and status = 'Verified'
  ) then
    raise exception using errcode = 'P0002', message = 'Payment requires a verified invoice';
  end if;

  update public.payments
  set status = 'Paid', paid_date = current_date
  where id = p_payment_id
  returning * into payment_row;

  return payment_row;
end;
$$;

revoke all on function public.submit_purchase_request_approval(text, text) from public;
revoke all on function public.decide_procurement_approval(text, text, text) from public;
revoke all on function public.verify_procurement_invoice(text) from public;
revoke all on function public.mark_procurement_payment_paid(text) from public;
grant execute on function public.submit_purchase_request_approval(text, text) to authenticated;
grant execute on function public.decide_procurement_approval(text, text, text) to authenticated;
grant execute on function public.verify_procurement_invoice(text) to authenticated;
grant execute on function public.mark_procurement_payment_paid(text) to authenticated;

grant usage on schema public to authenticated;
grant select, insert on
  suppliers, purchase_requests, quotations, rfqs, approvals,
  purchase_orders, goods_receipts, invoices, payments
to authenticated;