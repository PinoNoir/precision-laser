# **DXF Job Intake — Customer Journey Map & Technical Spec**

This document combines the end-to-end Customer Journey Map & Service Blueprint for the online laser fabrication portal with the technical implementation specification (Next.js App Router, React-Konva, Supabase, Stripe, and LightBurn/RDWorks export pipeline).

## **Early-Stage Reality Check & Phased Build Plan**

To stay grounded while hardware purchases and business operations are still being finalized, the platform follows a strict 3-phase delivery roadmap:

* **Phase 1 (Before Buying the Laser — Local Prototype):** Build the pure TypeScript laser logic (dxfParser, marinePanelBuilder, dfmChecker, lightburnExporter) and a local /quote/new UI with a "Download LightBurn SVG" button. Test the exported SVGs directly in LightBurn (and at the AEON West Melbourne demo room) before touching auth, databases, or Stripe.  
* **Phase 2 (First 5–10 Local Customers — Lean Launch):** Turn on simple Email Magic Link login (skip anonymous guest sessions and pg\_cron cleanup for now), basic Stripe checkout \+ manual Formal Quote PDF, and a minimal admin order view. Focus on bare backlit marine panels and simple DXF cuts first; handle pre-wired switch kits as a manual quote add-on until demand justifies stocking switches.  
* **Phase 3 (Scale & B2B Automation):** Add Lazy Auth (guest uploads \+ Turnstile), Saved Parts Library, 1-Click Reorder, Net 30 PO workflows, CSV batch tags, and automated CoC PDFs once recurring orders pay for the engineering time.

# **Part 1: Customer Journey Map & Service Blueprint**

## **End-to-End Intake Journey Map (At a Glance)**

| Stage | Customer Goal & UX (Frontstage) | Portal Facilitation & Automation (System) | Operator Handoff (Backstage / Laser) |
| :---- | :---- | :---- | :---- |
| 1\. Entry & Upload | Drop in a .dxf (or .svg) immediately without hitting a forced login wall. | Parses the DXF client-side/server-side, detects units, and extracts entities/layers. | Raw original file is staged in temporary storage (Supabase Storage). |
| 2\. Pre-Flight, Scale & Layer Mapping | Verify part size is accurate and confirm which lines should cut vs. engrave. | Runs automated DFM (Design for Manufacturability) checks, validates bed size bounds, and lets the user map CAD layers to laser operations. | Portal normalizes geometry to real-world physical units (in or mm) and standard LightBurn colors. |
| 3\. Material, Specs & Visual Proof | Pick material/thickness, add finishing notes, and visually inspect the part. | Renders an interactive 2D preview canvas (with toggleable grid and measuring tool) and calculates kerf/tolerance notices. | Material SKU, thickness, and job metadata are bound to the part record. |
| 4\. Pricing & B2B Procurement | See instant transparent pricing, choose turnaround, and either pay or route for approval. | Calculates price from bounding box, total cut/engrave length, and quantity breaks; offers instant Stripe checkout or a Formal Quote PDF. | Order enters Pending Approval (Quote) or Paid / Ready for Production status. |
| 5\. Order Confirmation & File Packaging | Receive confirmation, a 1:1 dimensional proof PDF, and a saved part for 1-click reorders. | Commits order to Postgres and bundles a clean production packet (Normalized SVG/DXF \+ Raw DXF \+ Job Sheet). | Appears in your Operator Queue with a one-click download for LightBurn/RDWorks. |
| 6\. Execution & Fulfillment | Track status updates and get notified for local pickup or shipping. | Sends automated status emails (In Production \-\> QC Passed \-\> Ready for Pickup / Shipped). | You open the pre-colored file in LightBurn, run the job on your AEON machine, and mark complete. |

## **Detailed Stage-by-Stage Breakdown**

### **Stage 1: Frictionless Entry & File Upload**

* Customer Mindset: "I already drew this part in Fusion 360 / SolidWorks / AutoCAD. I just want to know if you can cut it, how much it costs, and when I can pick it up."  
* Zero login friction: Allow immediate drag-and-drop upload of .dxf (and .svg) files right on the landing page rather than gating the tool behind an account wall.  
* Multi-path intake: Present clear tabs depending on what the customer has: Upload CAD (.dxf/.svg), Batch CSV Tags, or Interactive Panel Builder.  
* Multi-file drop: Let engineers drop an entire folder of DXF parts at once so each file becomes a line item in the same job cart.

### **Stage 2: Automated Pre-Flight, Scale Check & Layer Mapping**

* Unit Confirmation Banner: Because DXF files are often unitless, immediately display the parsed bounding box prominently (e.g., "Detected size: 14.25 x 6.50 in"), paired with a 1-click mm \<-\> in toggle so the customer can catch a 25.4x scaling mistake on the spot.  
* Automated DFM (Design for Manufacturability) Checks:  
  * Bed-Size Guardrail: Automatically check part dimensions against machine bed limits—flagging if a part exceeds the MIRA 6X (23.6 x 11.8 in) or MIRA 9X (35.4 x 17.7 in) work area.  
  * Geometry Hygiene: Flag open contours on cut paths, duplicate overlapping lines (which cause double-burns), or features smaller than minimum kerf/material thickness.  
