
# PROCUREMENT WORKFLOW – SMARTPROCURE

The application must follow this procurement lifecycle:

Purchase Requisition
→ PR Review and Approval
→ Supplier Selection
→ RFQ
→ Quotation Collection
→ Comparative Statement
→ Supplier Selection and Approval
→ Purchase Order
→ Goods Receipt
→ Invoice Verification
→ Procurement Closure

## Mandatory business rules

1. Every purchase request must have a unique PR number.
2. Only approved PRs can proceed to sourcing.
3. Quotations must be linked to an existing PR and supplier.
4. Multiple suppliers can quote against one PR.
5. The system must calculate quotation totals automatically.
6. The system must compare price, delivery and payment terms.
7. Lowest price must not automatically determine supplier selection.
8. Supplier selection requires an authorized decision.
9. A PO must reference an approved supplier selection.
10. Goods receipt must reference an issued PO.
11. Invoice verification must reference relevant PO and goods receipt records.
12. Every transaction must be persisted in Supabase.
13. Every user must access only authorized records.
14. AI can analyze and recommend but cannot independently approve transactions.

## MVP implementation priority

Priority 1:
- Authentication
- Dashboard
- Supplier Management
- Purchase Request Management
- Quotation Management
- Comparative Statement
- OpenRouter AI Assistant

Priority 2:
- RFQ Management
- Approval Workflow
- Purchase Order
- Goods Receipt
- Invoice Verification
- Payment Process

Implement and test Priority 1 before starting Priority 2.
