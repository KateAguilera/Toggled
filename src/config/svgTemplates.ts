/**
 * SVG Template Definitions
 * 
 * These templates use the exact Figma designs with CSS variables for color customization
 * and <text> elements with IDs for editable content.
 */

export interface SVGTemplate {
  id: string;
  name: string;
  description: string;
  occasion?: string;
  svg: string;
  editableText: {
    id: string;
    label: string;
    defaultValue: string;
    bind: string;
  }[];
  editableImages: {
    id: string;
    label: string;
    bind: string;
  }[];
  colorVariables: {
    variable: string;
    bind: string;
    fallback: string;
  }[];
  defaultImageUrl?: string; // Template-specific default image when background_image_url is empty
  copyRules?: {
    header_text?: { exactWords?: number; maxWords?: number; maxChars?: number; maxLines?: number };
    description_text?: { exactWords?: number; maxWords?: number; maxChars?: number; maxLines?: number };
    content_text?: { exactWords?: number; maxWords?: number; maxChars?: number; maxLines?: number };
    cta_text?: { exactWords?: number; maxWords?: number; maxChars?: number; maxLines?: number };
  };
  imageRules?: {
    style: string;
    subject: string;
    avoid: string[];
  };
}

/**
 * Template 1: Take What You Need
 * Direct from Figma with editable text elements
 */
const TAKE_WHAT_YOU_NEED_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
<defs>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&amp;family=Inter:wght@400;700;800&amp;display=swap');
    
    :root {
      --primary: #EA2B45;
      --secondary: #FFEEF2;
      --text-color: #D9384E;
    }
  </style>
  
  <filter id="filter0_d_36_516" x="108.554" y="255.924" width="836.329" height="144.04" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
    <feFlood flood-opacity="0" result="BackgroundImageFix"/>
    <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/>
    <feOffset dy="4"/>
    <feGaussianBlur stdDeviation="2"/>
    <feComposite in2="hardAlpha" operator="out"/>
    <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.25 0"/>
    <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_36_516"/>
    <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_36_516" result="shape"/>
  </filter>

  <filter id="filter1_d_36_516" x="144.369" y="405.461" width="762.439" height="186.79" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
    <feFlood flood-opacity="0" result="BackgroundImageFix"/>
    <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/>
    <feOffset dy="4"/>
    <feGaussianBlur stdDeviation="2"/>
    <feComposite in2="hardAlpha" operator="out"/>
    <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.25 0"/>
    <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_36_516"/>
    <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_36_516" result="shape"/>
  </filter>

  <clipPath id="clip0_36_516">
    <rect width="1080" height="1350" fill="white"/>
  </clipPath>
</defs>

<g clip-path="url(#clip0_36_516)">
  <path d="M1080 0H0V1350H1080V0Z" fill="var(--primary)"/>
  <path d="M77 145.384C77 120.461 90.34 108 117.02 108H937.429C964.109 108 977.449 120.461 977.449 145.384V715.493H77V145.384Z" fill="var(--secondary)"/>
  <path d="M117.02 164.076C167.045 201.461 217.07 136.038 317.12 164.076" stroke="var(--primary)" stroke-width="12" stroke-linecap="round"/>
  <path d="M1027.47 294.921C1097.51 341.651 1097.51 435.112 1027.47 481.842" stroke="var(--primary)" stroke-width="12" stroke-linecap="round"/>
  
  <g filter="url(#filter0_d_36_516)">
    <text id="t1-headline-1" fill="var(--text-color)" xml:space="preserve" style="white-space: pre" font-family="DM Serif Display" font-size="190" letter-spacing="0em"><tspan x="111.414" y="388.71">take what</tspan></text>
  </g>
  
  <g filter="url(#filter1_d_36_516)">
    <text id="t1-headline-2" fill="var(--text-color)" xml:space="preserve" style="white-space: pre" font-family="DM Serif Display" font-size="190" letter-spacing="0em"><tspan x="147.039" y="538.246">you need</tspan></text>
  </g>
  
  <path d="M77 715.493H977.449" stroke="var(--text-color)" stroke-opacity="0.5" stroke-width="4" stroke-dasharray="10 10"/>
  <path d="M77 715.493H189.056V1182.8H97.01C83.67 1182.8 77 1176.56 77 1164.1V715.493Z" fill="var(--secondary)"/>
  <path d="M189.056 715.493V1182.8" stroke="var(--text-color)" stroke-width="2" stroke-dasharray="8 8"/>
  <text id="t1-strip-1" transform="matrix(0 -1 1 0 118 1146)" fill="var(--text-color)" xml:space="preserve" style="white-space: pre" font-family="Inter" font-size="24" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="87.8047" y="23.2273">GRAPHIC DESIGN</tspan></text>
  
  <path d="M301.112 715.493H189.056V1182.8H301.112V715.493Z" fill="var(--secondary)"/>
  <path d="M301.112 715.493V1182.8" stroke="var(--text-color)" stroke-width="2" stroke-dasharray="8 8"/>
  <text id="t1-strip-2" transform="matrix(0 -1 1 0 230 1146)" fill="var(--text-color)" xml:space="preserve" style="white-space: pre" font-family="Inter" font-size="24" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="103.051" y="23.2273">COPYWRITING</tspan></text>
  
  <path d="M413.168 715.493H301.112V1182.8H413.168V715.493Z" fill="var(--secondary)"/>
  <path d="M413.167 715.493V1182.8" stroke="var(--text-color)" stroke-width="2" stroke-dasharray="8 8"/>
  <text id="t1-strip-3" transform="matrix(0 -1 1 0 342 1146)" fill="var(--text-color)" xml:space="preserve" style="white-space: pre" font-family="Inter" font-size="24" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="115.25" y="23.2273">WEB DESIGN</tspan></text>
  
  <path d="M525.223 715.493H413.167V1182.8H525.223V715.493Z" fill="var(--secondary)"/>
  <path d="M525.224 715.493V1182.8" stroke="var(--text-color)" stroke-width="2" stroke-dasharray="8 8"/>
  <text id="t1-strip-4" transform="matrix(0 -1 1 0 454 1146)" fill="var(--text-color)" xml:space="preserve" style="white-space: pre" font-family="Inter" font-size="24" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="77.8906" y="23.2273">EMAIL MARKETING</tspan></text>
  
  <path opacity="0.25" d="M528.553 869.78L539.536 851.245L552.532 868.606L563.515 850.071L576.511 867.432L587.494 848.897L600.491 866.259L611.473 847.723L624.47 865.085L629.457 846.843L665.294 1307.03L553.392 1312.51L528.553 869.78Z" fill="black"/>
  <path d="M518.562 870.269L529.209 845.751L542.541 869.095L553.188 844.577L566.52 867.921L577.167 843.403L590.499 866.748L601.146 842.229L614.478 865.574L625.125 841.055L630.464 864.791L654.631 1295.56L542.729 1301.03L518.562 870.269Z" fill="var(--secondary)"/>
  <text id="t1-strip-5" transform="matrix(-0.0560147 -0.99843 0.998804 -0.0488976 581.573 1261.23)" fill="var(--text-color)" xml:space="preserve" style="white-space: pre" font-family="Inter" font-size="24" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="109.877" y="23.2273">BRANDING</tspan></text>
  
  <path d="M749.335 715.493H637.279V1182.8H749.335V715.493Z" fill="var(--secondary)"/>
  <path d="M749.335 715.493V1182.8" stroke="var(--text-color)" stroke-width="2" stroke-dasharray="8 8"/>
  <text id="t1-strip-6" transform="matrix(0 -1 1 0 678 1146)" fill="var(--text-color)" xml:space="preserve" style="white-space: pre" font-family="Inter" font-size="24" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="66.9688" y="23.2273">CONTENT CREATION</tspan></text>
  
  <path d="M861.391 715.493H749.335V1182.8H861.391V715.493Z" fill="var(--secondary)"/>
  <path d="M861.391 715.493V1182.8" stroke="var(--text-color)" stroke-width="2" stroke-dasharray="8 8"/>
  <text id="t1-strip-7" transform="matrix(0 -1 1 0 790 1146)" fill="var(--text-color)" xml:space="preserve" style="white-space: pre" font-family="Inter" font-size="24" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="118.508" y="23.2273">LOGO SUITE</tspan></text>
  
  <path d="M861.391 715.493H973.447V1164.1C973.447 1176.56 966.777 1182.8 953.437 1182.8H861.391V715.493Z" fill="var(--secondary)"/>
  <text id="t1-strip-8" transform="matrix(0 -1 1 0 902 1146)" fill="var(--text-color)" xml:space="preserve" style="white-space: pre" font-family="Inter" font-size="24" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="118.145" y="23.2273">MARKETING</tspan></text>
