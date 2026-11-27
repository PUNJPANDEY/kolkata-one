import React, { useEffect, useState } from 'react';
import { useKolkataTheme } from '../context/themeCore';

const TRANSPORT_ILLUSTRATION_MODES = ['tram', 'taxi', 'bus', 'auto'] as const;
type IllustratedMode = (typeof TRANSPORT_ILLUSTRATION_MODES)[number];

const SCENE_DURATION_MS = 6200;

interface KolkataIllustratedStreetLayerProps {
  isPaused: boolean;
}

/**
 * Large-Scale Editorial Kolkata Travel-Poster Streetscape Illustration:
 * Portrays a cohesive, multi-plane Kolkata cityscape combining:
 * - Right-aligned Maidan / Riverfront promenade directly beneath Victoria Memorial
 *   & Howrah Bridge (leaves hero typography clear on clean paper on the left)
 * - Left & right colonial Esplanade facades with semicircular arched verandahs,
 *   louvered Calcutta green shutters, wrought-iron balustrades & Gulmohar trees
 * - Large foreground cobblestone boulevard cycling smoothly between finely inked
 *   travel-poster vehicles (Heritage Tram #255 -> Yellow Ambassador Taxi ->
 *   WBTC S-12 Bus -> Green-Yellow Autorickshaw) + responsive mobile composition.
 */