* Interactive Layer-to-Operation Mapper:  
  * List the layers/colors detected inside the customer's DXF and let them assign each layer to an action: Cut Through, Engrave / Fill, Score / Mark, or Ignore (Reference/Dimensions).  
  * Backstage Translation: Strip ignored layers and re-export the production file using strict real-world units (in/mm) and LightBurn color conventions:  
    * \#FF0000 (Red, hairline / 0.001 in) \= Cut Through  
    * \#000000 (Black) \= Engrave / Fill  
    * \#0000FF (Blue) \= Score / Mark

### **Stage 3: Material Selection, Job Specs & Visual Proof**

* Material & Thickness Picker: Filterable cards (Cast Acrylic, Delrin/Acetal, Anodized Aluminum, 2-ply Phenolic, EVA/Silicone Gasket) showing real stock thicknesses and max sheet sizes.  
* Interactive 2D Preview Canvas: Using React-Konva or Fabric.js, render the part in the chosen material finish with color-coded cut/engrave overlays, a toggleable measurement grid, and a quick ruler tool so engineers can verify hole spacing and orientation.  
* Job Spec Controls: Quantity selector (showing live quantity discount tiers), adhesive backing options (e.g., 3M 467MP), protective masking preference, and an optional free-text Operator Notes field.  
* Visual Sign-Off Checkbox: "I have verified overall dimensions, unit scale, and cut/engrave layer assignments." (Shifts dimensional liability cleanly onto the approved digital proof.)

### **Stage 4: Instant Pricing, Turnaround & B2B Procurement Handoff**

* Instant Pricing Engine: Calculate price dynamically in src/lib/laser/pricingCalculator.ts using:  
  1. Material area (bounding box \+ waste margin)  
  2. Estimated machine time (total cut path length \+ engrave fill area)  
  3. Setup fee \+ quantity breaks  
* Turnaround & Fulfillment Options:  
  * Standard Shipping  
  * Local Space Coast Pickup (Brevard County)  
  * 48-Hour Rush Toggle (high-margin upsell for aerospace test-stand or marine rigger emergencies)  
* Two-Track Checkout (Crucial for B2B):  
  * Track A — Instant Checkout: Stripe credit card checkout for DIYers, marine riggers, and NASA/Space Force P-Card holders.  
  * Track B — "Create Formal Quote" (B2B Handoff): Generates a downloadable 30-day Formal Quote PDF and a shareable payment link so an engineer can configure the DXF job and email the link straight to their purchasing department or manager to pay or issue a PO / Net 30 invoice.

### **Stage 5: Production Handoff (Operator Dashboard)**

Once paid (or approved via PO), the Admin Job View for each order provides a single Production Packet:

* LightBurn-Ready File (.svg / .dxf): Pre-cleaned, unit-locked, stripped of reference dimensions, and color-mapped to \#FF0000 / \#000000 / \#0000FF.  
* Original Customer .dxf: Kept intact as an audit backup in case you need to inspect a spline or tolerance callout.  
* Auto-Generated Job Traveler (PDF/UI Card): Shows Order ID, customer contact, material \+ thickness, quantity, bounding box dimensions, estimated cut/engrave path length, operator notes, and due date/rush badge.

### **Stage 6: Laser Execution, QC & Reorder Loop**

* Execution: Download the normalized file, open it in LightBurn (where red/black/blue layers map to saved material library speeds/powers), align on the bed, and run the job.  
* Status & Proof of Completion: Clicking "Mark Complete" in the admin view notifies the customer for pickup or provides tracking, and can optionally attach an automated Certificate of Conformance (CoC) for serialized or aerospace batches.  
* Saved Parts Library: The verified DXF \+ material spec is automatically saved to the customer's account for 1-click reorders on future batches.

### **UX Safety Net: The "Manual Review" Escape Hatch**

Even the best DXF parser will occasionally hit a messy CAD export (3D DXF projections, corrupted splines, or custom tolerances). Include a "Flag for Quick Review" button on any warning screen. It submits the raw DXF \+ selected material/quantity straight to the admin queue so you can inspect it in LightBurn, adjust pricing if needed, and send a 1-click payment link.

# **Part 2: Wireframe, Route & Database Technical Spec**

## **1\. Next.js App Router Map**

### **Customer-Facing Pages (src/app/)**

