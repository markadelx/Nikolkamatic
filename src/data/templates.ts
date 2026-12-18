import { ColoringTemplate } from '../types';

function createLotusMandalaSvg(): string {
  const cx = 600;
  const cy = 600;

  const petals = (
    count: number,
    innerR: number,
    outerR: number,
    spreadDeg: number,
    offsetDeg = 0
  ) => {
    let out = '';
    for (let i = 0; i < count; i++) {
      const a = ((i * 360) / count + offsetDeg) * (Math.PI / 180);
      const half = (spreadDeg * Math.PI) / 180;
      const x0 = cx + Math.cos(a) * innerR;
      const y0 = cy + Math.sin(a) * innerR;
      const tipX = cx + Math.cos(a) * outerR;
      const tipY = cy + Math.sin(a) * outerR;
      const midR = innerR + (outerR - innerR) * 0.56;
      const c1x = cx + Math.cos(a - half) * midR;
      const c1y = cy + Math.sin(a - half) * midR;
      const c2x = cx + Math.cos(a + half) * midR;
      const c2y = cy + Math.sin(a + half) * midR;
      out += `<path d="M ${x0.toFixed(1)} ${y0.toFixed(1)} Q ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${tipX.toFixed(1)} ${tipY.toFixed(1)} Q ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x0.toFixed(1)} ${y0.toFixed(1)} Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5" stroke-linejoin="round"/>`;
    }
    return out;
  };

  const dotsRing = (count: number, radius: number, dotR: number, offsetDeg = 0) => {
    let out = '';
    for (let i = 0; i < count; i++) {
      const a = ((i * 360) / count + offsetDeg) * (Math.PI / 180);
      const x = cx + Math.cos(a) * radius;
      const y = cy + Math.sin(a) * radius;
      out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${dotR}" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>`;
    }
    return out;
  };

  const rays = (count: number, innerR: number, outerR: number, spreadDeg: number) => {
    let out = '';
    for (let i = 0; i < count; i++) {
      const a = ((i * 360) / count) * (Math.PI / 180);
      const half = (spreadDeg * Math.PI) / 180;
      const x1 = cx + Math.cos(a - half) * innerR;
      const y1 = cy + Math.sin(a - half) * innerR;
      const x2 = cx + Math.cos(a + half) * innerR;
      const y2 = cy + Math.sin(a + half) * innerR;
      const tx = cx + Math.cos(a) * outerR;
      const ty = cy + Math.sin(a) * outerR;
      out += `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5" stroke-linejoin="round"/>`;
    }
    return out;
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200" width="1200" height="1200">
    <rect width="1200" height="1200" fill="#ffffff"/>
    <rect x="44" y="44" width="1112" height="1112" rx="36" fill="none" stroke="#1c1a17" stroke-width="6"/>
    <rect x="74" y="74" width="1052" height="1052" rx="22" fill="none" stroke="#1c1a17" stroke-width="4"/>

    <!-- Corner Botanical Accents -->
    <path d="M 74 220 Q 170 215 220 74 L 74 74 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    <path d="M 1126 220 Q 1030 215 980 74 L 1126 74 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    <path d="M 74 980 Q 170 985 220 1126 L 74 1126 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    <path d="M 1126 980 Q 1030 985 980 1126 L 1126 1126 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>

    <circle cx="132" cy="132" r="24" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    <circle cx="1068" cy="132" r="24" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    <circle cx="132" cy="1068" r="24" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    <circle cx="1068" cy="1068" r="24" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>

    <!-- Outer Rays & Ring -->
    ${rays(24, 412, 496, 6.5)}
    <circle cx="600" cy="600" r="422" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <circle cx="600" cy="600" r="392" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    ${dotsRing(24, 407, 10, 7.5)}

    <!-- Wide Outer Lotus Layer -->
    ${petals(16, 265, 388, 17, 0)}
    ${petals(16, 265, 355, 13, 11.25)}
    <circle cx="600" cy="600" r="278" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <circle cx="600" cy="600" r="252" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    ${dotsRing(16, 265, 9, 0)}

    <!-- Middle Layered Bloom -->
    ${petals(12, 132, 248, 22, 0)}
    ${petals(12, 148, 212, 14, 15)}
    <circle cx="600" cy="600" r="142" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>

    <!-- Inner Crown -->
    ${petals(8, 56, 134, 30, 22.5)}
    <circle cx="600" cy="600" r="72" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    ${petals(8, 24, 62, 26, 0)}
    <circle cx="600" cy="600" r="26" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
  </svg>`;
}

function createConservatorySvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1440" width="1200" height="1440">
    <rect width="1200" height="1440" fill="#ffffff"/>
    <!-- Frame -->
    <rect x="48" y="48" width="1104" height="1344" rx="28" fill="#ffffff" stroke="#1c1a17" stroke-width="6"/>

    <!-- Arched Greenhouse Window -->
    <path d="M 140 990 L 140 460 A 460 390 0 0 1 1060 460 L 1060 990 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="6"/>
    <!-- Inner Arch Trim -->
    <path d="M 176 990 L 176 465 A 424 358 0 0 1 1024 465 L 1024 990 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>

    <!-- Window Mullions -->
    <line x1="600" y1="108" x2="600" y2="990" stroke="#1c1a17" stroke-width="5"/>
    <line x1="388" y1="168" x2="388" y2="990" stroke="#1c1a17" stroke-width="5"/>
    <line x1="812" y1="168" x2="812" y2="990" stroke="#1c1a17" stroke-width="5"/>
    <line x1="176" y1="470" x2="1024" y2="470" stroke="#1c1a17" stroke-width="5"/>
    <line x1="176" y1="730" x2="1024" y2="730" stroke="#1c1a17" stroke-width="5"/>

    <!-- Sun & Gentle Clouds Inside Arch -->
    <circle cx="885" cy="300" r="66" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <circle cx="885" cy="300" r="44" fill="#ffffff" stroke="#1c1a17" stroke-width="3.5"/>
    <path d="M 240 340 Q 250 285 310 292 Q 350 245 415 278 Q 465 272 475 335 Q 492 340 486 368 L 245 368 Q 218 360 240 340 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5" stroke-linejoin="round"/>

    <!-- Wooden Console Table -->
    <rect x="86" y="990" width="1028" height="44" rx="10" fill="#ffffff" stroke="#1c1a17" stroke-width="6"/>
    <rect x="130" y="1034" width="940" height="310" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <rect x="166" y="1068" width="414" height="236" rx="10" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    <rect x="620" y="1068" width="414" height="236" rx="10" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    <circle cx="536" cy="1186" r="16" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    <circle cx="664" cy="1186" r="16" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>

    <!-- Tall Center Ceramic Vase & Stems -->
    <path d="M 556 760 L 556 610" stroke="#1c1a17" stroke-width="6" stroke-linecap="round"/>
    <path d="M 600 760 L 600 455" stroke="#1c1a17" stroke-width="6" stroke-linecap="round"/>
    <path d="M 646 760 L 646 585" stroke="#1c1a17" stroke-width="6" stroke-linecap="round"/>

    <!-- Big Botanical Leaves behind centerpiece -->
    <path d="M 598 730 C 445 695 360 560 398 440 C 510 470 595 570 598 730 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M 598 730 C 520 620 462 532 398 440" fill="none" stroke="#1c1a17" stroke-width="4"/>

    <path d="M 604 715 C 760 680 865 555 832 420 C 710 455 620 555 604 715 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M 604 715 C 695 612 768 518 832 420" fill="none" stroke="#1c1a17" stroke-width="4"/>

    <!-- Center Hero Bloom -->
    <path d="M 600 450 C 540 420 520 350 568 310 C 588 338 594 375 600 450 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <path d="M 600 450 C 660 420 680 350 632 310 C 612 338 606 375 600 450 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <path d="M 600 450 C 518 465 480 412 505 362 C 542 380 572 410 600 450 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <path d="M 600 450 C 682 465 720 412 695 362 C 658 380 628 410 600 450 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <circle cx="600" cy="402" r="34" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>

    <!-- Left Tulip -->
    <path d="M 556 618 C 510 595 492 528 532 490 C 546 516 556 540 556 618 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <path d="M 556 618 C 602 595 612 532 578 492 C 562 518 556 540 556 618 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <path d="M 556 618 C 530 570 532 515 556 476 C 580 515 582 570 556 618 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>

    <!-- Right Tulip -->
    <path d="M 646 592 C 602 572 592 514 624 480 C 638 504 646 530 646 592 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <path d="M 646 592 C 690 572 700 514 668 480 C 654 504 646 530 646 592 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <path d="M 646 592 C 622 548 624 498 646 462 C 668 498 670 548 646 592 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>

    <!-- Tall Center Amphora Vase -->
    <path d="M 520 755 L 680 755 L 672 790 C 756 820 778 925 712 990 L 488 990 C 422 925 444 820 528 790 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="6" stroke-linejoin="round"/>
    <path d="M 480 865 L 720 865 L 714 912 L 486 912 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    <circle cx="540" cy="888" r="14" fill="#ffffff" stroke="#1c1a17" stroke-width="4"/>
    <circle cx="600" cy="888" r="14" fill="#ffffff" stroke="#1c1a17" stroke-width="4"/>
    <circle cx="660" cy="888" r="14" fill="#ffffff" stroke="#1c1a17" stroke-width="4"/>

    <!-- Left Terracotta Pot & Cactus -->
    <path d="M 255 838 L 415 838 L 392 990 L 278 990 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="6" stroke-linejoin="round"/>
    <rect x="240" y="810" width="190" height="32" rx="8" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <path d="M 270 810 C 260 725 270 620 335 612 C 400 620 410 725 400 810 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <path d="M 304 810 C 298 730 308 650 335 615" fill="none" stroke="#1c1a17" stroke-width="4"/>
    <path d="M 366 810 C 372 730 362 650 335 615" fill="none" stroke="#1c1a17" stroke-width="4"/>
    <path d="M 335 810 L 335 615" fill="none" stroke="#1c1a17" stroke-width="4"/>
    <circle cx="335" cy="592" r="24" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>

    <!-- Right Ceramic Pitcher & Songbird -->
    <path d="M 804 824 L 932 824 L 950 990 L 786 990 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="6" stroke-linejoin="round"/>
    <rect x="794" y="796" width="148" height="30" rx="8" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <path d="M 792 910 L 944 910" stroke="#1c1a17" stroke-width="4.5"/>
    <!-- Rounded Leaves in Pitcher -->
    <ellipse cx="830" cy="730" rx="34" ry="58" transform="rotate(-24 830 730)" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <ellipse cx="904" cy="726" rx="32" ry="56" transform="rotate(24 904 726)" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <ellipse cx="868" cy="696" rx="28" ry="62" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>

    <!-- Cozy Songbird on Left Console Edge -->
    <path d="M 164 958 C 164 916 202 894 238 908 L 266 892 L 254 926 C 266 958 238 990 198 990 L 146 990 L 164 958 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5" stroke-linejoin="round"/>
    <path d="M 188 948 C 202 930 226 930 232 952 C 216 966 196 966 188 948 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="4"/>
    <circle cx="222" cy="918" r="6" fill="#1c1a17"/>
    <path d="M 264 902 L 284 910 L 262 918 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="4" stroke-linejoin="round"/>

    <!-- Decorative Books on Console -->
    <rect x="970" y="948" width="110" height="42" rx="6" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <rect x="980" y="910" width="90" height="38" rx="6" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <circle cx="1025" cy="884" r="26" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
  </svg>`;
}

function createVillageHouseSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 1120" width="1400" height="1120">
    <rect width="1400" height="1120" fill="#ffffff"/>
    <rect x="40" y="40" width="1320" height="1040" rx="28" fill="#ffffff" stroke="#1c1a17" stroke-width="6"/>

    <!-- Sky Sun & Rays -->
    <circle cx="220" cy="215" r="78" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <circle cx="220" cy="215" r="52" fill="#ffffff" stroke="#1c1a17" stroke-width="4"/>
    <!-- Clouds -->
    <path d="M 410 218 Q 422 152 492 160 Q 535 104 612 146 Q 668 140 680 202 Q 702 212 694 242 L 418 242 Q 392 238 410 218 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5" stroke-linejoin="round"/>
    <path d="M 960 225 Q 974 166 1038 176 Q 1084 126 1152 168 Q 1200 162 1212 220 Q 1228 228 1220 256 L 966 256 Q 942 250 960 225 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5" stroke-linejoin="round"/>

    <!-- Rolling Hills -->
    <path d="M 40 760 Q 320 590 660 720 Q 1010 560 1360 720 L 1360 1080 L 40 1080 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <path d="M 40 845 Q 360 730 740 845 Q 1080 740 1360 850 L 1360 1080 L 40 1080 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>

    <!-- Left Cypress & Round Tree -->
    <path d="M 218 820 L 218 740" stroke="#1c1a17" stroke-width="10" stroke-linecap="round"/>
    <ellipse cx="218" cy="605" rx="68" ry="155" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <path d="M 218 470 L 218 740" stroke="#1c1a17" stroke-width="3.5"/>

    <rect x="330" y="720" width="28" height="122" rx="6" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <circle cx="344" cy="660" r="82" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <circle cx="310" cy="692" r="52" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <circle cx="384" cy="692" r="48" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>

    <!-- Right Trees -->
    <rect x="1048" y="708" width="32" height="134" rx="6" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <circle cx="1064" cy="638" r="96" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <circle cx="1014" cy="686" r="54" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <circle cx="1114" cy="682" r="56" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>

    <ellipse cx="1218" cy="662" rx="56" ry="132" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <rect x="1208" y="786" width="20" height="62" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>

    <!-- Storybook Cottage Main Body -->
    <rect x="462" y="555" width="476" height="310" fill="#ffffff" stroke="#1c1a17" stroke-width="6"/>

    <!-- Chimney -->
    <rect x="816" y="346" width="66" height="156" fill="#ffffff" stroke="#1c1a17" stroke-width="6"/>
    <rect x="802" y="328" width="94" height="24" rx="6" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>

    <!-- Pitched Roof -->
    <path d="M 404 576 L 700 326 L 996 576 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="6.5" stroke-linejoin="round"/>
    <!-- Decorative Roof Horizontal Bands -->
    <line x1="478" y1="514" x2="922" y2="514" stroke="#1c1a17" stroke-width="4.5"/>
    <line x1="550" y1="452" x2="850" y2="452" stroke="#1c1a17" stroke-width="4.5"/>
    <line x1="622" y1="392" x2="778" y2="392" stroke="#1c1a17" stroke-width="4.5"/>

    <!-- Round Attic Window -->
    <circle cx="700" cy="482" r="46" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <line x1="700" y1="436" x2="700" y2="528" stroke="#1c1a17" stroke-width="4.5"/>
    <line x1="654" y1="482" x2="746" y2="482" stroke="#1c1a17" stroke-width="4.5"/>

    <!-- Arched Wooden Door -->
    <path d="M 638 865 L 638 712 A 62 62 0 0 1 762 712 L 762 865 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="6"/>
    <line x1="679" y1="660" x2="679" y2="865" stroke="#1c1a17" stroke-width="4"/>
    <line x1="721" y1="660" x2="721" y2="865" stroke="#1c1a17" stroke-width="4"/>
    <circle cx="736" cy="774" r="10" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>

    <!-- Left Window & Flower Box -->
    <rect x="498" y="646" width="98" height="106" rx="8" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <line x1="547" y1="646" x2="547" y2="752" stroke="#1c1a17" stroke-width="4.5"/>
    <line x1="498" y1="699" x2="596" y2="699" stroke="#1c1a17" stroke-width="4.5"/>
    <rect x="488" y="752" width="118" height="28" rx="6" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <circle cx="516" cy="742" r="14" fill="#ffffff" stroke="#1c1a17" stroke-width="4"/>
    <circle cx="547" cy="738" r="15" fill="#ffffff" stroke="#1c1a17" stroke-width="4"/>
    <circle cx="578" cy="742" r="14" fill="#ffffff" stroke="#1c1a17" stroke-width="4"/>

    <!-- Right Window & Flower Box -->
    <rect x="804" y="646" width="98" height="106" rx="8" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <line x1="853" y1="646" x2="853" y2="752" stroke="#1c1a17" stroke-width="4.5"/>
    <line x1="804" y1="699" x2="902" y2="699" stroke="#1c1a17" stroke-width="4.5"/>
    <rect x="794" y="752" width="118" height="28" rx="6" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <circle cx="822" cy="742" r="14" fill="#ffffff" stroke="#1c1a17" stroke-width="4"/>
    <circle cx="853" cy="738" r="15" fill="#ffffff" stroke="#1c1a17" stroke-width="4"/>
    <circle cx="884" cy="742" r="14" fill="#ffffff" stroke="#1c1a17" stroke-width="4"/>

    <!-- Winding Garden Path & Stepping Stones -->
    <path d="M 632 865 C 580 935 460 985 456 1080 L 948 1080 C 895 975 790 935 768 865 Z" fill="#ffffff" stroke="#1c1a17" stroke-width="5.5"/>
    <ellipse cx="700" cy="918" rx="52" ry="18" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    <ellipse cx="688" cy="972" rx="68" ry="22" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>
    <ellipse cx="710" cy="1032" rx="86" ry="26" fill="#ffffff" stroke="#1c1a17" stroke-width="4.5"/>

    <!-- Foreground Shrubs & Flowers -->
    <circle cx="480" cy="868" r="38" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <circle cx="534" cy="874" r="32" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <circle cx="868" cy="874" r="34" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
    <circle cx="924" cy="868" r="40" fill="#ffffff" stroke="#1c1a17" stroke-width="5"/>
  </svg>`;
}

export const COLORING_TEMPLATES: ColoringTemplate[] = [
  {
    id: 'botanical-conservatory',
    name: 'Botanical Conservatory',
    subtitle: 'Arched greenhouse, vases & songbird',
    width: 1200,
    height: 1440,
    svg: createConservatorySvg(),
  },
  {
    id: 'lotus-mandala',
    name: 'Lotus Mandala',
    subtitle: 'Layered symmetry & sacred petals',
    width: 1200,
    height: 1200,
    svg: createLotusMandalaSvg(),
  },
  {
    id: 'cozy-cottage',
    name: 'Storybook Cottage',
    subtitle: 'Garden path, flower boxes & hills',
    width: 1400,
    height: 1120,
    svg: createVillageHouseSvg(),
  },
];

export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