</g>
</svg>
`.trim();

/**
 * Placeholder templates (to be replaced with remaining 4 designs)
 */
/**
 * Template 2: Running on Fumes
 * Coffee cup with burnout messaging
 */
const RUNNING_ON_FUMES_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
<defs>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&amp;family=Inter:wght@400;700;800&amp;display=swap');
    :root {
      --primary: #EA2B45;
      --secondary: #FFEEF2;
    }
    .bg-primary { fill: var(--primary); }
    .bg-secondary { fill: var(--secondary); }
    .text-light { fill: var(--secondary); }
    .text-primary { fill: var(--primary); }
    .font-serif { font-family: 'DM Serif Display', serif; }
    .font-sans { font-family: 'Inter', sans-serif; }
  </style>
</defs>
<g clip-path="url(#clip0_38_558)">
<path d="M1080 0H0V1350H1080V0Z" class="bg-primary"/>
<path d="M277.622 1000.49C188.996 960.244 144.683 879.746 233.309 839.498C277.622 799.249 366.248 823.398 454.874 799.249C543.5 759 720.752 718.751 853.691 839.498C942.317 919.995 898.004 1040.74 809.378 1080.99C720.752 1121.24 632.126 1064.89 543.5 1097.09C454.874 1129.29 321.935 1040.74 277.622 1000.49Z" class="bg-secondary"/>
<path d="M407.847 683.867L559.671 1057.3C570.023 1095.93 859.801 1018.29 849.448 979.651L794.217 580.339" stroke="white" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M388.528 689.043L813.536 575.163L778.688 522.384L392.318 625.911L388.528 689.043Z" class="bg-secondary" stroke="white" stroke-width="12" stroke-linejoin="round"/>
<path d="M607.41 578.63L568.773 588.983C563.438 590.413 560.272 595.896 561.701 601.231C563.131 606.565 568.614 609.731 573.949 608.302L612.586 597.949C617.921 596.519 621.086 591.036 619.657 585.701C618.228 580.367 612.744 577.201 607.41 578.63Z" class="bg-primary"/>
<path d="M448.218 776.577L805.61 680.814L829.944 829.585L501.53 917.584L448.218 776.577Z" class="bg-primary" stroke="white" stroke-width="12" stroke-linejoin="round"/>
<path d="M574.828 804.769C584.257 788.439 597.136 784.988 613.465 794.416" stroke="white" stroke-width="6" stroke-linecap="round"/>
<path d="M671.421 778.887C680.849 762.557 693.728 759.106 710.058 768.534" stroke="white" stroke-width="6" stroke-linecap="round"/>
<path d="M623.819 833.053C631.752 824.025 641.412 821.437 652.796 825.288C664.181 829.14 673.84 826.551 681.774 817.524" stroke="white" stroke-width="6" stroke-linecap="round"/>
<path opacity="0.8" d="M526.854 548.451C505.347 519.705 496.72 487.507 500.972 451.859" stroke="var(--secondary)" stroke-width="8" stroke-linecap="round"/>
<path opacity="0.8" d="M577.738 545.17C552.781 503.544 540.703 458.468 541.503 409.94" stroke="var(--secondary)" stroke-width="8" stroke-linecap="round"/>
<path opacity="0.8" d="M623.446 522.57C601.94 493.823 593.313 461.625 597.565 425.977" stroke="var(--secondary)" stroke-width="8" stroke-linecap="round"/>
<text id="t2-intro" class="text-light font-sans" font-size="32" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="437.469" y="149.136">You've been </tspan></text>
<text id="t2-headline-1" class="text-light font-serif" font-size="140" letter-spacing="0em"><tspan x="252.117" y="283.07">RUNNING </tspan></text>
<text id="t2-headline-2" class="text-light font-serif" font-size="140" letter-spacing="0em"><tspan x="185.057" y="388.07">ON FUMES? </tspan></text>
<path d="M0 1170L20 1150L40 1170L60 1150L80 1170L100 1150L120 1170L140 1150L160 1170L180 1150L200 1170L220 1150L240 1170L260 1150L280 1170L300 1150L320 1170L340 1150L360 1170L380 1150L400 1170L420 1150L440 1170L460 1150L480 1170L500 1150L520 1170L540 1150L560 1170L580 1150L600 1170L620 1150L640 1170L660 1150L680 1170L700 1150L720 1170L740 1150L760 1170L780 1150L800 1170L820 1150L840 1170L860 1150L880 1170L900 1150L920 1170L940 1150L960 1170L980 1150L1000 1170L1020 1150L1040 1170L1060 1150L1080 1170V1350H0V1170Z" class="bg-secondary"/>
<text id="t2-cta" class="text-primary font-sans" font-size="40" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="310.996" y="1268.55">IT'S TIME FOR A RESET. </tspan></text>
</g>
<defs>
<clipPath id="clip0_38_558">
<rect width="1080" height="1350" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();
/**
 * Template 3: Pick Your Vibe
 * A/B choice voting template with image placeholders
 */
const PICK_YOUR_VIBE_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
<defs>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&amp;family=Inter:wght@400;700;800&amp;display=swap');
    :root {
      --primary: #EA2B45;
      --secondary: #FFEEF2;
    }
    .bg-primary { fill: var(--primary); }
    .bg-secondary { fill: var(--secondary); }
    .text-light { fill: white; }
    .text-primary { fill: var(--primary); }
    .text-secondary { fill: var(--secondary); }
    .font-serif { font-family: 'DM Serif Display', serif; }
    .font-sans { font-family: 'Inter', sans-serif; }
  </style>
</defs>
<g clip-path="url(#clip0_38_705)">
<path d="M1080 0H0V1350H1080V0Z" class="bg-secondary"/>
<path d="M0 0H540L560 20L540 40L560 60L540 80L560 100L540 120L560 140L540 160L560 180L540 200L560 220L540 240L560 260L540 280L560 300L540 320L560 340L540 360L560 380L540 400L560 420L540 440L560 460L540 480L560 500L540 520L560 540L540 560L560 580L540 600L560 620L540 640L560 660L540 680L560 700L540 720L560 740L540 760L560 780L540 800L560 820L540 840L560 860L540 880L560 900L540 920L560 940L540 960L560 980L540 1000L560 1020L540 1040L560 1060L540 1080L560 1100L540 1120L560 1140L540 1160L560 1180L540 1200L560 1220L540 1240L560 1260L540 1280L560 1300L540 1320L560 1350H0V0Z" class="bg-primary"/>
<text id="t3-headline-1" class="text-light font-serif" stroke="var(--primary)" stroke-width="12" font-size="100" letter-spacing="0em"><tspan x="332.146" y="153.55">PICK YOUR</tspan></text>
<text class="text-light font-serif" font-size="100" letter-spacing="0em"><tspan x="332.146" y="153.55">PICK YOUR</tspan></text>
<path d="M645.546 172.473L426.082 187.819C398.535 189.746 377.766 213.638 379.692 241.185C381.618 268.732 405.511 289.502 433.058 287.576L652.522 272.229C680.069 270.303 700.839 246.41 698.912 218.863C696.986 191.316 673.093 170.547 645.546 172.473Z" fill="white"/>
<text id="t3-headline-2" transform="translate(452.668 180.948) rotate(-4)" class="text-primary font-serif" font-size="80" letter-spacing="0em"><tspan x="0.265625" y="83.04">VIBE</tspan></text>
<rect id="t3-image-a-placeholder" x="120" y="400" width="340" height="500" fill="#C4C4C4" rx="8"/>
<image id="t3-image-a" x="120" y="400" width="340" height="500" preserveAspectRatio="xMidYMid slice" xlink:href=""/>
<text fill="#666666" class="font-sans" font-size="24" letter-spacing="0em"><tspan x="171.648" y="649.227">DROP IMAGE HERE</tspan></text>
<path d="M280 1000C302.091 1000 320 982.091 320 960C320 937.909 302.091 920 280 920C257.909 920 240 937.909 240 960C240 982.091 257.909 1000 280 1000Z" class="bg-secondary"/>
<text class="text-primary font-serif" font-size="50" letter-spacing="0em"><tspan x="263.74" y="977.025">A</tspan></text>
<text id="t3-label-a" class="text-secondary font-serif" font-size="40" letter-spacing="0em"><tspan x="163.945" y="1041.52">THE CLASSIC</tspan></text>
<rect id="t3-image-b-placeholder" x="640" y="400" width="340" height="500" fill="#C4C4C4" rx="8"/>
<image id="t3-image-b" x="640" y="400" width="340" height="500" preserveAspectRatio="xMidYMid slice" xlink:href=""/>
<text fill="#666666" class="font-sans" font-size="24" letter-spacing="0em"><tspan x="691.648" y="649.227">DROP IMAGE HERE</tspan></text>
<path d="M800 1000C822.091 1000 840 982.091 840 960C840 937.909 822.091 920 800 920C777.909 920 760 937.909 760 960C760 982.091 777.909 1000 800 1000Z" class="bg-primary"/>
<text class="text-secondary font-serif" font-size="50" letter-spacing="0em"><tspan x="785.059" y="977.025">B</tspan></text>
<text id="t3-label-b" class="text-primary font-serif" font-size="40" letter-spacing="0em"><tspan x="709.648" y="1041.52">THE BOLD</tspan></text>
<text id="t3-cta" class="text-primary font-sans" font-size="24" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="595.129" y="1305.23">VOTE IN THE COMMENTS 👇 </tspan></text>
<path d="M520 1210L540 1230L560 1210" stroke="var(--primary)" stroke-width="4" stroke-linecap="round"/>
</g>
<defs>
<clipPath id="clip0_38_705">
<rect width="1080" height="1350" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();
/**
 * Template 4: Polaroid/Client Love
 * Client testimonial with rotated polaroid photo
 */
const POLAROID_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
<defs>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&amp;family=Inter:wght@400;700;800&amp;display=swap');
    :root {
      --primary: #EA2B45;
      --secondary: #FFEEF2;
    }
    .bg-primary { fill: var(--primary); }
    .bg-secondary { fill: var(--secondary); }
    .text-light { fill: #F5F5F5; }
    .text-primary { fill: var(--primary); }
    .font-serif { font-family: 'DM Serif Display', serif; }
    .font-sans { font-family: 'Inter', sans-serif; }
  </style>
</defs>
<g clip-path="url(#clip0_38_729)">
<path d="M1080 0H0V1350H1080V0Z" class="bg-primary"/>
<path d="M-100 100H1200M-100 300H1200M-100 500H1200M-100 700H1200M-100 900H1200M-100 1100H1200M-100 1300H1200" stroke="#D9384E" stroke-width="2"/>
<text id="t4-headline" class="text-light font-serif" font-size="180" letter-spacing="0em"><tspan x="211.357" y="1148.59">FEELING </tspan></text>
<path d="M791.742 200.658L201.929 262.65L278.004 986.459L867.817 924.467L791.742 200.658Z" fill="white"/>
<path d="M754.087 247.663L248.533 300.799L306.708 854.3L812.263 801.164L754.087 247.663Z" fill="#C4C4C4"/>
<rect id="t4-image-placeholder" x="248.533" y="300.799" width="563.73" height="553.501" fill="#C4C4C4" transform="rotate(-6 248.533 300.799)"/>
<image id="t4-result-image" x="248.533" y="300.799" width="563.73" height="553.501" preserveAspectRatio="xMidYMid slice" transform="rotate(-6 248.533 300.799)" xlink:href=""/>
<text transform="translate(394.83 566.09) rotate(-6)" fill="#666666" class="font-sans" font-size="24" letter-spacing="0em"><tspan x="10.1582" y="23.2273">DROP RESULT PHOTO </tspan><tspan x="105.502" y="52.2273">HERE</tspan></text>
<text id="t4-label" transform="translate(408 887.58) rotate(-6)" class="text-primary font-sans" font-size="32" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="17.4208" y="31.1364">✨ CLIENT LOVE ✨ </tspan></text>
<path opacity="0.6" d="M568.233 203.482L483.515 204.883L484.458 256.244L569.177 254.843L568.233 203.482Z" class="bg-secondary"/>
<path opacity="0.6" d="M967.328 688.463L880.229 741.279L902.09 777.996L989.189 725.179L967.328 688.463Z" class="bg-secondary"/>
<path d="M150 370L160 390L180 400L160 410L150 430L140 410L120 400L140 390L150 370Z" class="bg-secondary"/>
<path d="M900 860L915 885L940 900L915 915L900 940L885 915L860 900L885 885L900 860Z" class="bg-secondary"/>
<path d="M879.295 277.274C921.972 288.709 965.839 263.383 977.274 220.705C988.71 178.028 963.383 134.161 920.706 122.726C878.028 111.291 834.161 136.617 822.726 179.294C811.291 221.972 836.617 265.839 879.295 277.274Z" class="bg-secondary"/>
<text id="t4-cta-1" transform="translate(873.475 161.834) rotate(15)" class="text-primary font-sans" font-size="20" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="0.304688" y="19.2727">LINK IN</tspan></text>
<text id="t4-cta-2" transform="translate(868.453 186.37) rotate(15)" class="text-primary font-sans" font-size="20" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="0.279297" y="19.2727">BIO TO</tspan></text>
<text id="t4-cta-3" transform="translate(866.329 211.683) rotate(15)" class="text-primary font-sans" font-size="20" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="0.349609" y="19.2727">BOOK</tspan></text>
</g>
<defs>
<clipPath id="clip0_38_729">
<rect width="1080" height="1350" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();
/**
 * Template 5: Alarm Clock
 * Time urgency with clock visual
 */
const ALARM_CLOCK_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
<defs>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&amp;family=Inter:wght@400;700;800&amp;display=swap');
    :root {
      --primary: #EA2B45;
      --secondary: #FFEEF2;
    }
    .bg-primary { fill: var(--primary); }
    .bg-secondary { fill: var(--secondary); }
    .text-light { fill: var(--secondary); }
    .text-primary { fill: var(--primary); }
    .font-serif { font-family: 'DM Serif Display', serif; }
    .font-sans { font-family: 'Inter', sans-serif; }
  </style>
</defs>
<g clip-path="url(#clip0_38_832)">
<path d="M1080 0H0V1350H1080V0Z" class="bg-primary"/>
<g opacity="0.1">
<path d="M540 1575C1037.06 1575 1440 1172.06 1440 675C1440 177.944 1037.06 -225 540 -225C42.9437 -225 -360 177.944 -360 675C-360 1172.06 42.9437 1575 540 1575Z" stroke="var(--secondary)" stroke-width="100" stroke-dasharray="20 100"/>
</g>
<text id="t5-headline-1" class="text-light font-serif" font-size="160" letter-spacing="0em"><tspan x="274.422" y="287.58">TIME IS </tspan></text>
<text id="t5-headline-2" transform="translate(157 296.931) rotate(-5)" class="text-light font-serif" stroke="var(--secondary)" font-size="200" font-style="italic" letter-spacing="0em"><tspan x="0.136719" y="207.1">TICKING </tspan></text>
<path d="M248.772 519.781C350.135 530.989 449.754 522.273 547.631 493.634C645.507 464.994 745.126 456.279 846.489 467.487" stroke="var(--secondary)" stroke-width="8" stroke-linecap="round"/>
<path d="M390 1050L360 1100" stroke="var(--secondary)" stroke-width="20" stroke-linecap="round"/>
<path d="M690 1050L720 1100" stroke="var(--secondary)" stroke-width="20" stroke-linecap="round"/>
<path d="M360 670C354.003 660.96 350.57 650.463 350.065 639.627C349.56 628.79 352.002 618.02 357.132 608.461C362.262 598.902 369.888 590.913 379.197 585.344C388.507 579.775 399.152 576.834 410 576.834C420.848 576.834 431.493 579.775 440.803 585.344C450.112 590.913 457.738 598.902 462.868 608.461C467.998 618.02 470.44 628.79 469.935 639.627C469.43 650.463 465.997 660.96 460 670" class="bg-secondary"/>
<path d="M620 670C614.003 660.96 610.57 650.463 610.065 639.627C609.56 628.79 612.002 618.02 617.132 608.461C622.262 598.902 629.888 590.913 639.197 585.344C648.507 579.775 659.152 576.834 670 576.834C680.848 576.834 691.493 579.775 700.803 585.344C710.112 590.913 717.738 598.902 722.868 608.461C727.998 618.02 730.44 628.79 729.935 639.627C729.43 650.463 725.997 660.96 720 670" class="bg-secondary"/>
<path d="M550 630H530V690H550V630Z" fill="#3A0A10"/>
<path d="M540 635C548.284 635 555 628.284 555 620C555 611.716 548.284 605 540 605C531.716 605 525 611.716 525 620C525 628.284 531.716 635 540 635Z" fill="#3A0A10"/>
<path d="M540 1070C661.503 1070 760 971.503 760 850C760 728.497 661.503 630 540 630C418.497 630 320 728.497 320 850C320 971.503 418.497 1070 540 1070Z" class="bg-secondary"/>
<path d="M540 1070C661.503 1070 760 971.503 760 850C760 728.497 661.503 630 540 630C418.497 630 320 728.497 320 850C320 971.503 418.497 1070 540 1070Z" stroke="var(--secondary)" stroke-width="20"/>
<path d="M540 1030C639.411 1030 720 949.411 720 850C720 750.589 639.411 670 540 670C440.589 670 360 750.589 360 850C360 949.411 440.589 1030 540 1030Z" class="bg-primary"/>
<path d="M540 690V710" stroke="var(--secondary)" stroke-width="8" stroke-linecap="round"/>
<path d="M540 1010V990" stroke="var(--secondary)" stroke-width="8" stroke-linecap="round"/>
<path d="M380 850H400" stroke="var(--secondary)" stroke-width="8" stroke-linecap="round"/>
<path d="M700 850H680" stroke="var(--secondary)" stroke-width="8" stroke-linecap="round"/>
<path d="M540 850L480 790" stroke="var(--secondary)" stroke-width="12" stroke-linecap="round"/>
<path d="M540 850V750" stroke="var(--secondary)" stroke-width="8" stroke-linecap="round"/>
<path d="M540 870L590 800" stroke="#3A0A10" stroke-width="4" stroke-linecap="round"/>
<path d="M540 860C545.523 860 550 855.523 550 850C550 844.477 545.523 840 540 840C534.477 840 530 844.477 530 850C530 855.523 534.477 860 540 860Z" class="bg-secondary" stroke="var(--secondary)" stroke-linecap="round"/>
<path d="M320 650C293.333 623.333 286.666 596.667 300 570" stroke="var(--secondary)" stroke-width="6" stroke-linecap="round"/>
<path d="M300 670C266.666 643.333 253.333 613.333 260 580" stroke="var(--secondary)" stroke-width="6" stroke-linecap="round"/>
<path d="M760 650C786.667 623.333 793.333 596.667 780 570" stroke="var(--secondary)" stroke-width="6" stroke-linecap="round"/>
<path d="M780 670C813.333 643.333 826.667 613.333 820 580" stroke="var(--secondary)" stroke-width="6" stroke-linecap="round"/>
<path d="M700 1160H380C357.909 1160 340 1177.91 340 1200C340 1222.09 357.909 1240 380 1240H700C722.091 1240 740 1222.09 740 1200C740 1177.91 722.091 1160 700 1160Z" class="bg-secondary"/>
<path d="M700 1165H380C360.67 1165 345 1180.67 345 1200C345 1219.33 360.67 1235 380 1235H700C719.33 1235 735 1219.33 735 1200C735 1180.67 719.33 1165 700 1165Z" stroke="var(--primary)" stroke-width="2"/>
<text id="t5-cta" class="text-primary font-sans" font-size="30" font-style="italic" font-weight="bold" letter-spacing="0em"><tspan x="454.907" y="1213.91">BOOK NOW </tspan></text>
</g>
<defs>
<clipPath id="clip0_38_832">
<rect width="1080" height="1350" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();

/**
 * Template 6: Last Call Availability Card
 * Availability schedule with urgency messaging
 */
const LAST_CALL_AVAILABILITY_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
<defs>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&amp;family=Inter:wght@400;700;800&amp;display=swap');
    :root {
      --primary: #EA2B45;
      --secondary: #FFEEF2;
    }
    .bg-primary { fill: var(--primary); }
    .bg-secondary { fill: var(--secondary); }
    .text-light { fill: var(--secondary); }
    .text-primary { fill: var(--primary); }
    .font-serif { font-family: 'DM Serif Display', serif; }
    .font-sans { font-family: 'Inter', sans-serif; }
  </style>
</defs>
<g clip-path="url(#clip0_38_752)">
<path d="M1080 0H0V1350H1080V0Z" class="bg-secondary"/>
<path d="M140 200H940V1050H140V200Z" class="bg-primary"/>
<path d="M140 1050L190 1080L240 1050L290 1080L340 1050L390 1080L440 1050L490 1080L540 1050L590 1080L640 1050L690 1080L740 1050L790 1080L840 1050L890 1080L940 1050H140Z" class="bg-primary"/>
<path opacity="0.4" d="M644.845 127.573L444.967 134.553L448.457 234.492L648.335 227.512L644.845 127.573Z" fill="white"/>
<path d="M240 480H840" stroke="var(--secondary)" stroke-width="4" stroke-dasharray="10 10"/>
<path d="M830 580H250C244.477 580 240 584.477 240 590V650C240 655.523 244.477 660 250 660H830C835.523 660 840 655.523 840 650V590C840 584.477 835.523 580 830 580Z" class="bg-secondary"/>
<path opacity="0.5" d="M830 690H250C244.477 690 240 694.477 240 700V760C240 765.523 244.477 770 250 770H830C835.523 770 840 765.523 840 760V700C840 694.477 835.523 690 830 690Z" class="bg-secondary"/>
<path d="M260 730H820" stroke="var(--secondary)" stroke-width="4"/>
<path d="M830 800H250C244.477 800 240 804.477 240 810V870C240 875.523 244.477 880 250 880H830C835.523 880 840 875.523 840 870V810C840 804.477 835.523 800 830 800Z" class="bg-secondary"/>
<path d="M830 910H250C244.477 910 240 914.477 240 920V980C240 985.523 244.477 990 250 990H830C835.523 990 840 985.523 840 980V920C840 914.477 835.523 910 830 910Z" class="bg-secondary"/>
<path d="M900 1260C960.751 1260 1010 1210.75 1010 1150C1010 1089.25 960.751 1040 900 1040C839.249 1040 790 1089.25 790 1150C790 1210.75 839.249 1260 900 1260Z" fill="white"/>
<mask id="mask0_38_752" style="mask-type:luminance" maskUnits="userSpaceOnUse" x="800" y="1050" width="200" height="200">
<path d="M900 1250C955.228 1250 1000 1205.23 1000 1150C1000 1094.77 955.228 1050 900 1050C844.772 1050 800 1094.77 800 1150C800 1205.23 844.772 1250 900 1250Z" fill="white"/>
</mask>
<g mask="url(#mask0_38_752)">
<rect id="t6-profile-image-placeholder" x="800" y="1050" width="200" height="200" fill="#C4C4C4"/>
<image id="t6-profile-image" x="800" y="1050" width="200" height="200" preserveAspectRatio="xMidYMid slice" href=""/>
</g>
<path d="M350 1150C416.667 1116.67 566.667 1116.67 800 1150" stroke="var(--primary)" stroke-width="4" stroke-dasharray="10 10"/>
<path d="M780 1130L800 1150L780 1170" stroke="var(--primary)" stroke-width="4"/>
</g>
<defs>
<clipPath id="clip0_38_752">
<rect width="1080" height="1350" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();

/**
 * Template 7: AirDrop Style Notification
 * Simple fill-in-the-blanks template with headline, subheadline, and image
 */
const AIRDROP_NOTIFICATION_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1350" fill="none">
<defs>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700&amp;display=swap');
    :root {
      --primary: #FF3366;
    }
  </style>
  <clipPath id="airdrop-clip">
    <path fill="#fff" d="M0 0h1080v1350H0z"/>
  </clipPath>
  <clipPath id="airdrop-image-clip">
    <rect x="142" y="352" width="795" height="646" rx="8"/>
  </clipPath>
</defs>

<g clip-path="url(#airdrop-clip)">
  <!-- Background -->
  <path fill="var(--primary)" d="M1080 0H0v1350h1080V0Z"/>
  
  <!-- Decorative waves -->
  <path fill="#F6ECCB" d="M0 0c200 266.667 400 333.333 600 200 200-133.333 360-66.667 480 200v950H0V0Z" opacity=".5"/>
  <path fill="#EEE3C2" d="M1080 1350c-253.333-300-480-383.333-680-250-200 133.33-333.333 66.67-400-200v450h1080Z" opacity=".5"/>
  
  <!-- White card -->
  <path fill="#fff" d="M898 186H178c-22.091 0-40 17.909-40 40v870c0 22.09 17.909 40 40 40h720c22.091 0 40-17.91 40-40V226c0-22.091-17.909-40-40-40Z"/>
  
  <!-- Headline -->
  <text id="airdrop-headline" xml:space="preserve" fill="#000" font-family="Inter" font-size="60" font-style="italic" font-weight="bold" letter-spacing="0em" text-anchor="middle" style="white-space:pre">
    <tspan x="540" y="288.318">{{AIRDROP_HEADLINE_PLACEHOLDER}}</tspan>
  </text>
  
  <!-- Subheadline -->
  <text id="airdrop-subheadline" xml:space="preserve" fill="#000" font-family="Inter" font-size="28" letter-spacing="0em" text-anchor="middle" style="white-space:pre">
    <tspan x="540" y="339.182">{{AIRDROP_SUBHEADLINE_PLACEHOLDER}}</tspan>
  </text>
  
  <!-- Image (direct image element with clip path for rounded corners) -->
  <image id="airdrop-main-image" x="142" y="352" width="795" height="646" clip-path="url(#airdrop-image-clip)" preserveAspectRatio="xMidYMid slice" xlink:href="{{IMAGE_PLACEHOLDER}}"/>
  
  <!-- Divider lines -->
  <path stroke="#E5E5E5" stroke-width="2" d="M140 1000h800M540 1000v150"/>
  
  <!-- Action buttons (decorative) -->
  <text id="airdrop-ignore" xml:space="preserve" fill="#007AFF" font-family="Inter" font-size="45" letter-spacing="0em" style="white-space:pre">
    <tspan x="272.654" y="1093.36">Ignore</tspan>
  </text>
  <text id="airdrop-accept" xml:space="preserve" fill="#007AFF" font-family="Inter" font-size="45" font-style="italic" font-weight="bold" letter-spacing="0em" style="white-space:pre">
    <tspan x="660.854" y="1093.36">Accept</tspan>
  </text>
</g>
</svg>
`.trim();