export const KolkataIllustratedStreetLayer: React.FC<KolkataIllustratedStreetLayerProps> = ({
  isPaused,
}) => {
  const { isMidnight } = useKolkataTheme();
  const [modeIndex, setModeIndex] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || isPaused) return;

    const timer = setInterval(() => {
      setModeIndex((prev) => (prev + 1) % TRANSPORT_ILLUSTRATION_MODES.length);
    }, SCENE_DURATION_MS);

    return () => clearInterval(timer);
  }, [isPaused]);

  const activeMode: IllustratedMode = TRANSPORT_ILLUSTRATION_MODES[modeIndex];

  // Editorial Travel-Poster Watercolour & Fine-Ink Palette (Cream Day & Midnight Illuminated)
  const ink = isMidnight ? '#CFDCEB' : '#122645';
  const sandstoneLight = isMidnight ? '#192947' : '#F1E2C6';
  const sandstoneMid = isMidnight ? '#13203A' : '#DFC79E';
  const colonnadeShade = isMidnight ? '#0E1A31' : '#C6AB80';
  const shutterAccent = isMidnight ? '#2A5A49' : '#2E6A56';
  const terracotta = isMidnight ? '#C95A42' : '#C84B31';
  const marigold = isMidnight ? '#F2B233' : '#EAA218';
  const cobalt = isMidnight ? '#4A93CB' : '#255D94';
  const tramCream = isMidnight ? '#DCE6F2' : '#FFF9EB';
  const emeraldAuto = isMidnight ? '#228B4E' : '#197D43';
  const vermilion = isMidnight ? '#E24A42' : '#C8232C';
  const treeFoliage = isMidnight ? '#163532' : '#346348';
  const treeHighlight = isMidnight ? '#224F49' : '#4C845E';
  const asphaltWash = isMidnight ? '#101B32' : '#DCD2C1';
  const pavementWash = isMidnight ? '#1B2945' : '#EFE7D6';
  const railInk = isMidnight ? '#6D8DB5' : '#516683';
  const windowGlow = isMidnight ? '#FCD34D' : '#F6E7C8';

  const renderTransportVehicle = (mode: IllustratedMode, visible: boolean, mobile = false) => {
    const restY = mobile ? 0 : -28;
    const enterY = mobile ? 4 : -24;
    const commonStyle: React.CSSProperties = {
      opacity: visible ? 1 : 0,
      transform: visible
        ? `translate3d(0px, ${restY}px, 0) scale(1)`
        : `translate3d(-34px, ${enterY}px, 0) scale(0.985)`,
      transition:
        'opacity 1500ms cubic-bezier(0.22, 1, 0.36, 1), transform 5800ms cubic-bezier(0.25, 0.46, 0.45, 0.94)',
    };

    switch (mode) {
      case 'tram':
        return (
          <g style={commonStyle} data-testid={mobile ? undefined : 'illus-vehicle-tram'}>
            <ellipse cx="1095" cy="754" rx="235" ry="20" fill={ink} opacity={isMidnight ? 0.42 : 0.16} />
            {isMidnight && <polygon points="885,720 675,758 870,775" fill="#FDE047" opacity="0.24" />}
            <line x1="1080" y1="430" x2="1128" y2="548" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="1079" cy="428" r="4" fill={vermilion} />
            <rect x="1040" y="534" width="108" height="16" rx="5" fill={sandstoneMid} stroke={ink} strokeWidth="2.2" />
            <path
              d="M895 572 Q895 546 928 546 L1284 546 Q1315 546 1318 574 L1322 726 Q1322 738 1306 738 L902 738 Q886 738 886 724 Z"
              fill={tramCream}
              stroke={ink}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M887 664 L1320 664 L1322 724 Q1322 738 1306 738 L902 738 Q886 738 886 724 Z"
              fill={cobalt}
              stroke={ink}
              strokeWidth="2.5"
            />
            <rect x="886" y="714" width="436" height="22" rx="4" fill={marigold} stroke={ink} strokeWidth="2" />
            <rect x="908" y="556" width="66" height="14" rx="3" fill={marigold} stroke={ink} strokeWidth="1.6" />
            <text x="941" y="566.5" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#122645">
              255 TRAM
            </text>
            <rect x="904" y="582" width="38" height="58" rx="4" fill={windowGlow} fillOpacity="0.88" stroke={ink} strokeWidth="2" />
            <rect x="948" y="582" width="38" height="58" rx="4" fill={windowGlow} fillOpacity="0.88" stroke={ink} strokeWidth="2" />
            {[1008, 1064, 1120, 1176, 1232].map((wx) => (
              <rect
                key={wx}
                x={wx}
                y="584"
                width="46"
                height="54"
                rx="4"
                fill={windowGlow}
                fillOpacity="0.82"
                stroke={ink}
                strokeWidth="2"
              />
            ))}
            <circle cx="1087" cy="614" r="7" fill={ink} opacity="0.55" />
            <path d="M1076 638 Q1087 624 1098 638" fill={ink} opacity="0.55" />
            <rect x="1068" y="678" width="128" height="22" rx="3" fill={tramCream} stroke={ink} strokeWidth="1.6" />
            <text x="1132" y="692.5" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#122645" letterSpacing="1.1">
              ESPLANADE — SHYAMBAZAR
            </text>
            <circle cx="942" cy="692" r="11" fill={isMidnight ? '#FEF08A' : '#FFFDF8'} stroke={ink} strokeWidth="2.4" />
            <circle cx="962" cy="748" r="12" fill={ink} stroke={sandstoneLight} strokeWidth="2.2" />
            <circle cx="1006" cy="748" r="12" fill={ink} stroke={sandstoneLight} strokeWidth="2.2" />
            <circle cx="1210" cy="748" r="12" fill={ink} stroke={sandstoneLight} strokeWidth="2.2" />
            <circle cx="1254" cy="748" r="12" fill={ink} stroke={sandstoneLight} strokeWidth="2.2" />
          </g>
        );

      case 'taxi':
        return (
          <g style={commonStyle} data-testid={mobile ? undefined : 'illus-vehicle-taxi'}>
            <ellipse cx="1090" cy="756" rx="205" ry="18" fill={ink} opacity={isMidnight ? 0.45 : 0.17} />
            {isMidnight && <polygon points="905,708 690,750 885,772" fill="#FEF08A" opacity="0.28" />}
            <path
              d="M902 722 L906 672 Q912 654 962 644 L1006 588 Q1022 574 1068 574 L1176 574 Q1218 574 1244 636 L1284 654 Q1296 664 1294 720 Z"
              fill={marigold}
              stroke={ink}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <rect x="1086" y="553" width="66" height="21" rx="5" fill={vermilion} stroke={ink} strokeWidth="2.2" />
            <text x="1119" y="567" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFFDF8" letterSpacing="1">
              TAXI
            </text>
            <path d="M905 680 L1294 680 L1294 692 L904 692 Z" fill={cobalt} stroke={ink} strokeWidth="1.6" />
            <path d="M976 644 L1018 590 L1106 590 L1106 644 Z" fill={windowGlow} fillOpacity="0.88" stroke={ink} strokeWidth="2.2" />
            <path
              d="M1118 590 L1180 590 Q1204 606 1226 644 L1118 644 Z"
              fill={windowGlow}
              fillOpacity="0.85"
              stroke={ink}
              strokeWidth="2.2"
            />
            <circle cx="1048" cy="618" r="8" fill={ink} opacity="0.52" />
            <rect x="896" y="716" width="40" height="12" rx="3" fill="#E2E8F0" stroke={ink} strokeWidth="2.2" />
            <rect x="1260" y="714" width="42" height="12" rx="3" fill="#E2E8F0" stroke={ink} strokeWidth="2.2" />
            <circle cx="916" cy="672" r="11" fill={isMidnight ? '#FEF08A' : '#FFFDF8'} stroke={ink} strokeWidth="2.4" />
            <circle cx="984" cy="730" r="30" fill={ink} stroke={sandstoneLight} strokeWidth="2.8" />
            <circle cx="984" cy="730" r="12" fill="#E2E8F0" stroke={ink} strokeWidth="1.8" />
            <circle cx="1214" cy="730" r="30" fill={ink} stroke={sandstoneLight} strokeWidth="2.8" />
            <circle cx="1214" cy="730" r="12" fill="#E2E8F0" stroke={ink} strokeWidth="1.8" />
          </g>
        );

      case 'bus':
        return (
          <g style={commonStyle} data-testid={mobile ? undefined : 'illus-vehicle-bus'}>
            <ellipse cx="1095" cy="756" rx="242" ry="20" fill={ink} opacity={isMidnight ? 0.44 : 0.17} />
            {isMidnight && <polygon points="880,718 665,758 870,776" fill="#FEF08A" opacity="0.25" />}
            <rect x="874" y="538" width="462" height="196" rx="18" fill={tramCream} stroke={ink} strokeWidth="2.8" />
            <path
              d="M874 636 L1336 636 L1336 718 Q1336 734 1320 734 L890 734 Q874 734 874 718 Z"
              fill={cobalt}
              stroke={ink}
              strokeWidth="2.4"
            />
            <rect x="874" y="616" width="462" height="22" fill={vermilion} stroke={ink} strokeWidth="1.8" />
            <rect x="896" y="548" width="124" height="16" rx="4" fill={ink} />
            <text x="958" y="559.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#FDE047" letterSpacing="0.8">
              S-12 HOWRAH — SEC V
            </text>
            {[948, 1018, 1088, 1158, 1228].map((wx) => (
              <rect
                key={wx}
                x={wx}
                y="572"
                width="58"
                height="40"
                rx="5"
                fill={windowGlow}
                fillOpacity="0.88"
                stroke={ink}
                strokeWidth="2"
              />
            ))}
            <rect x="886" y="572" width="46" height="44" rx="5" fill={windowGlow} fillOpacity="0.9" stroke={ink} strokeWidth="2" />
            <rect x="1296" y="572" width="28" height="138" rx="4" fill={sandstoneMid} stroke={ink} strokeWidth="2" />
            <circle cx="892" cy="696" r="10" fill={isMidnight ? '#FEF08A' : '#FFFDF8'} stroke={ink} strokeWidth="2.2" />
            <circle cx="964" cy="738" r="28" fill={ink} stroke={sandstoneLight} strokeWidth="2.6" />
            <circle cx="964" cy="738" r="11" fill="#E2E8F0" />
            <circle cx="1238" cy="738" r="28" fill={ink} stroke={sandstoneLight} strokeWidth="2.6" />
            <circle cx="1238" cy="738" r="11" fill="#E2E8F0" />
          </g>
        );

      case 'auto':
        return (
          <g style={commonStyle} data-testid={mobile ? undefined : 'illus-vehicle-auto'}>
            <ellipse cx="1090" cy="752" rx="158" ry="17" fill={ink} opacity={isMidnight ? 0.42 : 0.16} />
            {isMidnight && <polygon points="945,700 760,746 930,766" fill="#FEF08A" opacity="0.28" />}
            <path
              d="M956 646 Q978 564 1068 564 L1196 568 Q1226 576 1234 656 L1234 720 L952 720 Q944 686 956 646 Z"
              fill={marigold}
              stroke={ink}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M948 662 L1234 662 L1234 720 L952 720 Q946 688 948 662 Z"
              fill={emeraldAuto}
              stroke={ink}
              strokeWidth="2.6"
            />
            <rect x="950" y="688" width="284" height="9" fill="#FFFDF8" opacity="0.92" />
            <path d="M962 652 L982 586 L1026 586 L1026 652 Z" fill={windowGlow} fillOpacity="0.88" stroke={ink} strokeWidth="2.2" />
            <rect x="1040" y="588" width="140" height="68" rx="6" fill={ink} fillOpacity="0.16" stroke={ink} strokeWidth="2" />
            <circle cx="1078" cy="620" r="10" fill={ink} opacity="0.65" />
            <path d="M1062 654 Q1078 632 1094 654" fill={ink} opacity="0.65" />
            <circle cx="1142" cy="616" r="9.5" fill={ink} opacity="0.58" />
            <path d="M1126 654 Q1142 630 1158 654" fill={ink} opacity="0.58" />
            <path d="M926 710 Q958 692 986 714" fill={emeraldAuto} stroke={ink} strokeWidth="2.4" />
            <circle cx="944" cy="686" r="9.5" fill={isMidnight ? '#FEF08A' : '#FFFDF8'} stroke={ink} strokeWidth="2.2" />
            <circle cx="962" cy="730" r="24" fill={ink} stroke={sandstoneLight} strokeWidth="2.5" />
            <circle cx="962" cy="730" r="10" fill="#E2E8F0" />
            <circle cx="1192" cy="730" r="25" fill={ink} stroke={sandstoneLight} strokeWidth="2.5" />
            <circle cx="1192" cy="730" r="10.5" fill="#E2E8F0" />
          </g>
        );
    }
  };

  return (
    <div
      data-testid="illustrated-streetscape"
      data-active-scene={activeMode}
      className="absolute inset-0 overflow-hidden will-change-transform"
      style={{ transform: 'translate3d(0, calc(var(--k1-scroll, 0px) * -0.09), 0)' }}
    >
      {/* Desktop Wide Panoramic Kolkata Esplanade Streetscape */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="hidden md:block w-full h-full"
        fill="none"
      >
        <defs>
          <linearGradient id="k1RoadGradient" x1="0" y1="0" x2="1" y2="0.2">
            <stop offset="0%" stopColor={asphaltWash} stopOpacity="0.92" />
            <stop offset="50%" stopColor={sandstoneMid} stopOpacity="0.7" />
            <stop offset="100%" stopColor={asphaltWash} stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="k1PromenadeFade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={asphaltWash} stopOpacity="0" />
            <stop offset="18%" stopColor={asphaltWash} stopOpacity="0.72" />
            <stop offset="100%" stopColor={asphaltWash} stopOpacity="0.88" />
          </linearGradient>
          <radialGradient id="k1StreetLampPool" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FCD34D" stopOpacity={isMidnight ? '0.45' : '0.14'} />
            <stop offset="100%" stopColor="#FCD34D" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Right-Side Open Maidan / Riverfront Promenade under Victoria Memorial & Howrah Bridge (never touches left hero text!) */}
        <g opacity={isMidnight ? 0.88 : 0.92}>
          <rect x="680" y="346" width="760" height="22" fill="url(#k1PromenadeFade)" />
          <line
            x1="740"
            y1="357"
            x2="1440"
            y2="357"
            stroke={railInk}
            strokeWidth="1.2"
            strokeDasharray="14 12"
            opacity="0.58"
          />
          {/* Small Ambassador Taxi driving along the Maidan promenade */}
          <g className="k1-traffic-right" style={{ animationDuration: '26s', animationDelay: '-4s' }}>
            <path d="M740 361 L743 350 Q754 341 776 341 L788 350 L798 355 L798 361 Z" fill={marigold} stroke={ink} strokeWidth="1.4" />
            <circle cx="752" cy="362" r="4.5" fill={ink} />
            <circle cx="786" cy="362" r="4.5" fill={ink} />
          </g>
          {/* Small Green-Yellow Autorickshaw returning along Maidan */}
          <g className="k1-traffic-left" style={{ animationDuration: '30s', animationDelay: '-14s' }}>
            <rect x="920" y="342" width="44" height="17" rx="4" fill={emeraldAuto} stroke={ink} strokeWidth="1.3" />
            <rect x="926" y="336" width="32" height="8" rx="3" fill={marigold} stroke={ink} strokeWidth="1" />
            <circle cx="929" cy="360" r="4" fill={ink} />
            <circle cx="956" cy="360" r="4" fill={ink} />
          </g>
        </g>

        {/* Wide Elevated Cobblestone Kerbside & Embedded Tramway Boulevard */}
        <g>
          <polygon points="0,530 1440,530 1440,602 0,602" fill={pavementWash} opacity={isMidnight ? 0.78 : 0.92} />
          <line x1="0" y1="602" x2="1440" y2="602" stroke={ink} strokeWidth="2.4" opacity="0.55" />
          <polygon points="0,602 1440,602 1440,900 0,900" fill="url(#k1RoadGradient)" />

          {/* Road Zebra Crossing & Centre Dashed Guide Markings */}
          <g fill={isMidnight ? '#94A3B8' : '#FFFDF8'} opacity={isMidnight ? 0.28 : 0.72}>
            <polygon points="270,664 325,664 345,686 290,686" />
            <polygon points="360,664 415,664 435,686 380,686" />
            <polygon points="450,664 505,664 525,686 470,686" />
          </g>
          <line
            x1="40"
            y1="646"
            x2="1400"
            y2="646"
            stroke={isMidnight ? '#64748B' : '#FFFDF8'}
            strokeWidth="2.4"
            strokeDasharray="24 18"
            opacity="0.62"
          />

          {/* Twin Embedded Steel Tram Tracks across Boulevard */}
          <line x1="0" y1="712" x2="1440" y2="712" stroke={railInk} strokeWidth="2.8" />
          <line x1="0" y1="728" x2="1440" y2="728" stroke={railInk} strokeWidth="2.8" />
        </g>

        {/* Left Edge: Ornate Colonial House + Semicircular Arches + Louvered Shutters + Chai Canopy */}
        <g opacity={isMidnight ? 0.94 : 0.98}>
          <rect x="-10" y="348" width="188" height="254" fill={sandstoneLight} stroke={ink} strokeWidth="2.2" />
          <rect x="178" y="396" width="122" height="206" fill={sandstoneMid} stroke={ink} strokeWidth="2" />
          <rect x="-14" y="340" width="196" height="14" fill={terracotta} stroke={ink} strokeWidth="1.8" />
          <rect x="174" y="388" width="130" height="12" fill={colonnadeShade} stroke={ink} strokeWidth="1.6" />
          {/* Iron balcony railing */}
          <line x1="12" y1="500" x2="164" y2="500" stroke={ink} strokeWidth="2" />
          {[24, 44, 64, 84, 104, 124, 144].map((rx) => (
            <line key={rx} x1={rx} y1="500" x2={rx} y2="518" stroke={ink} strokeWidth="1.4" />
          ))}
          {/* Green Venetian Windows with Semicircular Fanlight */}
          {[374, 448].map((wy) => (
            <g key={wy}>
              <path
                d={`M26 ${wy + 16} Q47 ${wy - 4} 68 ${wy + 16} L68 ${wy + 60} L26 ${wy + 60} Z`}
                fill={shutterAccent}
                stroke={ink}
                strokeWidth="1.8"
              />
              <rect x="33" y={wy + 16} width="28" height="38" fill={windowGlow} fillOpacity={isMidnight ? 0.9 : 0.35} />
              <path
                d={`M96 ${wy + 16} Q117 ${wy - 4} 138 ${wy + 16} L138 ${wy + 60} L96 ${wy + 60} Z`}
                fill={shutterAccent}
                stroke={ink}
                strokeWidth="1.8"
              />
              <rect x="103" y={wy + 16} width="28" height="38" fill={windowGlow} fillOpacity={isMidnight ? 0.86 : 0.35} />
            </g>
          ))}
          {/* Ground Colonnade Arches */}
          <path d="M18 602 L18 540 Q48 514 78 540 L78 602 Z" fill={colonnadeShade} stroke={ink} strokeWidth="1.8" />
          <path d="M98 602 L98 540 Q128 514 158 540 L158 602 Z" fill={colonnadeShade} stroke={ink} strokeWidth="1.8" />
          {/* Street Tea Vendor Canopy */}
          <path d="M210 562 Q256 534 302 562 Z" fill={vermilion} stroke={ink} strokeWidth="1.8" />
          <line x1="256" y1="562" x2="256" y2="602" stroke={ink} strokeWidth="2.2" />
        </g>

        {/* Right Edge Colonial Pilasters + Colonnade */}
        <g opacity={isMidnight ? 0.92 : 0.96}>
          <rect x="1280" y="382" width="170" height="220" fill={sandstoneLight} stroke={ink} strokeWidth="2.2" />
          <rect x="1276" y="374" width="176" height="14" fill={terracotta} stroke={ink} strokeWidth="1.8" />
          <path d="M1318 432 Q1340 408 1362 432 L1362 490 L1318 490 Z" fill={shutterAccent} stroke={ink} strokeWidth="1.8" />
          <rect x="1325" y="434" width="30" height="50" fill={windowGlow} fillOpacity={isMidnight ? 0.88 : 0.4} />
          <path d="M1310 602 L1310 534 Q1344 506 1378 534 L1378 602 Z" fill={colonnadeShade} stroke={ink} strokeWidth="1.8" />
        </g>

        {/* Swaying Gulmohar Trees Framing Both Avenue Sides */}
        <g className="k1-tree-sway" opacity={isMidnight ? 0.88 : 0.94}>
          <path
            d="M126 502 Q188 424 264 450 Q326 420 364 484 Q342 534 246 538 Q160 540 126 502 Z"
            fill={treeFoliage}
            stroke={ink}
            strokeWidth="1.8"
          />
          <path d="M168 482 Q218 442 278 464 Q298 496 238 514 Z" fill={treeHighlight} opacity="0.6" />
          <circle cx="212" cy="460" r="10" fill={vermilion} opacity="0.76" />
          <circle cx="294" cy="470" r="12" fill={vermilion} opacity="0.72" />
          <path d="M236 536 L244 602" stroke={ink} strokeWidth="7" strokeLinecap="round" />
        </g>

        <g className="k1-tree-sway" style={{ animationDelay: '-4.2s' }} opacity={isMidnight ? 0.88 : 0.94}>
          <path
            d="M1136 504 Q1192 430 1262 454 Q1318 428 1350 490 Q1306 534 1218 534 Z"
            fill={treeFoliage}
            stroke={ink}
            strokeWidth="1.8"
          />
          <circle cx="1216" cy="466" r="11" fill={vermilion} opacity="0.74" />
          <circle cx="1278" cy="480" r="9" fill={vermilion} opacity="0.7" />
          <path d="M1244 532 L1250 602" stroke={ink} strokeWidth="6.5" strokeLinecap="round" />
        </g>

        {/* Heritage Cast-Iron Street Lamps */}
        {[385, 835].map((lx) => (
          <g key={lx}>
            <circle cx={lx} cy="484" r="56" fill="url(#k1StreetLampPool)" className="k1-lantern-pulse" />
            <line x1={lx} y1="602" x2={lx} y2="476" stroke={ink} strokeWidth="3.4" strokeLinecap="round" />
            <path
              d={`M${lx - 14} 482 L${lx + 14} 482 L${lx + 10} 504 L${lx - 10} 504 Z`}
              fill={isMidnight ? '#FDE047' : '#FFFDF8'}
              stroke={ink}
              strokeWidth="1.8"
            />
            <path d={`M${lx - 16} 482 L${lx} 470 L${lx + 16} 482 Z`} fill={ink} />
          </g>
        ))}

        {/* Strolling Pedestrians Along Footpath */}
        <g className="k1-pedestrian-walk" opacity="0.9">
          <circle cx="290" cy="552" r="7" fill={ink} />
          <path d="M282 562 L298 562 L302 600 L278 600 Z" fill={vermilion} stroke={ink} strokeWidth="1.4" />
          <circle cx="322" cy="554" r="6.5" fill={ink} />
          <path d="M315 563 L329 563 L332 600 L312 600 Z" fill={cobalt} stroke={ink} strokeWidth="1.4" />
        </g>
        <g className="k1-pedestrian-walk" style={{ animationDelay: '-18s', animationDuration: '46s' }} opacity="0.88">
          <circle cx="640" cy="554" r="6.8" fill={ink} />
          <path d="M633 563 L647 563 L650 600 L630 600 Z" fill={marigold} stroke={ink} strokeWidth="1.4" />
        </g>

        {/* Secondary Distant Yellow Taxi Driving along Avenue */}
        <g className="k1-traffic-right" opacity="0.86">
          <ellipse cx="44" cy="620" rx="46" ry="5" fill={ink} opacity="0.22" />
          <path d="M6 616 L10 600 Q24 588 52 588 L68 600 L82 606 L82 616 Z" fill={marigold} stroke={ink} strokeWidth="1.6" />
          <circle cx="22" cy="617" r="7" fill={ink} />
          <circle cx="66" cy="617" r="7" fill={ink} />
        </g>

        {/* Overhead Tramway Catenary Wires */}
        <g stroke={railInk} opacity="0.54">
          <path d="M-20 374 Q420 360 860 374 Q1180 384 1460 370" strokeWidth="1.4" />
          <path d="M-20 384 Q430 372 865 384 Q1185 394 1460 380" strokeWidth="1.1" strokeDasharray="8 6" />
        </g>

        {/* Featured Large Editorial Travel-Poster Transport Vehicle (Tram -> Taxi -> Bus -> Auto) */}
        <g>
          {renderTransportVehicle('tram', activeMode === 'tram')}
          {renderTransportVehicle('taxi', activeMode === 'taxi')}
          {renderTransportVehicle('bus', activeMode === 'bus')}
          {renderTransportVehicle('auto', activeMode === 'auto')}
        </g>
      </svg>

      {/* Dedicated Responsive Mobile Boulevard Illustration (keeps top hero & landmarks unobstructed) */}
      <svg
        viewBox="0 0 430 820"
        preserveAspectRatio="xMidYMax slice"
        className="block md:hidden w-full h-full"
        fill="none"
      >
        <defs>
          <linearGradient id="k1MobRoad" x1="0" y1="0" x2="1" y2="0.2">
            <stop offset="0%" stopColor={asphaltWash} stopOpacity="0.92" />
            <stop offset="50%" stopColor={sandstoneMid} stopOpacity="0.72" />
            <stop offset="100%" stopColor={asphaltWash} stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {/* Lower Street Footpath & Tram Avenue (safely anchored in lower third on mobile) */}
        <polygon points="0,585 430,585 430,636 0,636" fill={pavementWash} opacity={isMidnight ? 0.8 : 0.92} />
        <line x1="0" y1="636" x2="430" y2="636" stroke={ink} strokeWidth="2" opacity="0.55" />
        <polygon points="0,636 430,636 430,820 0,820" fill="url(#k1MobRoad)" />
        <line x1="16" y1="672" x2="414" y2="672" stroke={isMidnight ? '#64748B' : '#FFFDF8'} strokeWidth="2" strokeDasharray="18 14" opacity="0.6" />
        <line x1="0" y1="716" x2="430" y2="716" stroke={railInk} strokeWidth="2.4" />
        <line x1="0" y1="728" x2="430" y2="728" stroke={railInk} strokeWidth="2.4" />

        {/* Left Colonial Archway Wing + Gulmohar Tree */}
        <g opacity={isMidnight ? 0.9 : 0.94}>
          <rect x="-6" y="486" width="84" height="150" fill={sandstoneLight} stroke={ink} strokeWidth="1.8" />
          <rect x="-8" y="480" width="88" height="10" fill={terracotta} stroke={ink} strokeWidth="1.6" />
          <path d="M12 518 Q26 502 40 518 L40 554 L12 554 Z" fill={shutterAccent} stroke={ink} strokeWidth="1.6" />
          <path d="M8 636 L8 584 Q28 564 48 584 L48 636 Z" fill={colonnadeShade} stroke={ink} strokeWidth="1.6" />
          <g className="k1-tree-sway">
            <path d="M312 560 Q356 504 416 522 Q442 548 418 592 Q358 602 312 560 Z" fill={treeFoliage} stroke={ink} strokeWidth="1.8" />
            <circle cx="366" cy="534" r="8" fill={vermilion} opacity="0.76" />
            <circle cx="394" cy="548" r="7" fill={vermilion} opacity="0.72" />
            <path d="M388 592 L392 636" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          </g>
        </g>

        {/* Centered Full Cycling Hero Transport Vehicle on Mobile Boulevard */}
        <g transform="translate(-598, 224) scale(0.74)">
          {renderTransportVehicle('tram', activeMode === 'tram', true)}
          {renderTransportVehicle('taxi', activeMode === 'taxi', true)}
          {renderTransportVehicle('bus', activeMode === 'bus', true)}
          {renderTransportVehicle('auto', activeMode === 'auto', true)}
        </g>
      </svg>

      {/* Surgical Readability Halo ONLY behind Top-Left Headline */}
      <div
        className="k1-street-scrim absolute inset-0"
        style={{
          opacity: isMidnight ? 0 : 1,
          background:
            'radial-gradient(ellipse 46% 34% at 22% 18%, rgba(251,247,238,0.88) 0%, rgba(251,247,238,0.42) 56%, transparent 100%)',
        }}
      />
      <div
        className="k1-street-scrim absolute inset-0"
        style={{
          opacity: isMidnight ? 1 : 0,
          background:
            'radial-gradient(ellipse 46% 34% at 22% 18%, rgba(10,19,36,0.86) 0%, rgba(10,19,36,0.42) 56%, transparent 100%)',
        }}
      />
    </div>
  );
};
