"""
Upgraded High-Resolution Technical Diagrams for KOLKATA ONE Proof of Prototype.
Optimized for crystal-clear readability, larger dimensions, and zero visual clutter.
"""
import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import numpy as np

OUTPUT_DIR = r"C:\Users\PUNJ PANDEY\.gemini\antigravity\scratch\kolkata-one\proof_of_prototype\assets"
os.makedirs(OUTPUT_DIR, exist_ok=True)

plt.rcParams['font.sans-serif'] = ['Segoe UI', 'Arial', 'DejaVu Sans']
plt.rcParams['font.family'] = 'sans-serif'

# -------------------------------------------------------------
# 1. CONCEPT OVERVIEW DIAGRAM (Page 3)
# -------------------------------------------------------------
def make_concept_diagram():
    fig, ax = plt.subplots(figsize=(12, 6.0), dpi=300)
    ax.set_facecolor('#F8FAFC')
    fig.patch.set_facecolor('#F8FAFC')
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 6.0)
    ax.axis('off')

    # Central Engine Hub
    center_circle = patches.FancyBboxPatch((4.5, 2.0), 3.0, 2.2, boxstyle="round,pad=0.2,rounding_size=0.35",
                                          facecolor='#102A43', edgecolor='#16B8A6', linewidth=3)
    ax.add_patch(center_circle)
    ax.text(6.0, 3.4, 'KOLKATA ONE', ha='center', va='center', color='white', fontsize=17, fontweight='bold')
    ax.text(6.0, 2.9, 'Multimodal Mobility\nIntelligence Engine', ha='center', va='center', color='#16B8A6', fontsize=11, fontweight='bold')
    ax.text(6.0, 2.3, 'JIS Multi-Criteria Scoring\nGraph Pathfinding • Feeder Discovery', ha='center', va='center', color='#CBD5E1', fontsize=9)

    # 6 Surrounding Modes
    modes = [
        ("Green & Blue Metro", "Underwater River Tunnel\n& North-South Trunk Artery", 2.0, 4.6, '#16B8A6'),
        ("Hooghly Ferries", "Howrah Ghat <-> Fairlie\nCross-River Waterways", 6.0, 5.1, '#0284C7'),
        ("Suburban EMU Rail", "Sealdah & Howrah Local\nHeavy Commuter Rail Network", 10.0, 4.6, '#173B57'),
        ("Feeder Autos / Totos", "Bidhannagar & Sector V\nShared Last-Mile Feeder System", 10.0, 1.4, '#16A36A'),
        ("Heritage Trams", "Zero-Emission Electric\nHistoric College Street Network", 6.0, 0.9, '#9333EA'),
        ("Public City Buses", "CSTC & WBTC S-12 Direct\nMain Surface Corridors", 2.0, 1.4, '#FFAA45')
    ]

    for title, desc, x, y, color in modes:
        box = patches.FancyBboxPatch((x-1.5, y-0.65), 3.0, 1.3, boxstyle="round,pad=0.1,rounding_size=0.2",
                                    facecolor='white', edgecolor=color, linewidth=2.2)
        ax.add_patch(box)
        ax.text(x, y+0.25, title, ha='center', va='center', color='#102A43', fontsize=11, fontweight='bold')
        ax.text(x, y-0.22, desc, ha='center', va='center', color='#64748B', fontsize=8.5)

        # Connector arrow to center
        dx = 6.0 - x
        dy = 3.1 - y
        dist = np.sqrt(dx**2 + dy**2)
        ux, uy = dx/dist, dy/dist
        start_x = x + ux * 1.5
        start_y = y + uy * 0.65
        end_x = 6.0 - ux * 1.5
        end_y = 3.1 - uy * 1.1
        ax.annotate('', xy=(end_x, end_y), xytext=(start_x, start_y),
                    arrowprops=dict(arrowstyle="<->", color=color, lw=2.0, ls='--'))

    plt.title("Multimodal Ecosystem: Unifying Kolkata's Transit Silos into One Connected Layer",
              fontsize=14, fontweight='bold', color='#102A43', pad=18)
    plt.tight_layout()
    plt.savefig(os.path.join(OUTPUT_DIR, "diagram_01_concept_overview.png"), bbox_inches='tight')
    plt.close()
    print("Regenerated diagram_01_concept_overview.png")