const LAYOUT_FEATURE_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="1080" height="1350" fill="#F5F5F5"/>
<g id="feed_promo_feature" clip-path="url(#clip0_0_1)">
<path id="Image" d="M1080 0H0V1350H1080V0Z" fill="#E5E5E5"/>
<image id="image_main" x="0" y="0" width="1080" height="1350" preserveAspectRatio="xMidYMid slice" href=""/>
<path id="Primary" d="M1080 0H0V1350H1080V0Z" fill="url(#paint0_linear_0_1)"/>
<text id="headline1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="110" font-weight="bold" letter-spacing="0em"><tspan x="196.824" y="283.5">NEW CLIENT </tspan></text>
<text id="headline2" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="110" font-weight="bold" letter-spacing="0em"><tspan x="315.525" y="416.5">ENERGY </tspan></text>
<text id="subheading1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="40" letter-spacing="0em"><tspan x="277.363" y="509.545">20% OFF YOUR FIRST VISIT </tspan></text>
<g id="cta_button">
<path id="Vector" d="M665 1150H415C387.386 1150 365 1172.39 365 1200C365 1227.61 387.386 1250 415 1250H665C692.614 1250 715 1227.61 715 1200C715 1172.39 692.614 1150 665 1150Z" fill="white"/>
<text id="cta1" fill="black" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="32" font-weight="bold" letter-spacing="0em"><tspan x="449.234" y="1211.14">BOOK NOW </tspan></text>
</g>
</g>
<defs>
<linearGradient id="paint0_linear_0_1" x1="540" y1="675" x2="540" y2="1350" gradientUnits="userSpaceOnUse">
<stop stop-opacity="0"/>
<stop offset="1" stop-opacity="0.8"/>
</linearGradient>
<clipPath id="clip0_0_1">
<rect width="1080" height="1350" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();