* **\[Phase 2 \- Lean Launch\]** / — Landing & Multi-Path Intake Hub: Hero with direct drag-and-drop DXF/SVG uploader (no login wall) plus tabs for Upload CAD, CSV Batch Tags \[Phase 3\], and Marine Panel Builder.  
* **\[Phase 1 \- Local Prototype\]** /quote/new — Interactive DXF Workspace: Split-screen configurator for pre-flight checks, unit verification, layer-to-laser mapping, material selection, and live pricing (with Marine Panel Builder \+ local LightBurn SVG download, no DB/auth required yet).  
* **\[Phase 2 \- Lean Launch\]** /quote/\[shareToken\] — Shareable Quote & B2B Handoff Page: Read-only (or editable if owner) view of a configured job where a purchasing manager or P-Card holder can download the Formal Quote PDF or click Pay Now.  
* **\[Phase 2 \- Lean Launch\]** /orders/\[orderId\] — Order Confirmation & Status Tracker: Live production milestones (Paid \-\> In Production \-\> QC Passed \-\> Ready for Pickup / Shipped) and 1:1 dimensional proof PDF (with optional Certificate of Conformance \[Phase 3\]).  
* **\[Phase 3 \- Scale & B2B Automation\]** /account/parts — Saved Parts Library: Authenticated list of previously ordered DXFs with 1-Click Reorder.

### **Operator / Backstage Pages (src/app/admin/)**

* **\[Phase 2 \- Lean Launch\]** /admin/queue — Production Queue Dashboard: Filterable table of jobs (Needs Manual Review, Paid / Ready, In Production, Complete) sorted by due date and 48-Hour Rush priority.  
* **\[Phase 2 \- Lean Launch\]** /admin/orders/\[orderId\] — Operator Job Traveler & File Packet: One-click download for the LightBurn-ready normalized .svg/.dxf, original customer .dxf backup, material/thickness callouts, and status update triggers.

### **Backend API Routes (src/app/api/)**

* **\[Phase 2 \- Lean Launch\]** POST /api/dxf/parse — Accepts uploaded .dxf/.svg, uploads raw file to Supabase Storage, runs server-side geometry parsing \+ DFM checks, and returns normalized preview JSON \+ bounding box stats.  
* **\[Phase 2 \- Lean Launch\]** POST /api/quotes & PATCH /api/quotes/\[id\] — Creates/updates quote line items and recalculates authoritative pricing server-side.  
* **\[Phase 2 \- Lean Launch\]** GET /api/quotes/\[id\]/pdf — Generates the downloadable 30-day Formal Quote PDF \+ dimensional proof.  
* **\[Phase 2 \- Lean Launch\]** POST /api/checkout/stripe — Creates a Stripe Checkout session (instant credit card / P-Card) or triggers a B2B Net 30 invoice request \[Phase 3\].  
* **\[Phase 2 \- Lean Launch\]** POST /api/webhooks/stripe — Listens for checkout.session.completed, marks order paid, generates the final LightBurn-ready production file, and notifies the operator.  
* **\[Phase 2 \- Lean Launch\]** GET /api/admin/orders/\[id\]/export — Generates a signed download URL (or ZIP packet) containing the normalized LightBurn file \+ raw DXF \+ Job Traveler.

## **2\. Screen-by-Screen Wireframe & Component Spec**

### **Screen 1: Frictionless Upload & Multi-File Dropzone (/quote/new)**

```
+-------------------------------------------------------------------------+
| [Logo]   Upload CAD (.dxf/.svg) | CSV Batch Tags | Marine Panel Builder |
+-------------------------------------------------------------------------+
|                                                                         |
|   +-----------------------------------------------------------------+   |
|   |                  [ Drag & Drop .DXF / .SVG ]                    |   |
|   |        Drop one or multiple CAD files — no account needed       |   |
|   |      Max bed: 23.6" x 11.8" (MIRA 6X) / 35.4" x 17.7" (9X)      |   |
|   +-----------------------------------------------------------------+   |
|                                                                         |
|   Uploaded Parts Queue: [bracket_v2.dxf (OK)]  [gasket.dxf (Check)]     |
+-------------------------------------------------------------------------+
```

* Accept multi-file drops; each file becomes an independent configurable tab/item in the quote.  
* Show instant parsing feedback (no full page reload).

### **Screen 2: Interactive Pre-Flight, Layer Mapper & Configurator (Workspace)**

