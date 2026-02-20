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
    header_text?: { exactWords?: number; maxWords?: number; maxChars?: number };
    description_text?: { exactWords?: number; maxWords?: number; maxChars?: number };
    cta_text?: { exactWords?: number; maxWords?: number; maxChars?: number };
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