const LAYOUT_PHOTO_SHOWCASE_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="1080" height="1350" fill="#F5F5F5"/>
<g id="feed_photo_stack_3" clip-path="url(#clip0_0_1)">
<path id="primary" d="M1080 0H0V1350H1080V0Z" fill="#0A0A0A"/>
<g id="image1_placeholder">
<path id="Vector" d="M1031.4 30.3799H48.6002C45.6179 30.3799 43.2002 32.0801 43.2002 34.1774V1127.85C43.2002 1129.95 45.6179 1131.65 48.6002 1131.65H1031.4C1034.38 1131.65 1036.8 1129.95 1036.8 1127.85V34.1774C1036.8 32.0801 1034.38 30.3799 1031.4 30.3799Z" fill="url(#paint0_linear_0_1)"/>
<image id="image_main" x="48.6002" y="30.3799" width="982.8" height="1101.27" preserveAspectRatio="xMidYMid slice" href=""/>
<path id="Vector_2" d="M1031.4 30.3799H48.6002C45.6179 30.3799 43.2002 32.0801 43.2002 34.1774V1127.85C43.2002 1129.95 45.6179 1131.65 48.6002 1131.65H1031.4C1034.38 1131.65 1036.8 1129.95 1036.8 1127.85V34.1774C1036.8 32.0801 1034.38 30.3799 1031.4 30.3799Z" stroke="white" stroke-opacity="0.1"/>
</g>
<text id="label1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="11" font-weight="bold" letter-spacing="0em"><tspan x="86.4004" y="80.7529">label1 (18c/1l)</tspan></text>
<text id="label2" fill="white" fill-opacity="0.5" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="9" letter-spacing="0em"><tspan x="86.4004" y="113.203">label2 (22c/1l)</tspan></text>
<text id="handle" fill="white" fill-opacity="0.6" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="10" letter-spacing="0em"><tspan x="967.884" y="1281.79">handle (16c/1l)</tspan></text>
<path id="footer_line" d="M1036.8 1306.33H928.8V1308.23H1036.8V1306.33Z" fill="white" fill-opacity="0.2"/>
</g>
<defs>
<linearGradient id="paint0_linear_0_1" x1="540" y1="30.3799" x2="540" y2="1131.65" gradientUnits="userSpaceOnUse">
<stop stop-color="#222222"/>
<stop offset="1" stop-color="#121212"/>
</linearGradient>
<clipPath id="clip0_0_1">
<rect width="1080" height="1350" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();

const LAYOUT_NAIL_ART_FOCUS_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="1080" height="1350" fill="#F5F5F5"/>
<g id="feed_grid3_collage_editorial" clip-path="url(#clip0_0_1)">
<path id="primary" d="M1080 0H0V1350H1080V0Z" fill="#0A0A0A"/>
<g id="image1_container">
<path id="Vector" d="M1016 60H64C61.7909 60 60 61.7909 60 64V906C60 908.209 61.7909 910 64 910H1016C1018.21 910 1020 908.209 1020 906V64C1020 61.7909 1018.21 60 1016 60Z" fill="url(#paint0_linear_0_1)"/>
<image id="image_main" x="60" y="60" width="960" height="850" preserveAspectRatio="xMidYMid slice" href=""/>
<path id="Vector_2" d="M1016 60H64C61.7909 60 60 61.7909 60 64V906C60 908.209 61.7909 910 64 910H1016C1018.21 910 1020 908.209 1020 906V64C1020 61.7909 1018.21 60 1016 60Z" stroke="white" stroke-opacity="0.05"/>
<g id="label1_16c_1l_chip">
<path id="Vector_3" d="M244 100H116C107.163 100 100 107.163 100 116C100 124.837 107.163 132 116 132H244C252.837 132 260 124.837 260 116C260 107.163 252.837 100 244 100Z" fill="black" fill-opacity="0.6"/>
<text id="label1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="12" font-weight="bold" letter-spacing="0em"><tspan x="139.289" y="120.864">label1 (16c/1l)</tspan></text>
</g>
</g>
<g id="editorial_block">
<g id="headline1_26c_2l">
<text id="headline1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="52" letter-spacing="0em"><tspan x="80" y="1008.41">headline1 (26c/2l)</tspan></text>
<text id="headline2" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="52" letter-spacing="0em"><tspan x="80" y="1068.41">second line text     </tspan></text>
</g>
<g id="primary1_45c_2l">
<text id="primary1" fill="white" fill-opacity="0.6" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="22" letter-spacing="0em"><tspan x="80" y="1122.5">primary1 (45c/2l) description goes</tspan></text>
<text id="primary2" fill="white" fill-opacity="0.6" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="22" letter-spacing="0em"><tspan x="80" y="1156.5">here for editorial context block.     </tspan></text>
</g>
</g>
<g id="cta_group">
<path id="Vector_4" d="M273 1220H107C92.0883 1220 80 1232.09 80 1247C80 1261.91 92.0883 1274 107 1274H273C287.912 1274 300 1261.91 300 1247C300 1232.09 287.912 1220 273 1220Z" fill="white"/>
<text id="cta1" fill="black" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="16" font-weight="bold" letter-spacing="0em"><tspan x="142.32" y="1252.32">cta1 (14c/1l)</tspan></text>
<path id="Vector_5" d="M370 1246H330V1247H370V1246Z" fill="white" fill-opacity="0.3"/>
</g>
</g>
<defs>
<linearGradient id="paint0_linear_0_1" x1="540" y1="60" x2="540" y2="910" gradientUnits="userSpaceOnUse">
<stop stop-color="#252525"/>
<stop offset="1" stop-color="#121212"/>
</linearGradient>
<clipPath id="clip0_0_1">
<rect width="1080" height="1350" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();

const LAYOUT_LIST_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="1080" height="1350" fill="#F5F5F5"/>
<g id="feed_grid2_collage" clip-path="url(#clip0_0_1)">
<path id="Primary" d="M1080 0H0V1350H1080V0Z" fill="#1C1C1C"/>
<text id="headline1" fill="#F0F0F0" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="180" font-style="italic" letter-spacing="0em"><tspan x="138.807" y="244.455">our menu</tspan></text>
<g id="Group">
<text id="list1" fill="#E0E0E0" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="32" letter-spacing="0em"><tspan x="140" y="394.136">BIAB OVERLAY</tspan></text>
<path id="Vector" d="M139 606H939" stroke="#333333"/>
<path id="Vector_2" d="M140 415H940" stroke="#333333"/>
<text id="list2" fill="#E0E0E0" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="32" letter-spacing="0em"><tspan x="140" y="480.136">GEL POLISH MANICURE</tspan></text>
<path id="Vector_3" d="M140 501H940" stroke="#333333"/>
<text id="list3" fill="#E0E0E0" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="32" letter-spacing="0em"><tspan x="140" y="579.136">FRENCH TIP FINISH</tspan></text>
<path id="Vector_4" d="M140 599H940" stroke="#333333"/>
<text id="list4" fill="#E0E0E0" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="32" letter-spacing="0em"><tspan x="139" y="662.136">ACRILIC</tspan></text>
<text id="list5" fill="#E0E0E0" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="32" letter-spacing="0em"><tspan x="140" y="748.136">CHROME/GLAZED FINISH</tspan></text>
<text id="list6" fill="#E0E0E0" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="32" letter-spacing="0em"><tspan x="140" y="830.136">BUILDER GEL EXTENSIONS</tspan></text>
<path id="Vector_5" d="M139 683H939" stroke="#333333"/>
<path id="Vector_6" d="M140 765H940" stroke="#333333"/>
<path id="Vector_7" d="M140 849H940" stroke="#333333"/>
</g>
<path id="Image" d="M690 945H390V1245H690V945Z" fill="#333333"/>
<image id="image_main" x="390" y="945" width="300" height="300" preserveAspectRatio="xMidYMid slice" href=""/>
</g>
<defs>
<clipPath id="clip0_0_1">
<rect width="1080" height="1350" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();

const LAYOUT_REVIEW_PHOTO_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="1080" height="1350" fill="#F5F5F5"/>
<g id="feed_review_overlay" clip-path="url(#clip0_0_1)">
<path id="image1_bg" d="M1080 0H0V1350H1080V0Z" fill="url(#paint0_linear_0_1)"/>
<image id="image_main" x="0" y="0" width="1080" height="1350" preserveAspectRatio="xMidYMid slice" href=""/>
<path id="vignette" d="M1080 0H0V1350H1080V0Z" fill="url(#paint1_radial_0_1)"/>
<text id="headline1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="24" font-weight="bold" letter-spacing="0em"><tspan x="438.352" y="119.227">HEADLINE1 (18C)</tspan></text>
<g id="review_card_container">
<path id="card_bg" d="M880 320H200C166.863 320 140 346.863 140 380V960C140 993.137 166.863 1020 200 1020H880C913.137 1020 940 993.137 940 960V380C940 346.863 913.137 320 880 320Z" fill="white" fill-opacity="0.1"/>
<path id="Vector" d="M880 320H200C166.863 320 140 346.863 140 380V960C140 993.137 166.863 1020 200 1020H880C913.137 1020 940 993.137 940 960V380C940 346.863 913.137 320 880 320Z" stroke="white" stroke-opacity="0.2"/>
<path id="quote_icon" d="M220 400C220 370 240 360 260 360V420H230C230 440 260 450 260 480V520H200V440C200 410 210 400 220 400ZM300 400C300 370 320 360 340 360V420H310C310 440 340 450 340 480V520H280V440C280 410 290 400 300 400Z" fill="white" fill-opacity="0.2"/>
<g id="review1_110c_4l">
<text id="review1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="36" letter-spacing="0em"><tspan x="242.068" y="599.091">&#x201c;review1 (110c/4l) this is a stunning</tspan></text>
<text id="experience. the attention to detail is" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="36" letter-spacing="0em"><tspan x="234.053" y="654.091">experience. the attention to detail is</tspan></text>
<text id="unmatched and the results are truly" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="36" letter-spacing="0em"><tspan x="237.639" y="709.091">unmatched and the results are truly</tspan></text>
<text id="gorgeous. highly recommend!&#226;&#128;&#157;" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="36" letter-spacing="0em"><tspan x="280.951" y="764.091">gorgeous. highly recommend!&#x201d;     </tspan></text>
</g>
<g id="stars">
<path id="Vector_2" d="M445 840L448.5 850.5H460L450.5 857L454 867.5L445 861L436 867.5L439.5 857L430 850.5H441.5L445 840Z" fill="white"/>
<path id="Vector_3" d="M490 840L493.5 850.5H505L495.5 857L499 867.5L490 861L481 867.5L484.5 857L475 850.5H486.5L490 840Z" fill="white"/>
<path id="Vector_4" d="M535 840L538.5 850.5H550L540.5 857L544 867.5L535 861L526 867.5L529.5 857L520 850.5H531.5L535 840Z" fill="white"/>
<path id="Vector_5" d="M580 840L583.5 850.5H595L585.5 857L589 867.5L580 861L571 867.5L574.5 857L565 850.5H576.5L580 840Z" fill="white"/>
<path id="Vector_6" d="M625 840L628.5 850.5H640L630.5 857L634 867.5L625 861L616 867.5L619.5 857L610 850.5H621.5L625 840Z" fill="white"/>
</g>
<text id="name1" fill="white" fill-opacity="0.9" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="20" font-weight="bold" letter-spacing="0em"><tspan x="468.604" y="939.273">name1 (18c/1l)</tspan></text>
</g>
<text id="handle" fill="white" fill-opacity="0.5" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="14" letter-spacing="0em"><tspan x="491.759" y="1279.59">handle (16c/1l)</tspan></text>
</g>
<defs>
<linearGradient id="paint0_linear_0_1" x1="0" y1="0" x2="1080" y2="1350" gradientUnits="userSpaceOnUse">
<stop stop-color="#2D2926"/>
<stop offset="1" stop-color="#1A1816"/>
</linearGradient>
<radialGradient id="paint1_radial_0_1" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse">
<stop stop-opacity="0"/>
<stop offset="1" stop-opacity="0.6"/>
</radialGradient>
<clipPath id="clip0_0_1">
<rect width="1080" height="1350" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();