```
+------------------------------------------+------------------------------+
|  PREVIEW CANVAS (React-Konva, ssr:false) |  PART CONFIGURATOR           |
|  [Grid: ON] [Ruler] [Zoom Fit] [in | mm] |                              |
|                                          |  1. UNITS & DIMENSIONS       |
|   +----------------------------------+   |  Detected: 14.25 x 6.50 in   |
|   |      (Red #FF0000 = Cut)         |   |  [ Inches ] [ Millimeters ]  |
|   |     ______________________       |   |  [OK] Fits MIRA 6X Bed       |
|   |    |  O   [ENGRAVE]   O   |      |   |                              |
|   |    |______________________|      |   |  2. LAYER MAPPING            |
|   |                                  |   |  - Layer "OUTER" -> [Cut  v] |
|   |   [!] Open contour highlighted   |   |  - Layer "TEXT"  -> [Engr v] |
|   +----------------------------------+   |  - Layer "DIMS"  -> [Ignr v] |
|                                          |                              |
|  [ Flag File for Manual Review ]         |  3. MATERIAL & SPECS         |
|                                          |  Material: [Cast Acrylic  v] |
|                                          |  Thickness: [1/4" (6mm)   v] |
|                                          |  Adhesive: [x] 3M 467MP      |
|                                          |  Qty: [ 10 ] (15% tier off!) |
|                                          |  Notes: [__________________] |
|                                          |                              |
|                                          |  [x] I verify scale & layers |
|                                          |  TOTAL: $142.50              |
|                                          |  [ Continue to Checkout -> ] |
+------------------------------------------+------------------------------+
```

