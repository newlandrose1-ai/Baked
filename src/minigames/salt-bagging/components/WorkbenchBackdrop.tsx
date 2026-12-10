export function WorkbenchBackdrop() {
  return (
    <>
    <svg
      className="salt-bagging-backdrop salt-bagging-backdrop--wide"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="salt-wood-base" x1="0" y1="0" x2="0.92" y2="1">
          <stop offset="0" stopColor="#382519" />
          <stop offset="0.46" stopColor="#201510" />
          <stop offset="1" stopColor="#120e0c" />
        </linearGradient>
        <linearGradient id="salt-wood-grain" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9a6540" stopOpacity="0" />
          <stop offset="0.34" stopColor="#ad7347" stopOpacity="0.26" />
          <stop offset="0.68" stopColor="#70472e" stopOpacity="0.15" />
          <stop offset="1" stopColor="#9a6540" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="salt-lamp-pool" cx="50%" cy="28%" r="70%">
          <stop offset="0" stopColor="#d8954c" stopOpacity="0.24" />
          <stop offset="0.55" stopColor="#ab6b35" stopOpacity="0.08" />
          <stop offset="1" stopColor="#8e592d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="salt-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a8c8ad" stopOpacity="0.13" />
          <stop offset="0.5" stopColor="#3c6955" stopOpacity="0.2" />
          <stop offset="1" stopColor="#9ebca4" stopOpacity="0.07" />
        </linearGradient>
        <linearGradient id="salt-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#95938a" stopOpacity="0.36" />
          <stop offset="0.5" stopColor="#454a49" stopOpacity="0.24" />
          <stop offset="1" stopColor="#171918" stopOpacity="0.42" />
        </linearGradient>
        <linearGradient id="salt-paper" x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#cbbd9f" stopOpacity="0.2" />
          <stop offset="1" stopColor="#6b5a45" stopOpacity="0.12" />
        </linearGradient>
        <radialGradient id="salt-vignette" cx="50%" cy="46%" r="72%">
          <stop offset="0.32" stopColor="#080706" stopOpacity="0" />
          <stop offset="1" stopColor="#080706" stopOpacity="0.7" />
        </radialGradient>
        <pattern id="salt-wood-lines" width="310" height="142" patternUnits="userSpaceOnUse">
          <path d="M-30 26 C38 15 86 34 160 24 S260 28 338 13" fill="none" stroke="url(#salt-wood-grain)" strokeWidth="2" />
          <path d="M-18 71 C46 83 98 61 170 74 S265 77 334 62" fill="none" stroke="#bb8050" strokeOpacity="0.08" strokeWidth="1" />
          <path d="M20 116 C74 106 112 126 194 111 S264 116 321 104" fill="none" stroke="#0a0807" strokeOpacity="0.38" strokeWidth="5" />
          <path d="M-10 132 C60 125 96 139 174 130 S268 135 320 123" fill="none" stroke="#c18b5c" strokeOpacity="0.06" strokeWidth="1" />
        </pattern>
        <filter id="salt-glass-blur" x="-25%" y="-20%" width="150%" height="140%">
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
        <filter id="salt-prop-shadow" x="-30%" y="-30%" width="160%" height="180%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="12" />
          <feOffset dy="12" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.42" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect width="1440" height="900" fill="url(#salt-wood-base)" />
      <rect width="1440" height="900" fill="url(#salt-wood-lines)" opacity="0.72" />
      <rect width="1440" height="900" fill="url(#salt-lamp-pool)" />
      <path d="M0 168 C305 158 536 176 781 165 S1190 157 1440 171" fill="none" stroke="#080706" strokeOpacity="0.4" strokeWidth="11" />
      <path d="M0 172 C305 162 536 180 781 169 S1190 161 1440 175" fill="none" stroke="#b27b4e" strokeOpacity="0.13" strokeWidth="2" />
      <path d="M0 788 C360 774 890 804 1440 780" fill="none" stroke="#090706" strokeOpacity="0.46" strokeWidth="18" />

      <g opacity="0.75" filter="url(#salt-prop-shadow)" transform="translate(110 230) rotate(-4 120 170)">
        <ellipse cx="126" cy="350" rx="124" ry="24" fill="#090807" fillOpacity="0.44" />
        <path d="M91 16 H154 V87 L231 250 Q244 277 215 284 H31 Q2 278 16 250 L91 87 Z" fill="url(#salt-glass)" stroke="#9fb8a4" strokeOpacity="0.44" strokeWidth="4" />
        <path d="M77 15 H168 V31 H77 Z" fill="#869888" fillOpacity="0.2" stroke="#c2d2c2" strokeOpacity="0.48" strokeWidth="3" />
        <path d="M35 229 Q118 209 211 228 L232 263 Q238 277 215 281 H30 Q8 277 17 258 Z" fill="#60715c" fillOpacity="0.2" />
        <path d="M83 57 H160 M69 104 H82 M69 126 H88 M69 148 H82 M69 170 H88" fill="none" stroke="#d5decf" strokeOpacity="0.34" strokeWidth="3" />
        <path d="M105 40 L105 89 L45 221" fill="none" stroke="#eff1dc" strokeOpacity="0.22" strokeWidth="5" />
        <path d="M161 96 L220 231" fill="none" stroke="#e2e9d9" strokeOpacity="0.16" strokeWidth="4" />
      </g>

      <g opacity="0.62" filter="url(#salt-prop-shadow)" transform="translate(1155 204) rotate(5 95 160)">
        <ellipse cx="94" cy="354" rx="118" ry="21" fill="#090807" fillOpacity="0.42" />
        <path d="M58 15 H132 V51 H119 V123 L185 247 Q204 279 173 285 H10 Q-20 279 -2 247 L64 123 V51 H58 Z" fill="url(#salt-glass)" stroke="#b3c3b0" strokeOpacity="0.4" strokeWidth="4" />
        <path d="M15 241 Q86 220 179 241 L195 266 Q200 282 173 284 H9 Q-12 282 -2 261 Z" fill="#63775f" fillOpacity="0.22" />
        <path d="M50 18 H142 V31 H50 Z" fill="#b9c9b4" fillOpacity="0.16" stroke="#d2ddce" strokeOpacity="0.4" strokeWidth="3" />
        <path d="M45 78 H58 M45 98 H66 M45 118 H58 M45 138 H66 M45 158 H58" fill="none" stroke="#d8e0d3" strokeOpacity="0.3" strokeWidth="3" />
        <path d="M81 41 L82 120 L25 230" fill="none" stroke="#f0f1dc" strokeOpacity="0.22" strokeWidth="5" />
        <path d="M137 130 L183 234" fill="none" stroke="#e1e8d9" strokeOpacity="0.15" strokeWidth="4" />
      </g>

      <g opacity="0.34" transform="translate(922 115) rotate(-7 130 95)">
        <rect x="0" y="0" width="273" height="188" rx="9" fill="url(#salt-paper)" stroke="#dbc8a8" strokeOpacity="0.28" strokeWidth="3" />
        <path d="M24 36 H245 M24 66 H198 M24 96 H232 M24 126 H180 M24 156 H216" fill="none" stroke="#e3d3b8" strokeOpacity="0.22" strokeWidth="3" />
        <path d="M223 0 L273 47 H223 Z" fill="#201812" fillOpacity="0.34" />
      </g>

      <g opacity="0.45" transform="translate(306 172) rotate(7 78 92)">
        <rect x="0" y="0" width="165" height="196" rx="7" fill="url(#salt-metal)" stroke="#9a8d79" strokeOpacity="0.2" strokeWidth="3" />
        <rect x="12" y="15" width="141" height="166" rx="3" fill="#171715" fillOpacity="0.24" stroke="#131311" strokeOpacity="0.48" strokeWidth="4" />
        <circle cx="20" cy="25" r="5" fill="#c3965c" fillOpacity="0.52" />
        <circle cx="145" cy="25" r="5" fill="#c3965c" fillOpacity="0.45" />
        <circle cx="20" cy="171" r="5" fill="#c3965c" fillOpacity="0.38" />
        <circle cx="145" cy="171" r="5" fill="#c3965c" fillOpacity="0.38" />
      </g>

      <g opacity="0.2" filter="url(#salt-glass-blur)">
        <ellipse cx="720" cy="85" rx="390" ry="110" fill="#e7a653" />
      </g>
      <rect width="1440" height="900" fill="url(#salt-vignette)" />
    </svg>
    <svg
      className="salt-bagging-backdrop salt-bagging-backdrop--phone"
      viewBox="0 0 390 844"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="salt-phone-wood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#38261a" />
          <stop offset="0.5" stopColor="#1f1510" />
          <stop offset="1" stopColor="#100d0b" />
        </linearGradient>
        <radialGradient id="salt-phone-lamp" cx="50%" cy="12%" r="76%">
          <stop offset="0" stopColor="#d38d45" stopOpacity="0.25" />
          <stop offset="0.55" stopColor="#9b6133" stopOpacity="0.08" />
          <stop offset="1" stopColor="#6b482b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="salt-phone-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#abc7ad" stopOpacity="0.17" />
          <stop offset="0.55" stopColor="#426957" stopOpacity="0.19" />
          <stop offset="1" stopColor="#9cbba2" stopOpacity="0.08" />
        </linearGradient>
        <pattern id="salt-phone-grain" width="190" height="118" patternUnits="userSpaceOnUse">
          <path d="M-20 24 C35 13 85 32 207 18 M-15 71 C54 82 102 62 204 70 M-5 104 C49 96 104 112 207 101" fill="none" stroke="#9b6b48" strokeOpacity="0.13" strokeWidth="2" />
        </pattern>
      </defs>
      <rect width="390" height="844" fill="url(#salt-phone-wood)" />
      <rect width="390" height="844" fill="url(#salt-phone-grain)" />
      <rect width="390" height="844" fill="url(#salt-phone-lamp)" />
      <path d="M0 154 C100 147 258 160 390 151 M0 700 C132 710 267 692 390 704" fill="none" stroke="#080706" strokeOpacity="0.34" strokeWidth="10" />
      <g opacity="0.46" transform="translate(8 206) rotate(-5 48 100)">
        <ellipse cx="54" cy="190" rx="47" ry="10" fill="#090807" fillOpacity="0.45" />
        <path d="M35 6 H65 V54 L92 139 Q99 157 80 160 H10 Q-7 157 0 140 L34 54 Z" fill="url(#salt-phone-glass)" stroke="#adbea9" strokeOpacity="0.52" strokeWidth="2.5" />
        <path d="M29 6 H71 V14 H29 Z" fill="#9bb19c" fillOpacity="0.18" stroke="#d5ddce" strokeOpacity="0.48" strokeWidth="2" />
        <path d="M4 128 Q45 117 87 129 L95 147 Q97 158 80 160 H10 Q-5 158 0 145 Z" fill="#63775f" fillOpacity="0.22" />
        <path d="M28 39 H39 M28 52 H43 M28 65 H39 M28 78 H43" fill="none" stroke="#d5decf" strokeOpacity="0.3" strokeWidth="2" />
        <path d="M40 19 L40 54 L12 120" fill="none" stroke="#eff1dc" strokeOpacity="0.26" strokeWidth="3" />
      </g>
      <g opacity="0.43" transform="translate(280 190) rotate(4 46 102)">
        <ellipse cx="45" cy="194" rx="50" ry="10" fill="#090807" fillOpacity="0.4" />
        <path d="M29 5 H61 V32 H56 V74 L87 137 Q99 159 78 163 H10 Q-10 159 1 138 L34 74 V32 H29 Z" fill="url(#salt-phone-glass)" stroke="#b4c4af" strokeOpacity="0.48" strokeWidth="2.5" />
        <path d="M4 132 Q44 120 83 133 L91 149 Q93 161 78 163 H10 Q-7 161 0 146 Z" fill="#60765c" fillOpacity="0.22" />
        <path d="M22 7 H68 V15 H22 Z" fill="#b9c9b4" fillOpacity="0.16" stroke="#d2ddce" strokeOpacity="0.44" strokeWidth="2" />
        <path d="M23 49 H32 M23 63 H36 M23 77 H32 M23 91 H36" fill="none" stroke="#d8e0d3" strokeOpacity="0.29" strokeWidth="2" />
        <path d="M47 22 L47 74 L17 128" fill="none" stroke="#f0f1dc" strokeOpacity="0.24" strokeWidth="3" />
      </g>
      <g opacity="0.2" transform="translate(125 286) rotate(-6 70 48)">
        <rect x="0" y="0" width="140" height="96" rx="4" fill="#baaa8c" fillOpacity="0.17" stroke="#d4c2a1" strokeOpacity="0.2" strokeWidth="2" />
        <path d="M14 22 H124 M14 40 H106 M14 58 H120 M14 76 H94" fill="none" stroke="#dfd0b5" strokeOpacity="0.18" strokeWidth="2" />
      </g>
      <rect width="390" height="844" fill="#070605" fillOpacity="0.26" />
    </svg>
    </>
  );
}