const LAYOUT_BEFORE_AFTER_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="1080" height="1350" fill="#F5F5F5"/>
<g id="feed_before_after_split" clip-path="url(#clip0_0_1)">
<path id="primary" d="M1080 0H0V1350H1080V0Z" fill="#0A0A0A"/>
<text id="headline1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="32" letter-spacing="0em"><tspan x="405.734" y="100.136">headline1 (22c/1l)</tspan></text>
<g id="image1">
<path id="Vector" d="M539 160H40V1190H539V160Z" fill="url(#paint0_linear_0_1)"/>
<image id="image_1" x="40" y="160" width="499" height="1030" preserveAspectRatio="xMidYMid slice" href=""/>
<text id="label1_10c_1l" fill="white" fill-opacity="0.6" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="14" font-weight="bold" letter-spacing="0em"><tspan x="60" y="194.591">BEFORE</tspan></text>
</g>
<g id="image2">
<path id="Vector_2" d="M1040 160H541V1190H1040V160Z" fill="url(#paint1_linear_0_1)"/>
<image id="image_2" x="541" y="160" width="499" height="1030" preserveAspectRatio="xMidYMid slice" href=""/>
<text id="label2_10c_1l" fill="white" fill-opacity="0.6" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="14" font-weight="bold" letter-spacing="0em"><tspan x="561" y="194.591">AFTER</tspan></text>
</g>
<path id="divider" d="M540.5 160H539.5V1190H540.5V160Z" fill="white" fill-opacity="0.15"/>
<g id="cta_group">
<text id="cta1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="18" font-style="italic" letter-spacing="0em"><tspan x="489.243" y="1259.55">cta1 (14c/1l)</tspan></text>
<path id="Vector_3" d="M580 1275H500V1276H580V1275Z" fill="white" fill-opacity="0.3"/>
</g>
</g>
<defs>
<linearGradient id="paint0_linear_0_1" x1="289.5" y1="160" x2="289.5" y2="1190" gradientUnits="userSpaceOnUse">
<stop stop-color="#1A1A1A"/>
<stop offset="1" stop-color="#121212"/>
</linearGradient>
<linearGradient id="paint1_linear_0_1" x1="790.5" y1="160" x2="790.5" y2="1190" gradientUnits="userSpaceOnUse">
<stop stop-color="#1E1E1E"/>
<stop offset="1" stop-color="#141414"/>
</linearGradient>
<clipPath id="clip0_0_1">
<rect width="1080" height="1350" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();

const LAYOUT_ANNOUNCEMENT_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="1080" height="1350" fill="#F5F5F5"/>
<g id="feed_photo_spotlight_minimal" clip-path="url(#clip0_0_1)">
<path id="image_background" d="M1080 0H0V1350H1080V0Z" fill="url(#paint0_linear_0_1)"/>
<path id="overlay" d="M1080 0H0V1350H1080V0Z" fill="url(#paint1_linear_0_1)"/>
<g id="badge1_12c_1l">
<path id="Vector" d="M202 40H58C48.0589 40 40 48.0589 40 58C40 67.9411 48.0589 76 58 76H202C211.941 76 220 67.9411 220 58C220 48.0589 211.941 40 202 40Z" fill="black" fill-opacity="0.4"/>
<path id="Vector_2" d="M202 40H58C48.0589 40 40 48.0589 40 58C40 67.9411 48.0589 76 58 76H202C211.941 76 220 67.9411 220 58C220 48.0589 211.941 40 202 40Z" stroke="white" stroke-opacity="0.3"/>
<text id="badge1" fill="white" fill-opacity="0.9" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="11" font-weight="bold" letter-spacing="0em"><tspan x="88.8682" y="61.5">badge1 (12c/1l)</tspan></text>
</g>
<g id="content_container">
<g id="headline1_22c_2l">
<text id="headline1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="72" letter-spacing="0em"><tspan x="236.215" y="237.682">headline1 (22c/2l)</tspan></text>
<text id="headline2" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="72" letter-spacing="0em"><tspan x="286.699" y="317.682">announcement     </tspan></text>
</g>
<g id="primary1_80c_4l">
<text id="primary1 (80c/4l) providing essential context about" fill="white" fill-opacity="0.7" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="22" letter-spacing="0em"><tspan x="274.34" y="392.5">primary1 (80c/4l) providing essential context about</tspan></text>
<text id="seasonal changes, holiday availability, or new studio" fill="white" fill-opacity="0.7" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="22" letter-spacing="0em"><tspan x="269.001" y="432.5">seasonal changes, holiday availability, or new studio</tspan></text>
<text id="updates for our high-end clientele to stay" fill="white" fill-opacity="0.7" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="22" letter-spacing="0em"><tspan x="324.377" y="472.5">updates for our high-end clientele to stay</tspan></text>
<text id="informed throughout the month." fill="white" fill-opacity="0.7" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="22" letter-spacing="0em"><tspan x="373.125" y="512.5">informed throughout the month.     </tspan></text>
</g>
</g>
<g id="schedule_list">
<g id="list1">
<text id="list1_28c_1l" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="28" font-style="italic" letter-spacing="0em"><tspan x="190" y="679.182">list1 (28c/1l) Mon-Fri</tspan></text>
<text id="09:00 &#226;&#128;&#148; 20:00" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="24" letter-spacing="0em"><tspan x="719.773" y="707.227">09:00 &#x2014; 20:00</tspan></text>
<path id="Vector_3" d="M890 730H190V731H890V730Z" fill="white" fill-opacity="0.2"/>
</g>
<g id="list2">
<text id="list2_28c_1l" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="28" font-style="italic" letter-spacing="0em"><tspan x="190" y="789.182">list2 (28c/1l) Saturday</tspan></text>
<text id="10:00 &#226;&#128;&#148; 18:00" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="24" letter-spacing="0em"><tspan x="727.18" y="817.227">10:00 &#x2014; 18:00</tspan></text>
<path id="Vector_4" d="M890 840H190V841H890V840Z" fill="white" fill-opacity="0.2"/>
</g>
<g id="list3">
<text id="list3_28c_1l" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="28" font-style="italic" letter-spacing="0em"><tspan x="190" y="899.182">list3 (28c/1l) Sunday</tspan></text>
<text id="CLOSED" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="24" letter-spacing="0em"><tspan x="794.539" y="927.227">CLOSED</tspan></text>
<path id="Vector_5" d="M890 950H190V951H890V950Z" fill="white" fill-opacity="0.2"/>
</g>
</g>
<g id="cta_group">
<path id="Vector_6" d="M650 1150H430C413.431 1150 400 1163.43 400 1180C400 1196.57 413.431 1210 430 1210H650C666.569 1210 680 1196.57 680 1180C680 1163.43 666.569 1150 650 1150Z" fill="white"/>
<text id="cta1" fill="black" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="16" font-weight="bold" letter-spacing="0em"><tspan x="492.32" y="1185.32">cta1 (14c/1l)</tspan></text>
<path id="Vector_7" d="M534 1230L540 1236L546 1230" stroke="white" stroke-opacity="0.5" stroke-width="2"/>
</g>
</g>
<defs>
<linearGradient id="paint0_linear_0_1" x1="0" y1="0" x2="1080" y2="1350" gradientUnits="userSpaceOnUse">
<stop stop-color="#333333"/>
<stop offset="0.5" stop-color="#1A1A1A"/>
<stop offset="1" stop-color="#0F0F0F"/>
</linearGradient>
<linearGradient id="paint1_linear_0_1" x1="540" y1="0" x2="540" y2="1350" gradientUnits="userSpaceOnUse">
<stop stop-opacity="0.85"/>
<stop offset="0.4" stop-opacity="0.5"/>
<stop offset="0.6" stop-opacity="0.5"/>
<stop offset="1" stop-opacity="0.9"/>
</linearGradient>
<clipPath id="clip0_0_1">
<rect width="1080" height="1350" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();

const LAYOUT_STORY_PHOTO_SVG = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="1080" height="1920" fill="#F5F5F5"/>
<g id="layout_story_photo" clip-path="url(#clip0_0_1)">
<path id="image1" d="M1080 0H0V1920H1080V0Z" fill="url(#paint0_linear_0_1)"/>
<image id="image_main" x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" href=""/>
<path id="Vector" opacity="0.6" d="M1080 0H0V1920H1080V0Z" fill="url(#paint1_linear_0_1)"/>
<g id="top_labels">
<text id="headline1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="32" font-weight="bold" letter-spacing="0em"><tspan x="60" y="119.136">label1 (18c/1l)</tspan></text>
<text id="subheading1" fill="white" fill-opacity="0.7" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="24" font-style="italic" letter-spacing="0em"><tspan x="60" y="164.227">label2 (22c/1l)</tspan></text>
</g>
<g id="footer_section">
<g id="cta_group">
<text id="cta1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="28" letter-spacing="0em"><tspan x="461.291" y="1719.18">cta1 (16c/1l)</tspan></text>
<path id="Vector_2" opacity="0.8" d="M532 1750L540 1758L548 1750" stroke="white" stroke-width="2"/>
</g>
<text id="handle" fill="white" fill-opacity="0.5" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="20" letter-spacing="0em"><tspan x="471.084" y="1819.27">handle (16c/1l)</tspan></text>
</g>
</g>
<defs>
<linearGradient id="paint0_linear_0_1" x1="540" y1="0" x2="540" y2="1920" gradientUnits="userSpaceOnUse">
<stop stop-color="#2C2C2C"/>
<stop offset="1" stop-color="#121212"/>
</linearGradient>
<linearGradient id="paint1_linear_0_1" x1="540" y1="0" x2="540" y2="1920" gradientUnits="userSpaceOnUse">
<stop stop-opacity="0.8"/>
<stop offset="0.2" stop-opacity="0"/>
<stop offset="0.8" stop-opacity="0"/>
<stop offset="1" stop-opacity="0.8"/>
</linearGradient>
<clipPath id="clip0_0_1">
<rect width="1080" height="1920" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();