* DxfPreviewCanvas.tsx: Must be dynamically imported with ssr: false. Renders paths color-coded to LightBurn conventions (\#FF0000 cut, \#000000 engrave, \#0000FF score, dashed gray for ignored). Includes toggleable 1-inch/10mm grid and a click-to-measure ruler tool.  
* DfmAlertBanner.tsx: Surfaces warnings for bed-size overflow (MIRA 6X 23.6 x 11.8 in vs. MIRA 9X 35.4 x 17.7 in), open cut loops, duplicate overlapping lines, or micro-features.  
* Escape Hatch: Clicking "Flag File for Manual Review" saves the raw DXF \+ notes straight to /admin/queue with status manual\_review.

### **Screen 3: Fulfillment & Two-Track B2B Procurement (/quote/\[shareToken\])**

```
+-----------------------------------------+-------------------------------+
|  ORDER SUMMARY                          |  FULFILLMENT & PAYMENT        |
|  1. bracket_v2.dxf | 1/4" Delrin | x10  |                               |
|     14.25" x 6.50" | Cut: 42.1"         |  Delivery Method:             |
|                                         |  (*) Local Space Coast Pickup |
|  Subtotal:                   $142.50    |      (Brevard County - Free)  |
|  48-Hour Rush (+35%):         $49.88    |  ( ) Standard Shipping ($14)  |
|  Total:                      $192.38    |                               |
|                                         |  [x] 48-Hour Rush Turnaround  |
|  -------------------------------------  |                               |
|  NEED PURCHASING APPROVAL?              |  [ Pay Now with Card/P-Card ] |
|  [ Download 30-Day Formal Quote PDF ]   |  (Instant Stripe Checkout)    |
|  [ Copy Shareable Payment Link ]        |                               |
|  [ Request Net 30 / PO Invoice ]        |                               |
+-----------------------------------------+-------------------------------+
```

### **Screen 4: Operator Job View (/admin/orders/\[orderId\])**

* Header: Order \#, Customer Name/Company, Due Date, RUSH badge, Local Pickup vs. Shipping badge.  
* Production Packet Buttons: Download LightBurn SVG/DXF (unit-locked in in/mm, stripped of ignored layers, mapped to \#FF0000/\#000000/\#0000FF), Download Original Customer DXF (raw backup), and Print Job Traveler PDF.  
* Workflow Actions: Status stepper (Paid \-\> In Production \-\> QC Passed \-\> Ready for Pickup / Shipped), plus an optional Upload/Generate CoC PDF button for aerospace/GSE orders.

## **3\. Supabase Database Schema & Storage Buckets**

### **Storage Buckets (Supabase Storage)**

1. raw-uploads (Private): Original untouched .dxf/.svg files uploaded by customers.  
2. production-files (Private): Normalized, LightBurn-ready .svg/.dxf cut files generated by the portal.  
3. order-docs (Private, signed URLs): Formal Quote PDFs, 1:1 dimensional proofs, and Certificates of Conformance.

### **Postgres Tables (SQL Migration Starter)**

```
-- 1. Material Catalog (Managed by operator)
create table materials (
  id uuid primary key default gen_random_uuid(),
  name text not null,                 -- e.g., 'Cast Acrylic - Matte Black', 'Delrin (Acetal)'
  category text not null,             -- 'acrylic' | 'delrin' | 'anodized' | 'phenolic' | 'gasket' | 'foam'
  thickness_in numeric(6,4) not null, -- e.g., 0.2500
  sheet_width_in numeric(6,2) not null, -- raw stock sheet width, e.g., 24.00
  sheet_height_in numeric(6,2) not null, -- raw stock sheet height, e.g., 12.00
  cost_per_sq_in numeric(8,4) not null,
  cut_speed_in_per_min numeric(6,2) not null,
  engrave_rate_sq_in_per_min numeric(6,2) not null,
  kerf_in numeric(5,4) default 0.0060,
  supports_3m_adhesive boolean default false,
  is_active boolean default true
);

-- Note: Keep machine bed limits (MIRA_6X vs. MIRA_9X) in a single shared config
-- constant (src/lib/laser/machineConfig.ts) rather than hardcoding bed size in
-- every material row until the final laser model is purchased.

-- 2. Uploaded & Configured Parts (Powers Saved Parts Library & 1-Click Reorder)
create table parts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id), -- nullable for guest uploads
  source_type text not null default 'dxf_upload', -- 'dxf_upload' | 'marine_panel' | 'csv_batch'
  original_filename text,                 -- nullable for generated marine panels
  raw_file_path text,                     -- nullable for generated marine panels (Supabase Storage: raw-uploads/...)
  production_file_path text,              -- Supabase Storage: production-files/...
  config_json jsonb,                      -- stores MarinePanelConfig or batch parameters
  unit text not null default 'in',        -- 'in' | 'mm'
  width_in numeric(8,4) not null,
  height_in numeric(8,4) not null,
  total_cut_length_in numeric(10,3) default 0,
  total_engrave_area_sq_in numeric(10,3) default 0,
  layer_mapping jsonb not null default '{}', -- e.g., {"OUTER": "cut", "TEXT": "engrave", "DIMS": "ignore"}
  dfm_warnings jsonb not null default '[]',  -- e.g., [{"code": "OPEN_CONTOUR", "severity": "warning"}]
  is_saved_to_library boolean default false,
  created_at timestamptz default now()
);

-- 3. Quotes & Orders
create table orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,      -- e.g., 'SC-2026-1042'
  share_token text unique not null,       -- for B2B shareable quote/payment links
  user_id uuid references auth.users(id),
  customer_email text,
  customer_name text,
  company_name text,
  status text not null default 'draft',   -- 'draft' | 'quoted' | 'manual_review' | 'paid' | 'in_production' | 'qc_passed' | 'ready_for_pickup' | 'shipped'
  fulfillment_method text not null default 'local_pickup', -- 'local_pickup' | 'shipping'
  is_rush_48h boolean default false,
  payment_method text,                    -- 'stripe_card' | 'net_30_po'
  po_number text,
  stripe_session_id text,
  subtotal_cents integer not null default 0,
  rush_fee_cents integer not null default 0,
  shipping_cents integer not null default 0,
  total_cents integer not null default 0,
  quote_pdf_path text,
  coc_pdf_path text,
  quote_expires_at timestamptz,
  created_at timestamptz default now()
);

-- 4. Order Line Items
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade not null,
  part_id uuid references parts(id) not null,
  material_id uuid references materials(id) not null,
  quantity integer not null default 1,
  add_3m_adhesive boolean default false,
  keep_protective_masking boolean default true,
  operator_notes text,
  customer_verified_proof boolean default false,
  unit_price_cents integer not null,
  line_total_cents integer not null
);
```

## **4\. Pure CAD & Laser Logic (src/lib/laser/)**

Keep all geometry and pricing math decoupled from React so it can be unit-tested and run cleanly inside Next.js API routes:

* src/lib/laser/dxfParser.ts — Parses incoming .dxf (using dxf-parser) into a normalized internal entity structure (lines, arcs, circles, polylines, splines, layers) and calculates exact bounding box, total cut path length, and engrave area.  
* src/lib/laser/dfmChecker.ts — Validates parsed geometry against machine bed limits (defaulting to MIRA 6X 23.6 x 11.8 in and MIRA 9X 35.4 x 17.7 in), detects open cut contours, flags duplicate overlapping segments, and warns on features smaller than material kerf.  
* src/lib/laser/lightburnExporter.ts — Applies the customer's layer\_mapping, strips ignored layers, normalizes coordinates to origin (0, 0), and outputs a clean .svg (with explicit physical width="...in" height="...in" and viewBox, never raw 96 DPI pixels) using exact LightBurn colors (\#FF0000 at 0.001in stroke for Cut, \#000000 for Engrave, \#0000FF for Score).  
* src/lib/laser/pricingCalculator.ts — Computes material area \+ waste factor, estimated laser run time (from cut\_speed\_in\_per\_min), setup fee, quantity discount tiers, adhesive add-on, and 48-hour rush multiplier.

## **5\. Security, Authentication & Supabase RLS Policies**

### **Authentication Strategy: "Lazy Auth" (Deferred Sign-In)**

To balance zero-friction conversion with strong customer tracking and IP protection:

* Guest Sandbox (Stages 1-3): Allow visitors to upload a .dxf/.svg, verify units/layers, select materials, and view instant pricing using a temporary Supabase Anonymous Session.  
* Account Gate (Stage 4): Require a 1-click sign-in (Passwordless Email Magic Link or Google OAuth) before clicking "Save Part", "Create Formal Quote PDF", or "Continue to Checkout".  
* Seamless Handoff: Convert the anonymous session into a permanent auth.users record, attaching uploaded parts and orders to their permanent user\_id for Saved Parts Library and 1-Click Reorder tracking.  
* MVP Option: During early beta testing with local clients, a Hard Login Wall (Email Magic Link only) may be enabled via a feature flag before opening anonymous guest uploads to public traffic.

### **Upload Security & Abuse Prevention (POST /api/dxf/parse)**

* Strict File Validation: Enforce a 10 MB maximum file size and validate that uploads are plain-text ASCII .dxf or .svg files. Strip all \<script\> tags, external references, and inline event handlers from any uploaded .svg before rendering to prevent XSS.  
* Bot & Rate Limiting: Protect upload and parsing endpoints with invisible bot protection (e.g., Cloudflare Turnstile) and per-IP rate limiting.  
* Auto-Expiring Guest Uploads: Schedule a daily Supabase pg\_cron cleanup job to purge unclaimed anonymous uploads and draft parts older than 24 hours.

### **IP Protection, Private Buckets & B2B Shareable Links**

* Private Storage Only: All three Supabase Storage buckets (raw-uploads, production-files, order-docs) must remain strictly Private. Serve files exclusively via short-lived signed URLs (60-second expiry).  
* Shareable Quote Links (/quote/\[shareToken\]): Use cryptographically random tokens (never sequential order IDs) with a 30-day quote\_expires\_at timestamp. Render a flattened preview image and pricing summary on the public share page—do not expose raw .dxf downloads to unauthenticated viewers.

### **Commercial / Non-ITAR Compliance Guardrail**

Standard Next.js \+ Supabase hosting is not ITAR-compliant. Display a mandatory acknowledgment notice on the upload dropzone:  
"Commercial / Non-ITAR files only. Do not upload export-controlled defense technical data."

### **Supabase Row-Level Security (RLS) Starter SQL**

```sql
-- Enable RLS on customer-owned tables
alter table parts enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

-- Customers can only read/write their own parts
create policy "Users manage own parts"
  on parts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Customers can only view their own orders
create policy "Users view own orders"
  on orders for select
  using (auth.uid() = user_id);

-- Customers can only view line items belonging to their own orders
create policy "Users view own order items"
  on order_items for select
  using (
    exists (
      select 1 from orders
      where orders.id = order_items.order_id
        and orders.user_id = auth.uid()
    )
  );

-- Note: Admin / Operator routes (/admin/*) and Stripe webhooks use the
-- Supabase Service Role key on the server side after verifying operator role.
```

## **6\. Material Pricing & Cut-Speed Seed Data (40W RF CO2 Baseline)**

Starter seed parameters calibrated for an AEON MIRA 6X (40W RF CO2, 23.6 x 11.8 in bed). Adjust cut\_speed\_in\_per\_min and cost\_per\_sq\_in after running physical test coupons on your machine.  
Note: Anodized Aluminum cannot be cut through with CO2 (cut\_speed\_in\_per\_min \= 0.00 indicates engrave/mark-only on pre-cut blanks or stock plates; the DFM checker should block "Cut Through" layers on CO2-engrave-only materials).

| Material Name | Category | Thickness (in) | Cost / sq in | Cut Speed (in/min) | Engrave Rate (sq in/min) | Kerf (in) | 3M 467MP |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Cast Acrylic \- Matte Black (1/8") | acrylic | 0.1250 | \$0.0550 | 35.00 | 12.00 | 0.0060 | Yes |
| Cast Acrylic \- Matte Black / Marine Backlit (1/4") | acrylic | 0.2500 | \$0.0950 | 16.00 | 12.00 | 0.0080 | Yes |
| Cast Acrylic \- Clear (1/8") | acrylic | 0.1250 | \$0.0480 | 35.00 | 12.00 | 0.0060 | Yes |
| Reverse-Engravable Acrylic \- Matte Black/Clear (1/8") | acrylic | 0.1250 | \$0.1100 | 32.00 | 12.00 | 0.0060 | Yes |
| Delrin (Acetal) \- Black (1/8") | delrin | 0.1250 | \$0.0850 | 28.00 | 10.00 | 0.0070 | No |
| Delrin (Acetal) \- Black (1/4") | delrin | 0.2500 | \$0.1650 | 12.00 | 10.00 | 0.0090 | No |
| Anodized Aluminum \- Black Tag Blank (0.032", Mark Only) | anodized | 0.0320 | \$0.1100 | 0.00 | 14.00 | 0.0000 | Yes |
| Anodized Aluminum \- Black Panel Stock (0.063", Mark Only) | anodized | 0.0630 | \$0.1800 | 0.00 | 14.00 | 0.0000 | Yes |
| 2-Ply Phenolic / LaserMAX \- White-on-Black (1/16") | phenolic | 0.0625 | \$0.0650 | 48.00 | 16.00 | 0.0050 | Yes |
| 2-Ply Phenolic / LaserMAX \- White-on-Red (1/8") | phenolic | 0.1250 | \$0.0900 | 30.00 | 16.00 | 0.0060 | Yes |
| EVA Shadow Foam \- Dual-Layer FOD (1/2") | foam | 0.5000 | \$0.0450 | 45.00 | 18.00 | 0.0100 | No |

### **Pricing Calculator Default Constants (src/lib/laser/pricingCalculator.ts)**

* Material Waste Multiplier: 1.25x (accounts for sheet nesting margin and scrap)  
* Machine Run Rate: \$1.75 / minute  
* Per-Order Setup Fee: \$15.00 (minimum order floor: \$35.00)  
* 3M 467MP Adhesive Add-On: \$0.03 / sq in  
* Quantity Discount Tiers: 10-24 pcs \= 15% off \| 25-49 pcs \= 25% off \| 50+ pcs \= 35% off  
* 48-Hour Rush Turnaround: \+35% of subtotal

### **Postgres Seed Script (materials)**

```sql
insert into materials (
  name, category, thickness_in, sheet_width_in, sheet_height_in,
  cost_per_sq_in, cut_speed_in_per_min, engrave_rate_sq_in_per_min,
  kerf_in, supports_3m_adhesive
) values
  ('Cast Acrylic - Matte Black (1/8")', 'acrylic', 0.1250, 24.00, 12.00, 0.0550, 35.00, 12.00, 0.0060, true),
  ('Cast Acrylic - Matte Black / Marine Backlit (1/4")', 'acrylic', 0.2500, 24.00, 12.00, 0.0950, 16.00, 12.00, 0.0080, true),
  ('Cast Acrylic - Clear (1/8")', 'acrylic', 0.1250, 24.00, 12.00, 0.0480, 35.00, 12.00, 0.0060, true),
  ('Reverse-Engravable Acrylic - Matte Black/Clear (1/8")', 'acrylic', 0.1250, 24.00, 12.00, 0.1100, 32.00, 12.00, 0.0060, true),
  ('Delrin (Acetal) - Black (1/8")', 'delrin', 0.1250, 24.00, 12.00, 0.0850, 28.00, 10.00, 0.0070, false),
  ('Delrin (Acetal) - Black (1/4")', 'delrin', 0.2500, 24.00, 12.00, 0.1650, 12.00, 10.00, 0.0090, false),
  ('Anodized Aluminum - Black Tag Blank (0.032", Mark Only)', 'anodized', 0.0320, 24.00, 12.00, 0.1100, 0.00, 14.00, 0.0000, true),
  ('Anodized Aluminum - Black Panel Stock (0.063", Mark Only)', 'anodized', 0.0630, 24.00, 12.00, 0.1800, 0.00, 14.00, 0.0000, true),
  ('2-Ply Phenolic / LaserMAX - White-on-Black (1/16")', 'phenolic', 0.0625, 24.00, 12.00, 0.0650, 48.00, 16.00, 0.0050, true),
  ('2-Ply Phenolic / LaserMAX - White-on-Red (1/8")', 'phenolic', 0.1250, 24.00, 12.00, 0.0900, 30.00, 16.00, 0.0060, true),
  ('EVA Shadow Foam - Dual-Layer FOD (1/2")', 'foam', 0.5000, 24.00, 12.00, 0.0450, 45.00, 18.00, 0.0100, false);
```

## **7\. Marine Panel Builder Spec (MVP)**

### **MVP Scope (Template-Driven, Not Freeform CAD)**

To deliver immediate value without overwhelming customers or development, the MVP focuses on a template-driven builder rather than a full in-browser CAD canvas:

* **Guided Layout Builder:** Users select panel dimensions (or choose auto-sizing based on component count), choose 4, 6, 8, or 12 rocker switches arranged in 1 or 2 rows, and optionally toggle matching push-button circuit breakers directly underneath each switch.  
* **Labels & Icon Library:** Provides custom text labels per position and a curated library of \~25 standard marine icons (Bilge Pump, Nav Lights, Anchor Light, Livewell, Horn, Courtesy Lights, Wiper, Blower, Fish Finder, etc.).  
* **Backlight Color & Corner Radius:** Configurable LED backlighting in Red, Blue, or White, along with configurable outer corner radius (0.125" to 0.500").  
* **Assembly Options:** Offers "Bare Cut Panel", "Bare Panel \+ Waterproof LED Strip", or "Request Pre-Wired Kit". For checkout handling, bare\_panel and bare\_with\_led (flat add-on fee for diffuser backing \+ 12V LED strip) can use instant Stripe checkout, while request\_prewired routes straight to manual review/quote rather than instant checkout to avoid unverified switch wiring specs.  
* **Deferred to V2:** Arbitrary freeform drag-and-drop component positioning and complex multi-device cutouts (e.g., custom Garmin or Simrad MFDs) will launch in V2 after cutting real test panels on the physical laser.

### **Parametric Data Model (MarinePanelConfig)**

```ts
export interface MarinePanelComponent {
  id: string;
  type: 'carling_rocker' | 'circuit_breaker' | 'push_button_19mm' | 'push_button_22mm' | 'gauge_2in' | 'gauge_3in';
  xIn: number;
  yIn: number;
  label?: string;
  iconId?: string;
}

export interface MarinePanelConfig {
  widthIn: number;
  heightIn: number;
  cornerRadiusIn: number;
  materialId: string;
  backlightColor: 'red' | 'blue' | 'white';
  mountingHoles: {
    enabled: boolean;
    insetIn: number;
    diameterIn: number;
  };
  layoutMode: 'grid' | 'freeform';
  assemblyOption: 'bare_panel' | 'bare_with_led' | 'request_prewired';
  components: MarinePanelComponent[];
}
```

### **Standard Marine Cutout Library (src/lib/laser/marineComponents.ts)**

Exact component dimensions in inches implemented for parametric cut paths:

* **Carling / Contura Rocker Switches:** 0.830" wide x 1.450" high rectangular cutout.  
* **Push-Button Thermal Circuit Breakers:** 0.438" (7/16") or 0.500" (1/2") round cutout.  
* **Stainless LED Push Buttons:** 19mm (0.748" dia) or 22mm (0.866" dia) round cutout.  
* **Standard Marine Round Gauges:** 2.0625" (2-1/16") and 3.375" (3-3/8") round cutouts.  
* **Corner Mounting Screw Holes:** 0.177" (\#8 screw) or 0.201" (\#10 screw) diameter, standard 0.375" edge inset.  
* **Kerf Calibration Note:** Final cutout dimensions should include fine-tuned kerf offsets calibrated on actual test cuts of 1/4" cast acrylic on your machine.

### **React-Konva Preview & Marine DFM Checks**

* **Interactive Canvas:** Real-world inch-to-pixel scaling with toggleable 0.125" and 0.250" grid snapping. Displays a simulated LED backlit glow effect using Konva shadowColor (red, blue, or white) and shadowBlur on engraved labels.  
* **Bed Limit Guardrail:** Flags any panel exceeding machine boundaries (MIRA 6X 23.6" x 11.8" or MIRA 9X 35.4" x 17.7").  
* **Minimum Bridge Spacing:** Enforces 0.35" to 0.50" minimum acrylic spacing between switch cutouts to prevent cracking or structural failure when snapping switches in.  
* **Mounting Clearance Guardrail:** Verifies that corner screws and perimeter mounting holes maintain adequate clearance from all internal switch cutouts.

### **LightBurn Export Additions (lightburnExporter.ts)**

* **Physical Unit SVG:** Exports valid SVG with explicit width and height in inches plus viewBox, never raw pixel dimensions.  
* **Standard Color Mapping:** Outer perimeter and cutout contours use \#FF0000 (0.001 in hairline cut), and labels/icons use \#000000 (engrave fill).  
* **Font-to-Path Conversion:** Converts custom text and icons to vector paths server-side using opentype.js (with 1–2 bundled clean sans-serif fonts such as Inter or Roboto stored directly in the repository) before SVG generation, ensuring LightBurn never substitutes fonts or misaligns text.  
* **Reverse-Engrave Mirror Toggle:** Provides a 1-click horizontal mirror export option for reverse engraving. Note that reverse engraving specifically applies to reverse-engravable acrylic (clear acrylic with a thin matte black backing, where the laser ablates the backing so light shines through). Solid opaque matte black acrylic requires cut-through lettering with a separate bonded translucent diffuser, not simple surface engraving.

### **1:1 Printable Fitment Proof PDF**

Provides a downloadable 1:1 scale PDF proof complete with an exact 1-inch calibration check square. Boaters and riggers can print the proof at 100% scale on standard paper and tape it directly over their helm console to verify cutout positions, gauge clearances, and overall fitment before placing an order. Note that standard US Letter paper fits panels up to roughly 10" x 7.5" on a single page; panels exceeding these dimensions will display a "too large for single-page Letter print" notice in V1, with tiled multi-page printing and alignment crosshairs deferred to V2.

## **8\. VS Code & Antigravity CLI (agy) Kickoff Steps**

1. Save this exported Markdown file into the repo as docs/dxf-intake-spec.md.  
2. Add a reference in GEMINI.md:  
   Follow @docs/dxf-intake-spec.md for the DXF job intake flow, Supabase schema, and LightBurn SVG export pipeline.  
3. Launch agy in VS Code and run /plan to scaffold Phase 1: install dxf-parser and react-konva, implement dxfParser.ts, marinePanelBuilder.ts, dfmChecker.ts, and lightburnExporter.ts with unit tests, and build the /quote/new split-screen page with a client-only Konva preview canvas, in/mm unit toggle, layer-to-operation mapper, and a "Download LightBurn SVG" test button to verify DXF parser or Marine Panel Builder SVG export directly in LightBurn before wiring up Supabase and Stripe.

