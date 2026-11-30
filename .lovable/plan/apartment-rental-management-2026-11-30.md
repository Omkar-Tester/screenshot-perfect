# Apartment Rental Management

Build the uploaded brief as a working property operations app, using the specified white, navy, and green visual direction.

## Experience
- Replace the template home screen with a responsive management workspace: dashboard, properties and rooms, tenants, billing and payments, agreements, maintenance, and reports.
- Add practical tables, search/filtering, detail views, and forms for the requested create, edit, and delete workflows.
- Use INR throughout. Show monthly rent and electricity as separate invoice items, plus the total and payment balance.

## Data and access
- Use Lovable Cloud for persistent records and document storage.
- Add account profiles for names and contact details, plus protected Admin, Property Manager, and Tenant roles. The first owner account receives one-time Admin setup; later roles are assigned by an Admin.
- Restrict records by role and assigned property, with Tenant access limited to their own bills, receipts, and history.
- Enforce one active tenant per room, one invoice per room and month, non-decreasing meter readings, and correct carry-forward electricity calculations. Keep charge rates and amounts on each invoice so historical bills do not change when rates are edited.
- Track partial payments and derive paid, pending, and overdue balances without losing payment history.

## Billing, files, and reports
- Provide monthly invoice generation that can be safely repeated without duplicate bills, and retain separate rent and electricity charges.
- Support rent agreements, security deposits, maintenance requests and expenses, and downloadable reports.
- Store rental documents in managed file storage; export income, occupancy, meter, payment, and expense reports to spreadsheet and PDF formats.
- Record cash, bank transfer, and UPI payments. Prepare the Razorpay payment flow, but enable real checkout only after merchant credentials are supplied securely.

## Verification
- Add focused tests for the specified electricity formula, duplicate invoice prevention, single active tenant per room, and balance/status calculations.
- Verify sign-in, role-scoped access, a room-to-tenant assignment, invoice generation, and payment history through the running app.

## Technical approach
- Keep the app on TanStack Start and use Cloud-managed database migrations, RLS, and storage policies; do not add a separate backend service.
- Keep roles in a protected role table, separate from profile data. Apply table grants and role-aware RLS to every application table.
- Use a focused shared design system in `src/styles.css` and existing UI primitives for forms and actions.