const LAYOUT_STORY_AVAILABILITY_SVG = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="1080" height="1920" fill="#F5F5F5"/>
<g id="layout_story_availability" clip-path="url(#clip0_0_1)">
<path id="Vector" d="M1080 0H0V1920H1080V0Z" fill="#0A0A0A"/>
<g id="header_section">
<g id="headline1_22c_2l">
<text id="headline1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="110" font-weight="bold" letter-spacing="0em"><tspan x="236.355" y="275.5">AVAILABLE </tspan></text>
<text id="headline2" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="110" font-weight="bold" letter-spacing="0em"><tspan x="104.173" y="408.5">SLOTS (22C/2L)     </tspan></text>
</g>
</g>
<g id="list_container">
<g id="list1_group">
<path id="Vector_2" d="M1016 560H64C61.7909 560 60 561.791 60 564V836C60 838.209 61.7909 840 64 840H1016C1018.21 840 1020 838.209 1020 836V564C1020 561.791 1018.21 560 1016 560Z" stroke="white" stroke-opacity="0.2" stroke-width="2"/>
<text id="list1_label" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="54" font-weight="bold" letter-spacing="0em"><tspan x="378.286" y="648.136">list1 (28c/1l)</tspan></text>
<g id="list1_slots">
<path id="Vector_3" d="M335 700H145C120.147 700 100 720.147 100 745C100 769.853 120.147 790 145 790H335C359.853 790 380 769.853 380 745C380 720.147 359.853 700 335 700Z" stroke="white" stroke-opacity="0.3" stroke-width="2"/>
<text id="list1_time1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="28" letter-spacing="0em"><tspan x="179.775" y="754.182">11:00 AM</tspan></text>
<path id="Vector_4" d="M635 700H445C420.147 700 400 720.147 400 745C400 769.853 420.147 790 445 790H635C659.853 790 680 769.853 680 745C680 720.147 659.853 700 635 700Z" stroke="white" stroke-opacity="0.3" stroke-width="2"/>
<text id="list1_time2" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="28" letter-spacing="0em"><tspan x="478.381" y="754.182">12:00 PM</tspan></text>
<path id="Vector_5" d="M935 700H745C720.147 700 700 720.147 700 745C700 769.853 720.147 790 745 790H935C959.853 790 980 769.853 980 745C980 720.147 959.853 700 935 700Z" stroke="white" stroke-opacity="0.3" stroke-width="2"/>
<text id="list1_time3" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="28" letter-spacing="0em"><tspan x="775.975" y="754.182">02:30 PM</tspan></text>
</g>
</g>
<g id="list2_group">
<path id="Vector_6" d="M1016 880H64C61.7909 880 60 881.791 60 884V1156C60 1158.21 61.7909 1160 64 1160H1016C1018.21 1160 1020 1158.21 1020 1156V884C1020 881.791 1018.21 880 1016 880Z" stroke="white" stroke-opacity="0.2" stroke-width="2"/>
<text id="list2_label" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="54" font-weight="bold" letter-spacing="0em"><tspan x="372.489" y="968.136">list2 (28c/1l)</tspan></text>
<g id="list2_slots">
<path id="Vector_7" d="M335 1020H145C120.147 1020 100 1040.15 100 1065C100 1089.85 120.147 1110 145 1110H335C359.853 1110 380 1089.85 380 1065C380 1040.15 359.853 1020 335 1020Z" stroke="white" stroke-opacity="0.3" stroke-width="2"/>
<text id="list2_time1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="28" letter-spacing="0em"><tspan x="179.775" y="1074.18">11:00 AM</tspan></text>
<path id="Vector_8" d="M635 1020H445C420.147 1020 400 1040.15 400 1065C400 1089.85 420.147 1110 445 1110H635C659.853 1110 680 1089.85 680 1065C680 1040.15 659.853 1020 635 1020Z" stroke="white" stroke-opacity="0.3" stroke-width="2"/>
<text id="list2_time2" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="28" letter-spacing="0em"><tspan x="478.381" y="1074.18">12:00 PM</tspan></text>
<path id="Vector_9" d="M935 1020H745C720.147 1020 700 1040.15 700 1065C700 1089.85 720.147 1110 745 1110H935C959.853 1110 980 1089.85 980 1065C980 1040.15 959.853 1020 935 1020Z" stroke="white" stroke-opacity="0.3" stroke-width="2"/>
<text id="list2_time3" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="28" letter-spacing="0em"><tspan x="775.975" y="1074.18">02:30 PM</tspan></text>
</g>
</g>
<g id="list3_group">
<path id="Vector_10" d="M1016 1200H64C61.7909 1200 60 1201.79 60 1204V1476C60 1478.21 61.7909 1480 64 1480H1016C1018.21 1480 1020 1478.21 1020 1476V1204C1020 1201.79 1018.21 1200 1016 1200Z" stroke="white" stroke-opacity="0.2" stroke-width="2"/>
<text id="list3_label" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="54" font-weight="bold" letter-spacing="0em"><tspan x="371.698" y="1288.14">list3 (28c/1l)</tspan></text>
<g id="list3_slots">
<path id="Vector_11" d="M335 1340H145C120.147 1340 100 1360.15 100 1385C100 1409.85 120.147 1430 145 1430H335C359.853 1430 380 1409.85 380 1385C380 1360.15 359.853 1340 335 1340Z" stroke="white" stroke-opacity="0.3" stroke-width="2"/>
<text id="list3_time1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="28" letter-spacing="0em"><tspan x="179.775" y="1394.18">11:00 AM</tspan></text>
<path id="Vector_12" d="M635 1340H445C420.147 1340 400 1360.15 400 1385C400 1409.85 420.147 1430 445 1430H635C659.853 1430 680 1409.85 680 1385C680 1360.15 659.853 1340 635 1340Z" stroke="white" stroke-opacity="0.3" stroke-width="2"/>
<text id="list3_time2" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="28" letter-spacing="0em"><tspan x="478.381" y="1394.18">12:00 PM</tspan></text>
<path id="Vector_13" d="M935 1340H745C720.147 1340 700 1360.15 700 1385C700 1409.85 720.147 1430 745 1430H935C959.853 1430 980 1409.85 980 1385C980 1360.15 959.853 1340 935 1340Z" stroke="white" stroke-opacity="0.3" stroke-width="2"/>
<text id="list3_time3" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="28" letter-spacing="0em"><tspan x="775.975" y="1394.18">02:30 PM</tspan></text>
</g>
</g>
</g>
<g id="footer_section">
<text id="cta1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="32" letter-spacing="0em"><tspan x="450.047" y="1679.14">cta1 (16c/1l)</tspan></text>
<text id="handle" fill="white" fill-opacity="0.5" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="24" letter-spacing="0em"><tspan x="457.301" y="1739.23">handle (16c/1l)</tspan></text>
<path id="Vector_14" d="M530 1800L540 1810L550 1800" stroke="white" stroke-opacity="0.3" stroke-width="3"/>
</g>
</g>
<defs>
<clipPath id="clip0_0_1">
<rect width="1080" height="1920" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();

const LAYOUT_STORY_URGENCY_SVG = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="1080" height="1920" fill="#F5F5F5"/>
<g id="layout_story_urgency" clip-path="url(#clip0_0_1)">
<path id="Image" d="M1080 0H0V1920H1080V0Z" fill="#1C1C1C"/>
<path id="Vector" d="M1080 0H0V1920H1080V0Z" fill="url(#paint0_linear_0_1)"/>
<text id="headline1" fill="#F0F0F0" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="220" font-style="italic" letter-spacing="0em"><tspan x="321.541" y="513.5">new </tspan></text>
<text id="headline2" fill="#F0F0F0" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="220" font-style="italic" letter-spacing="0em"><tspan x="262.137" y="738.5">vibes </tspan></text>
<g id="Group">
<path id="Vector_2" d="M700 860H380C357.909 860 340 877.909 340 900C340 922.091 357.909 940 380 940H700C722.091 940 740 922.091 740 900C740 877.909 722.091 860 700 860Z" fill="white" fill-opacity="0.1" stroke="white"/>
<text id="subheading1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="32" letter-spacing="0em"><tspan x="471.344" y="911.136">20% OFF </tspan></text>
</g>
<g id="Group_2">
<path id="Vector_3" d="M540 1550V1590M540 1590L525 1575M540 1590L555 1575" stroke="white" stroke-width="2"/>
<text id="cta1" fill="white" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="40" font-style="italic" letter-spacing="0em"><tspan x="431.758" y="1518.55">tap to book </tspan></text>
<path id="Vector_4" opacity="0.5" d="M680 1612H400C394.477 1612 390 1616.48 390 1622V1682C390 1687.52 394.477 1692 400 1692H680C685.523 1692 690 1687.52 690 1682V1622C690 1616.48 685.523 1612 680 1612Z" stroke="#666666" stroke-width="2" stroke-dasharray="10 10"/>
</g>
</g>
<defs>
<linearGradient id="paint0_linear_0_1" x1="540" y1="0" x2="540" y2="1920" gradientUnits="userSpaceOnUse">
<stop stop-color="#111111" stop-opacity="0.6"/>
<stop offset="0.4" stop-color="#111111" stop-opacity="0"/>
<stop offset="0.6" stop-color="#111111" stop-opacity="0"/>
<stop offset="1" stop-opacity="0.95"/>
</linearGradient>
<clipPath id="clip0_0_1">
<rect width="1080" height="1920" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();