# -------------------------------------------------------------
# 2. MOBILITY WORKFLOW DIAGRAM (Page 5)
# -------------------------------------------------------------
def make_workflow_diagram():
    fig, ax = plt.subplots(figsize=(12, 5.5), dpi=300)
    ax.set_facecolor('#F8FAFC')
    fig.patch.set_facecolor('#F8FAFC')
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 5.5)
    ax.axis('off')

    steps = [
        ("1. Commuter Input", "Origin & Destination\nTravel Preference\nDeparture Time", 1.3, '#102A43'),
        ("2. Spatial Discovery", "Identifies surrounding stops,\nfeeder totos, ferry piers,\n& walking connectors", 3.65, '#0284C7'),
        ("3. Multimodal Routing", "Traverses Metro, Ferries,\nSuburban Rail & Buses.\nGenerates candidate paths", 6.0, '#16B8A6'),
        ("4. JIS Scoring Engine", "Normalized weighting across\nTime (35%), Fare (25%),\nComfort (20%), Transfers (20%)", 8.35, '#FFAA45'),
        ("5. Explainable Output", "Ranked routes + Map layers\n'Why this route won'\nTrade-offs & sacrifices", 10.7, '#16A36A')
    ]

    for title, desc, x, color in steps:
        box = patches.FancyBboxPatch((x-1.05, 1.4), 2.1, 2.3, boxstyle="round,pad=0.1,rounding_size=0.25",
                                    facecolor='white', edgecolor=color, linewidth=2.2)
        ax.add_patch(box)
        badge = patches.Circle((x, 3.8), 0.32, facecolor=color, edgecolor='white', linewidth=2.0)
        ax.add_patch(badge)
        ax.text(x, 3.8, title.split('.')[0], ha='center', va='center', color='white', fontsize=12, fontweight='bold')
        ax.text(x, 3.1, title.split('. ')[1], ha='center', va='center', color='#102A43', fontsize=10.5, fontweight='bold')
        ax.text(x, 2.15, desc, ha='center', va='center', color='#64748B', fontsize=8.5, linespacing=1.25)

        # Arrow to next step
        if x < 10.0:
            ax.annotate('', xy=(x+1.45, 2.55), xytext=(x+1.05, 2.55),
                        arrowprops=dict(arrowstyle="-|>", color='#94A3B8', lw=3.0, mutation_scale=18))

    plt.title("The Mobility Workflow: End-to-End Commuter Decision Processing Pipeline",
              fontsize=14, fontweight='bold', color='#102A43', pad=18)
    plt.tight_layout()
    plt.savefig(os.path.join(OUTPUT_DIR, "diagram_02_workflow.png"), bbox_inches='tight')
    plt.close()
    print("Regenerated diagram_02_workflow.png")

