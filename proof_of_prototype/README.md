# SANDBOX CCU — PROOF OF PROTOTYPE
## KOLKATA TRANSPORTATION | REIMAGINING URBAN MOBILITY
### Techno India University, Kolkata • Transportation Domain

**Project:** KOLKATA ONE  
**Team:** AKYA  
**Tagline:** ONE CITY. CONNECTED MOVEMENT.  
**Live Netlify Deployment:** [https://kolkata-one.netlify.app](https://kolkata-one.netlify.app)  
**Backend API Documentation:** `http://localhost:8000/docs`

---

## 1. Document Overview

This directory contains the complete submission package for the **Sandbox CCU Ideathon** at Techno India University, Kolkata.

- **Master PDF:** `Kolkata_Transportation_Proof_of_Prototype.pdf` (16 Pages, A4 Landscape, 300 DPI publication quality).
- **Editable Generator Script:** `generate_pdf_report.py` (ReportLab Python implementation with modular styling, custom running canvas, and dynamic page numbering).
- **Screenshot Automation:** `capture_screenshots.js` (Puppeteer script that captured authentic 2x retina screenshots from the running application).
- **Diagram Generator:** `generate_technical_diagrams.py` (Matplotlib script that generated 5 crisp vector-grade architectural and workflow diagrams).

---

## 2. Directory Structure

```
proof_of_prototype/
├── Kolkata_Transportation_Proof_of_Prototype.pdf  # Master 16-page submission PDF
├── generate_pdf_report.py                         # Editable Python source script
├── README.md                                      # This summary documentation
└── assets/                                        # All high-resolution visual assets
    ├── cover_cinematic.jpg                        # Cinematic twilight cover of Kolkata
    ├── scene_real_world.jpg                       # Sector V Multimodal Interchange scene
    ├── diagram_01_concept_overview.png            # Multimodal Transit Ecosystem diagram
    ├── diagram_02_workflow.png                    # End-to-End Mobility Workflow diagram
    ├── diagram_03_architecture.png                # Multi-tier System Architecture diagram
    ├── diagram_04_jis_weights.png                 # JIS Preference Weighting Radar chart
    ├── diagram_05_roadmap.png                     # Strategic 4-Phase Implementation Roadmap
    ├── screen_01_landing.png                      # Authentic Landing View screenshot
    ├── screen_02_dashboard.png                    # Authentic City Dashboard screenshot
    ├── screen_03_planner_fastest.png              # Authentic Planner (Fastest) screenshot
    ├── screen_04_planner_cheapest.png             # Authentic Planner (Cheapest) screenshot
    ├── screen_05_modal_itinerary.png              # Authentic Itinerary Modal screenshot
    ├── screen_06_explore.png                      # Authentic Network Directory screenshot
    ├── screen_07_insights.png                     # Authentic Mobility Insights screenshot
    └── screen_08_about.png                        # Authentic About Team AKYA screenshot
```

---

## 3. Page Structure of the Master PDF

1. **Page 1 — Cinematic Cover:** Sandbox CCU branding, project identity, Techno India University, and twilight visualization of Kolkata transit.
2. **Page 2 — The City and The Problem:** Analytical breakdown of commuter dilemmas, bridge congestion, and why mainstream navigation apps fail in Kolkata.
3. **Page 3 — The Project Vision:** KOLKATA ONE core premise, differentiators, target user personas, and the multimodal concept diagram.
4. **Page 4 — The Solution in the Real World:** Believable implementation scenes (Sector V interchange, Hooghly river ferry skyway, Ultadanga rail loop).
5. **Page 5 — How the System Works:** 5-stage mobility workflow from commuter intent to explainable output.
6. **Page 6 — Technical Architecture:** System topology across React 19, FastAPI, Python intelligence engines, and transit graph layers.
7. **Page 7 — Prototype Overview & Live Deployment:** Verifiable live Netlify link (`https://kolkata-one.netlify.app`), tech stack, and data realism disclosures.
8. **Page 8 — Walkthrough 1 (Landing & Dashboard):** Authentic screenshots showing onboarding, live transit bulletin, and corridor shortcuts.
9. **Page 9 — Walkthrough 2 (Planner - Fastest):** Howrah to Sector V demonstration, winning Green Line Metro route (28m, ₹20, JIS 95.2), Leaflet map.
10. **Page 10 — Walkthrough 3 (Planner - Cheapest):** Dynamic re-ranking to WBTC City Bus (₹15, 62m, JIS 91.7) and explicit commuter sacrifice callout.
11. **Page 11 — Walkthrough 4 (Itinerary & Explorer):** Detailed multimodal leg modal, intermediate stops, crowd index, and station directory.
12. **Page 12 — Walkthrough 5 (Mobility Insights):** Recharts 24-hr demand curve, modal split pie chart, transfer friction bar chart, corridor bottleneck matrix.
13. **Page 13 — Prototype Capabilities Matrix:** Truthful engineering table detailing implemented vs. simulated vs. planned features.
14. **Page 14 — Practical Implementation in Kolkata:** Real-world feasibility: monsoonal conditions, extreme price sensitivity, and shared feeder autos/totos.
15. **Page 15 — Impact and Feasibility:** Expected impact vs. measured results, 35–45% time savings, decarbonization, and JIS multi-criteria radar chart.
16. **Page 16 — Strategic Roadmap & Closing Statement:** 4-phase implementation timeline, current limitations, and closing commitment: *"Kolkata deserves more than movement. It deserves meaningful mobility."*

---

## 4. How to Regenerate the PDF

To recompile or edit the PDF:
```bash
cd proof_of_prototype
python generate_pdf_report.py
```
Outputs `Kolkata_Transportation_Proof_of_Prototype.pdf` in the same directory.