const LAYOUT_URGENCY_SVG = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="1080" height="1350" fill="#F5F5F5"/>
<g id="feed_booking_nudge_sticker_corner" clip-path="url(#clip0_0_1)">
<path id="Image" d="M1080 0H0V1350H1080V0Z" fill="#0F0F0F"/>
<path id="Vector" d="M1080 0H0V1350H1080V0Z" fill="url(#paint0_radial_0_1)"/>
<path id="Vector_2" d="M80 86C83.3137 86 86 83.3137 86 80C86 76.6863 83.3137 74 80 74C76.6863 74 74 76.6863 74 80C74 83.3137 76.6863 86 80 86Z" fill="#CC3333"/>
<text id="badge1" fill="#CC3333" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="14" font-weight="bold" letter-spacing="0em"><tspan x="100" y="84.5909">ENDING SOON </tspan></text>
<text id="23:59:00" fill="#666666" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="14" letter-spacing="0em"><tspan x="940.145" y="84.5909">23:59:00 </tspan></text>
<g id="Group">
<text id="headline1" fill="#F0F0F0" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="250" letter-spacing="0em"><tspan x="292.075" y="525.409">final </tspan></text>
<text id="headline2" fill="#F0F0F0" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="250" letter-spacing="0em"><tspan x="340.415" y="750.409">call </tspan></text>
</g>
<text id="subheading1" fill="#999999" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="25" letter-spacing="0em"><tspan x="398.594" y="852.091">Schedule closes tonight </tspan></text>
<g id="Group_2">
<path id="Vector_3" d="M650 1050H430C407.909 1050 390 1067.91 390 1090C390 1112.09 407.909 1130 430 1130H650C672.091 1130 690 1112.09 690 1090C690 1067.91 672.091 1050 650 1050Z" fill="#F0F0F0"/>
<text id="cta1" fill="#111111" style="white-space: pre" xml:space="preserve" font-family="Inter" font-size="20" font-weight="bold" letter-spacing="0em"><tspan x="477.676" y="1097.27">CLAIM SPOT </tspan></text>
</g>
</g>
<defs>
<radialGradient id="paint0_radial_0_1" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(540 675) rotate(90) scale(1000 1000)">
<stop stop-color="#222222" stop-opacity="0.6"/>
<stop offset="1" stop-opacity="0.9"/>
</radialGradient>
<clipPath id="clip0_0_1">
<rect width="1080" height="1350" fill="white"/>
</clipPath>
</defs>
</svg>
`.trim();

/**
 * Template registry
 */
export const svgTemplates: Record<string, SVGTemplate> = {
  'monthly_reset_take_what_you_need': {
    id: 'monthly_reset_take_what_you_need',
    name: 'Monthly Reset - Take What You Need',
    description: 'Paper flyer with tear-off service strips',
    occasion: 'Monthly Reset - Service showcase campaign',
    svg: TAKE_WHAT_YOU_NEED_SVG,
    editableText: [
      {
        id: 't1-headline-1',
        label: 'Headline Line 1',
        defaultValue: 'take what',
        bind: 'header_text',
      },
      {
        id: 't1-headline-2',
        label: 'Headline Line 2',
        defaultValue: 'you need',
        bind: 'description_text',
      },
      {
        id: 't1-strip-1',
        label: 'Strip 1',
        defaultValue: 'GRAPHIC DESIGN',
        bind: 'strip_1',
      },
      {
        id: 't1-strip-2',
        label: 'Strip 2',
        defaultValue: 'COPYWRITING',
        bind: 'strip_2',
      },
      {
        id: 't1-strip-3',
        label: 'Strip 3',
        defaultValue: 'WEB DESIGN',
        bind: 'strip_3',
      },
      {
        id: 't1-strip-4',
        label: 'Strip 4',
        defaultValue: 'EMAIL MARKETING',
        bind: 'strip_4',
      },
      {
        id: 't1-strip-5',
        label: 'Strip 5 (Torn)',
        defaultValue: 'BRANDING',
        bind: 'strip_5',
      },
      {
        id: 't1-strip-6',
        label: 'Strip 6',
        defaultValue: 'CONTENT CREATION',
        bind: 'strip_6',
      },
      {
        id: 't1-strip-7',
        label: 'Strip 7',
        defaultValue: 'LOGO SUITE',
        bind: 'strip_7',
      },
      {
        id: 't1-strip-8',
        label: 'Strip 8',
        defaultValue: 'MARKETING',
        bind: 'strip_8',
      },
    ],
    editableImages: [],
    colorVariables: [
      { variable: '--primary', bind: 'cta_bg_color', fallback: '#EA2B45' },
      { variable: '--secondary', bind: 'none', fallback: '#FFEEF2' },
      { variable: '--text-color', bind: 'none', fallback: '#D9384E' },
    ],
  },

  'monthly_reset_running_on_fumes': {
    id: 'monthly_reset_running_on_fumes',
    name: 'Monthly Reset - Running On Fumes',
    description: 'Coffee cup with burnout messaging',
    occasion: 'Monthly Reset - Wellness/self-care campaign',
    svg: RUNNING_ON_FUMES_SVG,
    editableText: [
      {
        id: 't2-intro',
        label: 'Intro Text',
        defaultValue: "You've been ",
        bind: 'intro_text',
      },
      {
        id: 't2-headline-1',
        label: 'Headline Line 1',
        defaultValue: 'RUNNING ',
        bind: 'header_text',
      },
      {
        id: 't2-headline-2',
        label: 'Headline Line 2',
        defaultValue: 'ON FUMES? ',
        bind: 'description_text',
      },
      {
        id: 't2-cta',
        label: 'CTA Message',
        defaultValue: "IT'S TIME FOR A RESET. ",
        bind: 'cta_message',
      },
    ],
    editableImages: [],
    colorVariables: [
      { variable: '--primary', bind: 'cta_bg_color', fallback: '#EA2B45' },
      { variable: '--secondary', bind: 'none', fallback: '#FFEEF2' },
    ],
  },

  'monthly_reset_pick_your_vibe': {
    id: 'monthly_reset_pick_your_vibe',
    name: 'Monthly Reset - Pick Your Vibe',
    description: 'Split A/B design with image voting',
    occasion: 'Monthly Reset - Engagement/poll campaign',
    svg: PICK_YOUR_VIBE_SVG,
    editableText: [
      {
        id: 't3-headline-1',
        label: 'Headline Part 1',
        defaultValue: 'PICK YOUR',
        bind: 'header_text',
      },
      {
        id: 't3-headline-2',
        label: 'Headline Part 2',
        defaultValue: 'VIBE',
        bind: 'description_text',
      },
      {
        id: 't3-label-a',
        label: 'Option A Label',
        defaultValue: 'THE CLASSIC',
        bind: 'option_a_label',
      },
      {
        id: 't3-label-b',
        label: 'Option B Label',
        defaultValue: 'THE BOLD',
        bind: 'option_b_label',
      },
      {
        id: 't3-cta',
        label: 'CTA Text',
        defaultValue: 'VOTE IN THE COMMENTS 👇 ',
        bind: 'cta_message',
      },
    ],
    editableImages: [
      {
        id: 't3-image-a',
        label: 'Option A Image',
        bind: 'image_a_url',
      },
      {
        id: 't3-image-b',
        label: 'Option B Image',
        bind: 'image_b_url',
      },
    ],
    colorVariables: [
      { variable: '--primary', bind: 'cta_bg_color', fallback: '#EA2B45' },
      { variable: '--secondary', bind: 'none', fallback: '#FFEEF2' },
    ],
  },

  'monthly_reset_fresh_feeling': {
    id: 'monthly_reset_fresh_feeling',
    name: 'Monthly Reset - Fresh Feeling',
    description: 'Polaroid-style rotated photo with headline',
    occasion: 'Monthly Reset - Social proof campaign',
    svg: POLAROID_SVG,
    editableText: [
      {
        id: 't4-headline',
        label: 'Headline',
        defaultValue: 'FEELING ',
        bind: 'header_text',
      },
      {
        id: 't4-label',
        label: 'Photo Label',
        defaultValue: '✨ CLIENT LOVE ✨ ',
        bind: 'label_text',
      },
      {
        id: 't4-cta-1',
        label: 'CTA Line 1',
        defaultValue: 'LINK IN',
        bind: 'cta_line_1',
      },
      {
        id: 't4-cta-2',
        label: 'CTA Line 2',
        defaultValue: 'BIO TO',
        bind: 'cta_line_2',
      },
      {
        id: 't4-cta-3',
        label: 'CTA Line 3',
        defaultValue: 'BOOK',
        bind: 'cta_line_3',
      },
    ],
    editableImages: [
      {
        id: 't4-result-image',
        label: 'Client Result Photo',
        bind: 'result_image_url',
      },
    ],
    colorVariables: [
      { variable: '--primary', bind: 'cta_bg_color', fallback: '#EA2B45' },
      { variable: '--secondary', bind: 'none', fallback: '#FFEEF2' },
    ],
  },

  'monthly_reset_time_is_ticking': {
    id: 'monthly_reset_time_is_ticking',
    name: 'Monthly Reset - Time Is Ticking',
    description: 'Clock graphic with urgency messaging',
    occasion: 'Monthly Reset - Urgency/CTA campaign',
    svg: ALARM_CLOCK_SVG,
    editableText: [
      {
        id: 't5-headline-1',
        label: 'Headline Part 1',
        defaultValue: 'TIME IS ',
        bind: 'header_text',
      },
      {
        id: 't5-headline-2',
        label: 'Headline Part 2',
        defaultValue: 'TICKING ',
        bind: 'description_text',
      },
      {
        id: 't5-cta',
        label: 'CTA Button',
        defaultValue: 'BOOK NOW ',
        bind: 'cta_message',
      },
    ],
    editableImages: [],
    colorVariables: [
      { variable: '--primary', bind: 'cta_bg_color', fallback: '#EA2B45' },
      { variable: '--secondary', bind: 'none', fallback: '#FFEEF2' },
    ],
  },

  'last_call_availability_card': {
    id: 'last_call_availability_card',
    name: 'Last Call Availability Card',
    description: 'Availability schedule with urgency messaging',
    occasion: 'Monthly Reset - Availability showcase campaign',
    svg: LAST_CALL_AVAILABILITY_SVG,
    editableText: [
      {
        id: 't6-heading-main',
        label: 'Main Heading',
        defaultValue: 'LAST CALL ',
        bind: 'header_text',
      },
      {
        id: 't6-heading-sub',
        label: 'Sub Heading',
        defaultValue: 'For This Month ',
        bind: 'description_text',
      },
      {
        id: 't6-day-1',
        label: 'Day 1',
        defaultValue: 'THURSDAY',
        bind: 'schedule_day_1',
      },
      {
        id: 't6-avail-1',
        label: 'Availability 1',
        defaultValue: '2 SPOTS LEFT',
        bind: 'schedule_avail_1',
      },
      {
        id: 't6-day-2',
        label: 'Day 2',
        defaultValue: 'FRIDAY',
        bind: 'schedule_day_2',
      },
      {
        id: 't6-avail-2',
        label: 'Availability 2',
        defaultValue: 'BOOKED',
        bind: 'schedule_avail_2',
      },
      {
        id: 't6-day-3',
        label: 'Day 3',
        defaultValue: 'SATURDAY',
        bind: 'schedule_day_3',
      },
      {
        id: 't6-avail-3',
        label: 'Availability 3',
        defaultValue: '3 SPOTS LEFT',
        bind: 'schedule_avail_3',
      },
      {
        id: 't6-day-4',
        label: 'Day 4 (Optional)',
        defaultValue: 'SUNDAY',
        bind: 'schedule_day_4',
      },
      {
        id: 't6-avail-4',
        label: 'Availability 4 (Optional)',
        defaultValue: 'OPEN',
        bind: 'schedule_avail_4',
      },
      {
        id: 't6-cta',
        label: 'CTA Text',
        defaultValue: "Don't Wait!",
        bind: 'cta_message',
      },
    ],
    editableImages: [
      {
        id: 't6-profile-image',
        label: 'Profile Image',
        bind: 'background_image_url',
      },
    ],
    colorVariables: [
      { variable: '--primary', bind: 'cta_bg_color', fallback: '#EA2B45' },
      { variable: '--secondary', bind: 'none', fallback: '#FFEEF2' },
    ],
  },

  'airdrop_notification': {
    id: 'airdrop_notification',
    name: 'AirDrop Style Notification',
    description: 'Simple notification card with headline, subheadline, and image',
    occasion: 'Evergreen - Perfect for photo reveals, client showcases, or announcements',
    svg: AIRDROP_NOTIFICATION_SVG,
    editableText: [
      {
        id: 'airdrop-headline',
        label: 'Headline',
        defaultValue: 'AirDrop',
        bind: 'header_text',
      },
      {
        id: 'airdrop-subheadline',
        label: 'Subheadline',
        defaultValue: 'Nela would like to share a photo',
        bind: 'description_text',
      },
      {
        id: 'airdrop-ignore',
        label: 'Ignore Label',
        defaultValue: 'Ignore',
        bind: 'content_text',
      },
      {
        id: 'airdrop-accept',
        label: 'Accept Label',
        defaultValue: 'Accept',
        bind: 'cta_text',
      },
    ],
    editableImages: [
      {
        id: 'airdrop-main-image',
        label: 'Main Image',
        bind: 'background_image_url',
      },
    ],
    colorVariables: [
      { variable: '--primary', bind: 'cta_bg_color', fallback: '#FF3366' },
    ],
    defaultImageUrl: 'https://media.istockphoto.com/id/1473203340/photo/face-beauty-and-satisfaction-with-a-model-black-woman-in-studio-on-a-gray-background-to.jpg?s=612x612&w=0&k=20&c=vlAmvWIRkthdr9bzHCXLHknRWawyIklPwyVDFsk3aaA=',
    copyRules: {
      header_text: { exactWords: 3 },
      description_text: { maxChars: 60 },
      cta_text: { maxWords: 2 },
    },
    imageRules: {
      style: "AirDrop-style reveal, clean, modern, premium",
      subject: "beauty result relevant to the industry",
      avoid: ["text", "logos", "watermarks"]
    },
  },
  'feed_promo_feature': {
    id: 'feed_promo_feature',
    name: 'Promo Feature',
    description: 'Promotional feature with hero image, headline, subheading, CTA, optional logo and fineprint',
    svg: LAYOUT_FEATURE_SVG,
    editableText: [
      {
        id: 'headline1',
        label: 'Headline Line 1',
        defaultValue: 'NEW CLIENT',
        bind: 'header_text',
      },
      {
        id: 'headline2',
        label: 'Headline Line 2',
        defaultValue: 'ENERGY',
        bind: 'description_text',
      },
      {
        id: 'subheading1',
        label: 'Subheading',
        defaultValue: '20% OFF YOUR FIRST VISIT',
        bind: 'content_text',
      },
      {
        id: 'cta1',
        label: 'CTA',
        defaultValue: 'BOOK NOW',
        bind: 'cta_text',
      },
    ],
    editableImages: [
      {
        id: 'image_main',
        label: 'Background Image',
        bind: 'background_image_url',
      },
    ],
    colorVariables: [],
    copyRules: {
      header_text: { maxChars: 17, maxLines: 2 },
      content_text: { maxChars: 27, maxLines: 1 },
      cta_text: { maxChars: 9, maxLines: 1 },
    },
  },
  'feed_photo_stack_3': {
    id: 'feed_photo_stack_3',
    name: 'Photo Showcase',
    description: 'Full-bleed photo with labels and handle',
    svg: LAYOUT_PHOTO_SHOWCASE_SVG,
    editableText: [
      {
        id: 'label1',
        label: 'Label',
        defaultValue: 'label1',
        bind: 'header_text',
      },
      {
        id: 'label2',
        label: 'Sub Label',
        defaultValue: 'label2',
        bind: 'description_text',
      },
      {
        id: 'handle',
        label: 'Handle',
        defaultValue: 'handle',
        bind: 'content_text',
      },
    ],
    editableImages: [
      {
        id: 'image_main',
        label: 'Main Image',
        bind: 'background_image_url',
      },
    ],
    colorVariables: [],
    copyRules: {
      header_text: { maxChars: 18, maxLines: 1 },
      description_text: { maxChars: 22, maxLines: 1 },
      content_text: { maxChars: 16, maxLines: 1 },
    },
  },
  'feed_grid3_collage_editorial': {
    id: 'feed_grid3_collage_editorial',
    name: 'Nail Art Focus',
    description: 'Large photo with editorial headline and CTA',
    svg: LAYOUT_NAIL_ART_FOCUS_SVG,
    editableText: [
      {
        id: 'headline1',
        label: 'Headline Line 1',
        defaultValue: 'headline1',
        bind: 'header_text',
      },
      {
        id: 'headline2',
        label: 'Headline Line 2',
        defaultValue: 'second line text',
        bind: 'description_text',
      },
      {
        id: 'primary1',
        label: 'Body Line',
        defaultValue: 'primary1 description goes',
        bind: 'content_text',
      },
      {
        id: 'cta1',
        label: 'CTA',
        defaultValue: 'cta1',
        bind: 'cta_text',
      },
    ],
    editableImages: [
      {
        id: 'image_main',
        label: 'Main Image',
        bind: 'background_image_url',
      },
    ],
    colorVariables: [],
    copyRules: {
      header_text: { maxChars: 26, maxLines: 2 },
      description_text: { maxChars: 26, maxLines: 1 },
      content_text: { maxChars: 45, maxLines: 2 },
      cta_text: { maxChars: 14, maxLines: 1 },
    },
  },
  'feed_grid2_collage': {
    id: 'feed_grid2_collage',
    name: 'Layout List',
    description: 'Menu-style list with optional image block',
    svg: LAYOUT_LIST_SVG,
    editableText: [
      {
        id: 'headline1',
        label: 'Headline',
        defaultValue: 'our menu',
        bind: 'header_text',
      },
      {
        id: 'list1',
        label: 'List Item 1',
        defaultValue: 'BIAB OVERLAY',
        bind: 'description_text',
      },
      {
        id: 'list2',
        label: 'List Item 2',
        defaultValue: 'GEL POLISH MANICURE',
        bind: 'content_text',
      },
    ],
    editableImages: [
      {
        id: 'image_main',
        label: 'Accent Image',
        bind: 'background_image_url',
      },
    ],
    colorVariables: [],
    copyRules: {
      header_text: { maxChars: 8, maxLines: 1 },
      description_text: { maxChars: 31, maxLines: 1 },
      content_text: { maxChars: 31, maxLines: 1 },
    },
  },
  'feed_review_overlay': {
    id: 'feed_review_overlay',
    name: 'Review Photo',
    description: 'Photo background with review card',
    svg: LAYOUT_REVIEW_PHOTO_SVG,
    editableText: [
      {
        id: 'headline1',
        label: 'Headline',
        defaultValue: 'HEADLINE1',
        bind: 'header_text',
      },
      {
        id: 'review1',
        label: 'Review Line 1',
        defaultValue: '"review1 (110c/4l) this is a stunning',
        bind: 'description_text',
      },
      {
        id: 'name1',
        label: 'Reviewer Name',
        defaultValue: 'name1',
        bind: 'content_text',
      },
    ],
    editableImages: [
      {
        id: 'image_main',
        label: 'Background Image',
        bind: 'background_image_url',
      },
    ],
    colorVariables: [],
    copyRules: {
      header_text: { maxChars: 18, maxLines: 1 },
      description_text: { maxChars: 110, maxLines: 4 },
      content_text: { maxChars: 18, maxLines: 1 },
    },
  },
  'feed_before_after_split': {
    id: 'feed_before_after_split',
    name: 'Service Breakdown Split',
    description: 'Side-by-side service breakdown with optional tags and bullets',
    svg: LAYOUT_BEFORE_AFTER_SVG,
    editableText: [
      {
        id: 'headline1',
        label: 'Headline',
        defaultValue: 'headline1',
        bind: 'header_text',
      },
      {
        id: 'cta1',
        label: 'CTA',
        defaultValue: 'cta1',
        bind: 'cta_text',
      },
    ],
    editableImages: [
      {
        id: 'image_1',
        label: 'Before Image',
        bind: 'background_image_url',
      },
      {
        id: 'image_2',
        label: 'After Image',
        bind: 'background_image_url',
      },
    ],
    colorVariables: [],
    copyRules: {
      header_text: { maxChars: 22, maxLines: 1 },
      cta_text: { maxChars: 14, maxLines: 1 },
    },
  },
  'feed_photo_spotlight_minimal': {
    id: 'feed_photo_spotlight_minimal',
    name: 'Announcement',
    description: 'Announcement header with schedule and CTA',
    svg: LAYOUT_ANNOUNCEMENT_SVG,
    editableText: [
      {
        id: 'badge1',
        label: 'Badge',
        defaultValue: 'badge1',
        bind: 'content_text',
      },
      {
        id: 'headline1',
        label: 'Headline Line 1',
        defaultValue: 'headline1',
        bind: 'header_text',
      },
      {
        id: 'headline2',
        label: 'Headline Line 2',
        defaultValue: 'announcement',
        bind: 'description_text',
      },
      {
        id: 'cta1',
        label: 'CTA',
        defaultValue: 'cta1',
        bind: 'cta_text',
      },
    ],
    editableImages: [],
    colorVariables: [],
    copyRules: {
      header_text: { maxChars: 22, maxLines: 2 },
      description_text: { maxChars: 22, maxLines: 1 },
      content_text: { maxChars: 12, maxLines: 1 },
      cta_text: { maxChars: 14, maxLines: 1 },
    },
  },
  'layout_story_photo': {
    id: 'layout_story_photo',
    name: 'Story Photo',
    description: 'Story photo with labels and CTA',
    svg: LAYOUT_STORY_PHOTO_SVG,
    editableText: [
      {
        id: 'headline1',
        label: 'Label',
        defaultValue: 'label1',
        bind: 'header_text',
      },
      {
        id: 'subheading1',
        label: 'Sub Label',
        defaultValue: 'label2',
        bind: 'description_text',
      },
      {
        id: 'cta1',
        label: 'CTA',
        defaultValue: 'cta1',
        bind: 'cta_text',
      },
      {
        id: 'handle',
        label: 'Handle',
        defaultValue: 'handle',
        bind: 'content_text',
      },
    ],
    editableImages: [
      {
        id: 'image_main',
        label: 'Background Image',
        bind: 'background_image_url',
      },
    ],
    colorVariables: [],
    copyRules: {
      header_text: { maxChars: 18, maxLines: 1 },
      description_text: { maxChars: 22, maxLines: 1 },
      content_text: { maxChars: 16, maxLines: 1 },
      cta_text: { maxChars: 16, maxLines: 1 },
    },
  },
  'layout_story_availability': {
    id: 'layout_story_availability',
    name: 'Story Availability',
    description: 'Story availability with headline and slots',
    svg: LAYOUT_STORY_AVAILABILITY_SVG,
    editableText: [
      {
        id: 'headline1',
        label: 'Headline Line 1',
        defaultValue: 'AVAILABLE',
        bind: 'header_text',
      },
      {
        id: 'headline2',
        label: 'Headline Line 2',
        defaultValue: 'SLOTS',
        bind: 'description_text',
      },
      {
        id: 'cta1',
        label: 'CTA',
        defaultValue: 'cta1',
        bind: 'cta_text',
      },
      {
        id: 'handle',
        label: 'Handle',
        defaultValue: 'handle',
        bind: 'content_text',
      },
    ],
    editableImages: [],
    colorVariables: [],
    copyRules: {
      header_text: { maxChars: 22, maxLines: 2 },
      content_text: { maxChars: 16, maxLines: 1 },
      cta_text: { maxChars: 16, maxLines: 1 },
    },
  },
  'layout_story_urgency': {
    id: 'layout_story_urgency',
    name: 'Story Urgency',
    description: 'Story urgency with headline and CTA',
    svg: LAYOUT_STORY_URGENCY_SVG,
    editableText: [
      {
        id: 'headline1',
        label: 'Headline Line 1',
        defaultValue: 'new',
        bind: 'header_text',
      },
      {
        id: 'headline2',
        label: 'Headline Line 2',
        defaultValue: 'vibes',
        bind: 'description_text',
      },
      {
        id: 'subheading1',
        label: 'Subheading',
        defaultValue: '20% OFF',
        bind: 'content_text',
      },
      {
        id: 'cta1',
        label: 'CTA',
        defaultValue: 'tap to book',
        bind: 'cta_text',
      },
    ],
    editableImages: [],
    colorVariables: [],
    copyRules: {
      header_text: { maxChars: 9, maxLines: 2 },
      description_text: { maxChars: 9, maxLines: 1 },
      content_text: { maxChars: 12, maxLines: 1 },
      cta_text: { maxChars: 11, maxLines: 1 },
    },
  },
  'feed_booking_nudge_sticker_corner': {
    id: 'feed_booking_nudge_sticker_corner',
    name: 'Urgency',
    description: 'Urgency message with CTA button',
    svg: LAYOUT_URGENCY_SVG,
    editableText: [
      {
        id: 'badge1',
        label: 'Badge',
        defaultValue: 'ENDING SOON',
        bind: 'content_text',
      },
      {
        id: 'headline1',
        label: 'Headline Line 1',
        defaultValue: 'final',
        bind: 'header_text',
      },
      {
        id: 'headline2',
        label: 'Headline Line 2',
        defaultValue: 'call',
        bind: 'description_text',
      },
      {
        id: 'cta1',
        label: 'CTA',
        defaultValue: 'CLAIM SPOT',
        bind: 'cta_text',
      },
    ],
    editableImages: [],
    colorVariables: [],
    copyRules: {
      header_text: { maxChars: 10, maxLines: 2 },
      description_text: { maxChars: 10, maxLines: 1 },
      content_text: { maxChars: 40, maxLines: 1 },
      cta_text: { maxChars: 22, maxLines: 1 },
    },
  },
};

/**
 * Get SVG template by ID
 */
export function getSVGTemplate(templateId: string): SVGTemplate | null {
  return svgTemplates[templateId] || null;
}

/**
 * Get all SVG templates
 */
export function getAllSVGTemplates(): SVGTemplate[] {
  return Object.values(svgTemplates);
}