# -------------------------------------------------------------
# 3. TECHNICAL ARCHITECTURE DIAGRAM (Page 6)
# -------------------------------------------------------------
def make_architecture_diagram():
    fig, ax = plt.subplots(figsize=(12, 6.2), dpi=300)
    ax.set_facecolor('#F8FAFC')
    fig.patch.set_facecolor('#F8FAFC')
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 6.2)
    ax.axis('off')

    # Tier 1: Client Layer
    box_client = patches.FancyBboxPatch((0.6, 4.0), 3.2, 1.8, boxstyle="round,pad=0.1,rounding_size=0.2",
                                        facecolor='white', edgecolor='#16B8A6', linewidth=2.2)
    ax.add_patch(box_client)
    ax.text(2.2, 5.45, 'CLIENT PRESENTATION LAYER', ha='center', va='center', color='#16B8A6', fontsize=9.5, fontweight='bold')
    ax.text(2.2, 4.95, 'React 19 + TypeScript + Vite', ha='center', va='center', color='#102A43', fontsize=11, fontweight='bold')
    ax.text(2.2, 4.4, 'Tailwind CSS v4 • Lucide Icons\nInteractive Leaflet (OSM)\nRecharts Mobility Analytics', ha='center', va='center', color='#64748B', fontsize=8.5)

    # Tier 2: API Gateway Layer
    box_api = patches.FancyBboxPatch((4.5, 4.0), 3.0, 1.8, boxstyle="round,pad=0.1,rounding_size=0.2",
                                     facecolor='white', edgecolor='#0284C7', linewidth=2.2)
    ax.add_patch(box_api)
    ax.text(6.0, 5.45, 'REST API GATEWAY', ha='center', va='center', color='#0284C7', fontsize=9.5, fontweight='bold')
    ax.text(6.0, 4.95, 'FastAPI + Uvicorn Engine', ha='center', va='center', color='#102A43', fontsize=11, fontweight='bold')
    ax.text(6.0, 4.4, 'POST /api/journeys/plan\nGET /api/locations\nGET /api/mobility-insights', ha='center', va='center', color='#64748B', fontsize=8.5)

    # Tier 3: Core Intelligence Services
    box_engine = patches.FancyBboxPatch((8.2, 4.0), 3.2, 1.8, boxstyle="round,pad=0.1,rounding_size=0.2",
                                        facecolor='white', edgecolor='#102A43', linewidth=2.2)
    ax.add_patch(box_engine)
    ax.text(9.8, 5.45, 'INTELLIGENCE SERVICES', ha='center', va='center', color='#102A43', fontsize=9.5, fontweight='bold')
    ax.text(9.8, 4.95, 'Python Intelligence Engine', ha='center', va='center', color='#102A43', fontsize=11, fontweight='bold')
    ax.text(9.8, 4.4, '• Multimodal NetworkX Graph\n• JIS Scoring & Explainability\n• Mobility Gap Diagnostics', ha='center', va='center', color='#64748B', fontsize=8.5)

    # Connecting arrows across top tiers
    ax.annotate('', xy=(4.5, 4.9), xytext=(3.8, 4.9), arrowprops=dict(arrowstyle="<->", color='#0284C7', lw=2.5))
    ax.annotate('', xy=(8.2, 4.9), xytext=(7.5, 4.9), arrowprops=dict(arrowstyle="<->", color='#102A43', lw=2.5))

    # Bottom Tier: Data & Transit Infrastructure
    box_data = patches.FancyBboxPatch((0.6, 0.6), 10.8, 2.7, boxstyle="round,pad=0.1,rounding_size=0.25",
                                      facecolor='white', edgecolor='#FFAA45', linewidth=2.2)
    ax.add_patch(box_data)
    ax.text(6.0, 2.95, 'STRUCTURED TRANSPORT NETWORK & DATA SCHEMAS (GTFS READY)', ha='center', va='center', color='#FFAA45', fontsize=11, fontweight='bold')

    sub_modules = [
        ("Verified Station Coordinates", "18+ Primary Hubs across Howrah,\nCentral, Riverfront & Salt Lake", 2.0, '#16B8A6'),
        ("Multimodal Transit Lines", "Green Line Metro, Hooghly Ferry,\nSuburban Rail, CSTC & WBTC Bus", 4.7, '#0284C7'),
        ("Last-Mile Feeder Network", "Shared 4-seater Autos, E-rickshaws\n(Totos) & Concourse Footpaths", 7.4, '#16A36A'),
        ("Simulated Mobility Feeds", "Hourly commuter demand curves,\nBottleneck & Transfer Friction index", 10.0, '#9333EA')
    ]

    for title, desc, x, color in sub_modules:
        sbox = patches.FancyBboxPatch((x-1.2, 0.85), 2.4, 1.8, boxstyle="round,pad=0.08,rounding_size=0.15",
                                      facecolor='#F8FAFC', edgecolor=color, linewidth=1.5)
        ax.add_patch(sbox)
        ax.text(x, 2.2, title, ha='center', va='center', color='#102A43', fontsize=9, fontweight='bold')
        ax.text(x, 1.45, desc, ha='center', va='center', color='#64748B', fontsize=7.8)

    # Vertical connectors from engines to data
    ax.annotate('', xy=(6.0, 4.0), xytext=(6.0, 3.3), arrowprops=dict(arrowstyle="<->", color='#64748B', lw=2.5, ls='--'))
    ax.annotate('', xy=(9.8, 4.0), xytext=(9.8, 3.3), arrowprops=dict(arrowstyle="<->", color='#64748B', lw=2.5, ls='--'))

    plt.title("System Architecture: Decoupled Multi-Tier Platform Topology",
              fontsize=14, fontweight='bold', color='#102A43', pad=18)
    plt.tight_layout()
    plt.savefig(os.path.join(OUTPUT_DIR, "diagram_03_architecture.png"), bbox_inches='tight')
    plt.close()
    print("Regenerated diagram_03_architecture.png")

