# Project: Custom Laser Engraving & Fabrication Portal

## Business Context
- **Location:** Space Coast, Florida (Brevard County — serving NASA/KSC, Space Force, aerospace Tier 2/3 subcontractors, local marine riggers/boaters, and robotics teams).
- **Goal:** A self-serve, engineer-friendly web portal that eliminates slow manual quoting by letting customers configure layouts or upload CSVs, preview designs, check out, and automatically generate production-ready SVG/DXF cut files.

## Target Product Verticals (MVP Priority)
1. **GSE Tags & Legend Plates (B2B):** CSV upload of serial numbers/labels -> automated grid layout -> anodized aluminum tags & 2-ply acrylic control panel labels.
2. **Marine Illuminated LED Switch & Gauge Panels:** Interactive 2D canvas where boaters/riggers set panel dimensions, drop standard gauge/switch cutouts, customize labels, and preview LED backlight colors (red, blue, white).
3. **Robotics & Vision Parts:** Custom Delrin mechanical plates, sensor mounts, gaskets, and high-contrast AprilTag/ArUco calibration boards.
4. **Mission & Unit Plaques:** Custom Space Coast launch/military awards.

## Physical Hardware & CAD Constraints
- **Target Machines (AEON RF CO2):**
  - **MIRA 9X:** 35.4 × 17.7 in bed (75W RF CO2) — **default machine bed constraint** across all portal verticals (tags, marine center-console switch panels, robotics parts, and plaques).
  - **MIRA 6X / 9S (Optional Profiles):** 23.6 × 11.8 in (40W RF CO2) and 35.5 × 23.6 in (100W CO2).
- **Laser File Export Rules (LightBurn / RDWorks):**
  - Always use real-world physical units (`in` or `mm`) in exported SVG `width`/`height` and `viewBox` attributes—never rely on arbitrary screen pixels (96 DPI vs 72 DPI mismatches ruin part tolerances).
  - Color-code vector layers consistently:
    - `#FF0000` (Red) = Cut through (0.001 in / hairline stroke)
    - `#000000` (Black) = Engrave / Fill
    - `#0000FF` (Blue) = Score / Mark

## Tech Stack & Coding Conventions
- Follow `@docs/dxf-intake-spec.md` for the DXF job intake flow, Supabase schema, and LightBurn SVG export pipeline.
- **Framework:** Next.js (App Router), TypeScript (strict), Tailwind CSS.
- **Architecture:**
  - Keep pure CAD/SVG/DXF geometry and pricing math in `src/lib/laser/` (zero React imports so it can be unit-tested and run on the server).
  - Dynamically import any 2D `<canvas>` components (Konva/Fabric) with `ssr: false`.
- **Payments & Orders (Future Phase):** Stripe supporting instant credit cards (for NASA/Space Force P-Cards) and B2B Net 30/60 invoicing.