# -------------------------------------------------------------
# 4. JIS RADAR / WEIGHT COMPARISON (Page 15 - LARGE & LEGIBLE)
# -------------------------------------------------------------
def make_jis_radar():
    categories = ['Travel Duration\n(Time 35%)', 'Fare Slabs\n(Cost 25%)', 'Walking Distance\n(Pedestrian 20%)', 'Vehicle Transfers\n(Friction 20%)']
    N = len(categories)
    angles = [n / float(N) * 2 * np.pi for n in range(N)]
    angles += angles[:1]

    fig, ax = plt.subplots(figsize=(8.5, 7.5), subplot_kw=dict(polar=True), dpi=300)
    fig.patch.set_facecolor('#F8FAFC')
    ax.set_facecolor('#F8FAFC')

    # Data for preferences
    prefs = {
        'Fastest (Metro Focus)': [0.55, 0.15, 0.15, 0.15],
        'Cheapest (Bus Focus)': [0.15, 0.55, 0.15, 0.15],
        'Least Walking (Senior)': [0.20, 0.15, 0.50, 0.15],
        'Fewest Transfers': [0.20, 0.15, 0.15, 0.50],
        'Balanced Commute': [0.35, 0.25, 0.20, 0.20]
    }
    colors = {
        'Fastest (Metro Focus)': '#0D9488',
        'Cheapest (Bus Focus)': '#16A36A',
        'Least Walking (Senior)': '#9333EA',
        'Fewest Transfers': '#F59E0B',
        'Balanced Commute': '#102A43'
    }

    for name, vals in prefs.items():
        v = vals + vals[:1]
        ax.plot(angles, v, linewidth=3.0, linestyle='solid', label=name, color=colors[name])
        ax.fill(angles, v, color=colors[name], alpha=0.12)

    ax.set_theta_offset(np.pi / 2)
    ax.set_theta_direction(-1)
    plt.xticks(angles[:-1], categories, color='#102A43', size=11, weight='bold')
    ax.set_rlabel_position(25)
    plt.yticks([0.2, 0.4, 0.6], ["20%", "40%", "60%"], color="#64748B", size=9, weight='bold')
    plt.ylim(0, 0.65)
    
    # Grid lines styling
    ax.grid(color='#CBD5E1', linestyle='--', linewidth=1.2)
    ax.spines['polar'].set_color('#94A3B8')

    plt.legend(loc='lower center', bbox_to_anchor=(0.5, -0.22), ncol=3, fontsize=9.5, frameon=True, facecolor='white', edgecolor='#E2E8F0')
    plt.title("Journey Intelligence Score (JIS) Preference Weighting Radar", size=13, weight='bold', color='#102A43', pad=25)
    plt.tight_layout()
    plt.savefig(os.path.join(OUTPUT_DIR, "diagram_04_jis_weights.png"), bbox_inches='tight')
    plt.close()
    print("Regenerated diagram_04_jis_weights.png with enhanced size and readability")

# -------------------------------------------------------------
# 5. STRATEGIC ROADMAP DIAGRAM (Page 16 - LARGE & BALANCED)
# -------------------------------------------------------------
def make_roadmap_diagram():
    fig, ax = plt.subplots(figsize=(12, 5.8), dpi=300)
    ax.set_facecolor('#F8FAFC')
    fig.patch.set_facecolor('#F8FAFC')
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 5.8)
    ax.axis('off')

    phases = [
        ("PHASE 1 (Delivered)", "Proof of Prototype", "• Complete multimodal graph\n• JIS multi-criteria engine\n• Howrah <-> Sector V corridor\n• Production web MVP on Netlify", 1.5, '#16B8A6'),
        ("PHASE 2 (Q3-Q4 2026)", "Real-Time Telemetry", "• KMRC Metro real-time API\n• WBTC bus GPS telemetry\n• River ferry jetty departure feed\n• Crowdsourced feeder toto lines", 4.5, '#0284C7'),
        ("PHASE 3 (2027)", "Pilot Corridor Trial", "• Physical QR wayfinding totems\n• Bilingual Bengali/English voice\n• Integrated smart ticketing pilot\n• Field validation with 10K riders", 7.5, '#FFAA45'),
        ("PHASE 4 (2028+)", "Metropolitan Scale", "• Full KMDA territory expansion\n• AI predictive chokepoint diversion\n• Dynamic municipal fleet balancing\n• State transport policy integration", 10.5, '#102A43')
    ]

    # Horizontal timeline bar
    ax.plot([1.5, 10.5], [3.3, 3.3], color='#CBD5E1', lw=7, zorder=1)

    for phase_tag, title, bullets, x, color in phases:
        # Timeline node
        node = patches.Circle((x, 3.3), 0.26, facecolor=color, edgecolor='white', linewidth=3.0, zorder=2)
        ax.add_patch(node)

        # Upper Tag
        ax.text(x, 4.0, phase_tag, ha='center', va='center', color=color, fontsize=10, fontweight='bold')

        # Content Card below
        card = patches.FancyBboxPatch((x-1.35, 0.6), 2.7, 2.3, boxstyle="round,pad=0.1,rounding_size=0.25",
                                     facecolor='white', edgecolor=color, linewidth=2.2, zorder=3)
        ax.add_patch(card)
        ax.text(x, 2.45, title, ha='center', va='center', color='#102A43', fontsize=11, fontweight='bold')
        ax.text(x, 1.45, bullets, ha='center', va='center', color='#64748B', fontsize=8.5, linespacing=1.3)

    plt.title("Strategic Implementation Roadmap: From Sandbox Ideathon to Citywide Grid",
              fontsize=14, fontweight='bold', color='#102A43', pad=18)
    plt.tight_layout()
    plt.savefig(os.path.join(OUTPUT_DIR, "diagram_05_roadmap.png"), bbox_inches='tight')
    plt.close()
    print("Regenerated diagram_05_roadmap.png with enhanced layout")

if __name__ == "__main__":
    make_concept_diagram()
    make_workflow_diagram()
    make_architecture_diagram()
    make_jis_radar()
    make_roadmap_diagram()
    print("All upgraded diagrams generated successfully!")
