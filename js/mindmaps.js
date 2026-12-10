/* AEDPM Group-B Exam Preparation App - Topic-Scoped Mind Maps & Design Flows (All 47 Syllabus Topics) */

(function () {
  'use strict';

  function escSvg(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function wrapLines(text, maxChars) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';
    for (const w of words) {
      if (!current) {
        current = w;
      } else if ((current + ' ' + w).length <= maxChars) {
        current += ' ' + w;
      } else {
        lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
  }

  function createMindMapSvg(cfg) {
    const W = 920;
    const branches = cfg.branches || [];
    const mid = Math.ceil(branches.length / 2);
    const leftBranches = branches.slice(0, mid);
    const rightBranches = branches.slice(mid);

    const cardW = 285;
    const leftX = 20;
    const rightX = W - 20 - cardW;
    const centerW = 220;
    const centerX = (W - centerW) / 2;

    function measureCard(b) {
      const titleLines = wrapLines(b.title, 28);
      const itemLines = [];
      (b.items || []).forEach(it => {
        const wrapped = wrapLines(it, 34);
        wrapped.forEach((ln, idx) => itemLines.push((idx === 0 ? '• ' : '  ') + ln));
      });
      const headerH = 14 + titleLines.length * 16;
      const bodyH = 12 + itemLines.length * 15;
      return {
        branch: b,
        titleLines,
        itemLines,
        headerH,
        height: Math.max(96, headerH + bodyH + 8)
      };
    }

    const leftMeasured = leftBranches.map(measureCard);
    const rightMeasured = rightBranches.map(measureCard);

    function layoutColumn(cards, minTop) {
      const gap = 18;
      const totalH = cards.reduce((s, c) => s + c.height, 0) + Math.max(0, cards.length - 1) * gap;
      return { cards, totalH, gap, startY: minTop };
    }

    const leftCol = layoutColumn(leftMeasured, 62);
    const rightCol = layoutColumn(rightMeasured, 62);
    const H = Math.max(460, leftCol.totalH + 88, rightCol.totalH + 88);

    const centerTitleLines = wrapLines(cfg.centerTitle, 20);
    const centerSubLines = wrapLines(cfg.centerSub || '', 26);
    const centerH = Math.max(106, 26 + centerTitleLines.length * 18 + centerSubLines.length * 14);
    const centerY = Math.round((H - centerH) / 2);
    const centerMidY = centerY + centerH / 2;

    function renderSide(col, x, isLeft) {
      let y = Math.round((H - col.totalH) / 2) + 14;
      let svg = '';
      col.cards.forEach(c => {
        const cardMidY = y + c.height / 2;
        const startX = isLeft ? centerX : centerX + centerW;
        const endX = isLeft ? x + cardW : x;
        const ctrlOffset = isLeft ? -48 : 48;
        const color = c.branch.color || '#38bdf8';

        svg += `<path d="M ${startX} ${centerMidY} C ${startX + ctrlOffset} ${centerMidY}, ${endX - ctrlOffset} ${cardMidY}, ${endX} ${cardMidY}" fill="none" stroke="${color}" stroke-width="2.2" stroke-opacity="0.75"/>`;
        svg += `<circle cx="${endX}" cy="${cardMidY}" r="4" fill="${color}"/>`;

        svg += `<g transform="translate(${x}, ${y})">`;
        svg += `<rect x="0" y="0" width="${cardW}" height="${c.height}" rx="8" fill="#1e293b" stroke="${color}" stroke-width="1.5"/>`;
        svg += `<rect x="0" y="0" width="${cardW}" height="${c.headerH}" rx="8" fill="${color}" fill-opacity="0.22"/>`;
        c.titleLines.forEach((ln, idx) => {
          svg += `<text x="12" y="${20 + idx * 16}" fill="#f8fafc" font-family="sans-serif" font-size="12.5" font-weight="bold">${escSvg(ln)}</text>`;
        });
        c.itemLines.forEach((ln, idx) => {
          svg += `<text x="12" y="${c.headerH + 17 + idx * 15}" fill="#cbd5e1" font-family="sans-serif" font-size="11">${escSvg(ln)}</text>`;
        });
        svg += `</g>`;

        y += c.height + col.gap;
      });
      return svg;
    }

    const accent = cfg.accent || '#38bdf8';
    let out = `<svg viewBox="0 0 ${W} ${H}" class="flow-svg" xmlns="http://www.w3.org/2000/svg">`;
    out += `<rect width="${W}" height="${H}" fill="#0f172a" rx="12"/>`;
    out += `<text x="${W / 2}" y="28" fill="${accent}" font-family="sans-serif" font-size="15" font-weight="bold" text-anchor="middle">${escSvg(cfg.header || 'SYLLABUS MIND MAP')}</text>`;

    out += renderSide(leftCol, leftX, true);
    out += renderSide(rightCol, rightX, false);

    out += `<g transform="translate(${centerX}, ${centerY})">`;
    out += `<rect x="0" y="0" width="${centerW}" height="${centerH}" rx="14" fill="#1e293b" stroke="${accent}" stroke-width="2.5"/>`;
    out += `<rect x="0" y="0" width="${centerW}" height="${centerH}" rx="14" fill="${accent}" fill-opacity="0.14"/>`;
    centerTitleLines.forEach((ln, idx) => {
      out += `<text x="${centerW / 2}" y="${28 + idx * 18}" fill="#ffffff" font-family="sans-serif" font-size="13.5" font-weight="bold" text-anchor="middle">${escSvg(ln)}</text>`;
    });
    const subStart = 32 + centerTitleLines.length * 18;
    centerSubLines.forEach((ln, idx) => {
      out += `<text x="${centerW / 2}" y="${subStart + idx * 14}" fill="#94a3b8" font-family="sans-serif" font-size="10.5" text-anchor="middle">${escSvg(ln)}</text>`;
    });
    out += `</g></svg>`;
    return out;
  }

  function createProcessFlowSvg(cfg) {
    const W = 920;
    const steps = cfg.steps || [];
    const accent = cfg.accent || '#10b981';
    const perRow = steps.length <= 4 ? steps.length : 3;
    const rows = [];
    for (let i = 0; i < steps.length; i += perRow) {
      rows.push(steps.slice(i, i + perRow));
    }

    const gapX = 28;
    const marginX = 28;
    const cardW = Math.floor((W - marginX * 2 - gapX * (perRow - 1)) / perRow);
    const maxChars = Math.max(20, Math.floor((cardW - 22) / 6.3));

    const rowHeights = rows.map(row => {
      let maxH = 128;
      row.forEach(s => {
        const tLines = wrapLines(s.title, maxChars - 2);
        const bodyLines = [];
        (s.lines || []).forEach(l => wrapLines(l, maxChars).forEach(wl => bodyLines.push(wl)));
        const h = 44 + tLines.length * 15 + bodyLines.length * 14 + 12;
        if (h > maxH) maxH = h;
      });
      return maxH;
    });

    const rowGap = 36;
    const topPad = 66;
    const footerH = cfg.footer ? 52 : 20;
    const H = topPad + rowHeights.reduce((a, b) => a + b, 0) + Math.max(0, rows.length - 1) * rowGap + footerH + 16;

    let out = `<svg viewBox="0 0 ${W} ${H}" class="flow-svg" xmlns="http://www.w3.org/2000/svg">`;
    out += `<rect width="${W}" height="${H}" fill="#0f172a" rx="12"/>`;
    out += `<text x="${W / 2}" y="28" fill="${accent}" font-family="sans-serif" font-size="15" font-weight="bold" text-anchor="middle">${escSvg(cfg.title)}</text>`;
    if (cfg.subtitle) {
      out += `<text x="${W / 2}" y="47" fill="#94a3b8" font-family="sans-serif" font-size="11.5" text-anchor="middle">${escSvg(cfg.subtitle)}</text>`;
    }

    let curY = topPad;
    let stepNum = 1;
    rows.forEach((row, rIdx) => {
      const rH = rowHeights[rIdx];
      const rowTotalW = row.length * cardW + (row.length - 1) * gapX;
      const startX = Math.round((W - rowTotalW) / 2);

      row.forEach((s, cIdx) => {
        const x = startX + cIdx * (cardW + gapX);
        const color = s.color || accent;
        const tLines = wrapLines(s.title, maxChars - 2);
        const bodyLines = [];
        (s.lines || []).forEach(l => wrapLines(l, maxChars).forEach((wl, wi) => bodyLines.push((wi === 0 ? '• ' : '  ') + wl)));

        out += `<g transform="translate(${x}, ${curY})">`;
        out += `<rect x="0" y="0" width="${cardW}" height="${rH}" rx="8" fill="#1e293b" stroke="${color}" stroke-width="1.6"/>`;
        out += `<rect x="0" y="0" width="${cardW}" height="24" rx="8" fill="${color}" fill-opacity="0.25"/>`;
        out += `<text x="10" y="16" fill="${color}" font-family="sans-serif" font-size="10.5" font-weight="bold">${escSvg(s.stage || ('STAGE ' + stepNum))}</text>`;
        tLines.forEach((ln, idx) => {
          out += `<text x="10" y="${40 + idx * 15}" fill="#ffffff" font-family="sans-serif" font-size="12.5" font-weight="bold">${escSvg(ln)}</text>`;
        });
        const bodyStart = 44 + tLines.length * 15;
        bodyLines.forEach((ln, idx) => {
          out += `<text x="10" y="${bodyStart + idx * 14}" fill="#cbd5e1" font-family="sans-serif" font-size="10.8">${escSvg(ln)}</text>`;
        });
        out += `</g>`;

        if (cIdx < row.length - 1) {
          const ax1 = x + cardW + 4;
          const ax2 = x + cardW + gapX - 6;
          const ay = curY + rH / 2;
          out += `<line x1="${ax1}" y1="${ay}" x2="${ax2}" y2="${ay}" stroke="${accent}" stroke-width="2.2"/>`;
          out += `<polygon points="${ax2},${ay - 5} ${ax2 + 6},${ay} ${ax2},${ay + 5}" fill="${accent}"/>`;
        }
        stepNum++;
      });

      if (rIdx < rows.length - 1) {
        const arrowY1 = curY + rH + 4;
        const arrowY2 = curY + rH + rowGap - 6;
        out += `<line x1="${W / 2}" y1="${arrowY1}" x2="${W / 2}" y2="${arrowY2}" stroke="${accent}" stroke-width="2" stroke-dasharray="4 3"/>`;
        out += `<polygon points="${W / 2 - 5},${arrowY2} ${W / 2 + 5},${arrowY2} ${W / 2},${arrowY2 + 6}" fill="${accent}"/>`;
      }
      curY += rH + rowGap;
    });

    if (cfg.footer) {
      const fy = H - 46;
      out += `<rect x="28" y="${fy}" width="${W - 56}" height="32" rx="6" fill="#1e293b" stroke="#334155"/>`;
      out += `<text x="${W / 2}" y="${fy + 20}" fill="#e2e8f0" font-family="sans-serif" font-size="11.5" font-weight="bold" text-anchor="middle">${escSvg(cfg.footer)}</text>`;
    }

    out += `</svg>`;
    return out;
  }

  // Bespoke Hand-Crafted Architectural & Statutory Diagrams
  const BESPOKE_FLOWS = {
    est_5: {
      id: "flow_dar_procedure",
      topic_id: "est_5",
      title: "Railway Servants (D&A) Rules 1968: Major vs Minor Penalty Flow",
      category: "Establishment Rules: Disciplinary Procedures",
      description: "Complete statutory procedural flowchart showing SF-11 Minor Penalty vs SF-5 Major Penalty paths, inquiry stages, appeals, and revision.",
      type: "legal_procedure_flow",
      svg: `
    <svg viewBox="0 0 850 540" class="flow-svg" xmlns="http://www.w3.org/2000/svg">
      <rect width="850" height="540" fill="#0f172a" rx="12"/>
      <text x="425" y="30" fill="#e2e8f0" font-family="sans-serif" font-size="17" font-weight="bold" text-anchor="middle">RAILWAY SERVANTS (D&amp;A) RULES, 1968 PROCEDURE FLOW</text>
      <rect x="275" y="45" width="300" height="40" fill="#334155" stroke="#64748b" rx="6"/>
      <text x="425" y="70" fill="#fff" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">Vigilance / Safety / Administrative Report</text>
      <polygon points="425,100 520,135 425,170 330,135" fill="#0284c7"/>
      <text x="425" y="140" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Penalty Choice?</text>
      <line x1="330" y1="135" x2="160" y2="135" stroke="#38bdf8" stroke-width="2"/>
      <line x1="160" y1="135" x2="160" y2="175" stroke="#38bdf8" stroke-width="2"/>
      <rect x="40" y="175" width="240" height="45" fill="#0369a1" rx="6"/>
      <text x="160" y="198" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Issue SF-11 (Minor Penalty)</text>
      <text x="160" y="212" fill="#bae6fd" font-family="sans-serif" font-size="10" text-anchor="middle">Charged official given 10 days to reply</text>
      <rect x="40" y="240" width="240" height="50" fill="#0284c7" rx="6"/>
      <text x="160" y="263" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Consider Defense Representation</text>
      <text x="160" y="278" fill="#bae6fd" font-family="sans-serif" font-size="10" text-anchor="middle">Inquiry optional under Rule 11(1)(b)</text>
      <rect x="40" y="310" width="240" height="45" fill="#047857" rx="6"/>
      <text x="160" y="333" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Speaking Order: Impose Minor Penalty</text>
      <text x="160" y="347" fill="#a7f3d0" font-family="sans-serif" font-size="10" text-anchor="middle">Censure, Pass withhold, Withhold Increment</text>
      <line x1="520" y1="135" x2="680" y2="135" stroke="#f43f5e" stroke-width="2"/>
      <line x1="680" y1="135" x2="680" y2="175" stroke="#f43f5e" stroke-width="2"/>
      <rect x="550" y="175" width="260" height="45" fill="#be123c" rx="6"/>
      <text x="680" y="198" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Issue SF-5 (Major Penalty)</text>
      <text x="680" y="212" fill="#fecdd3" font-family="sans-serif" font-size="10" text-anchor="middle">Articles, Imputations, Documents, Witnesses</text>
      <rect x="550" y="240" width="260" height="50" fill="#9f1239" rx="6"/>
      <text x="680" y="263" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Appoint IO (SF-7) &amp; PO (SF-8)</text>
      <text x="680" y="278" fill="#fecdd3" font-family="sans-serif" font-size="10" text-anchor="middle">Formal inquiry under Rule 9 hearings</text>
      <rect x="550" y="310" width="260" height="45" fill="#881337" rx="6"/>
      <text x="680" y="333" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Serve IO Report (15 Days Representation)</text>
      <text x="680" y="347" fill="#fecdd3" font-family="sans-serif" font-size="10" text-anchor="middle">DA passes Speaking Order (Comp. Ret./Removal)</text>
      <g transform="translate(150, 390)">
        <rect x="0" y="0" width="550" height="55" fill="#312e81" stroke="#6366f1" rx="8"/>
        <text x="275" y="25" fill="#fff" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">APPELLATE STAGE (Rule 18 to 24)</text>
        <text x="275" y="44" fill="#c7d2fe" font-family="sans-serif" font-size="11" text-anchor="middle">Appeal within 45 days to Appellate Authority (Speaking Order mandatory)</text>
      </g>
      <g transform="translate(150, 465)">
        <rect x="0" y="0" width="550" height="55" fill="#4c1d95" stroke="#a855f7" rx="8"/>
        <text x="275" y="25" fill="#fff" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">REVISION (Rule 25) &amp; PRESIDENTIAL REVIEW (Rule 31)</text>
        <text x="275" y="44" fill="#e9d5ff" font-family="sans-serif" font-size="11" text-anchor="middle">Revision within 6 months to GM / Railway Board / President of India</text>
      </g>
    </svg>`,
      details: [
        "Rule 14(ii) Exception: DA can dispense with formal inquiry where it is reasonably impracticable to conduct one.",
        "Ramzan Khan Judgement: Furnishing the Inquiry Officer's report to the charged official with 15 days to represent is mandatory before penalty imposition.",
        "Subsistence Allowance during suspension: Initially 50% of leave salary + DA, modifiable by +/- 50% after 3 months depending on delay attribution."
      ]
    },
    fin_4: {
      id: "flow_works_programme_budget",
      topic_id: "fin_4",
      title: "Railway Works Programme & Capital Budget Cycle Flow",
      category: "Financial Rules: Works Programme",
      description: "Step-by-step lifecycle of capital railway projects from initial traffic surveys, Pink Book sanction to completion report.",
      type: "financial_lifecycle_flow",
      svg: `
    <svg viewBox="0 0 850 520" class="flow-svg" xmlns="http://www.w3.org/2000/svg">
      <rect width="850" height="520" fill="#022c22" rx="12"/>
      <text x="425" y="32" fill="#34d399" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">WORKS PROGRAMME &amp; CAPITAL BUDGET LIFECYCLE</text>
      <g transform="translate(30, 60)">
        <rect x="0" y="0" width="170" height="90" fill="#065f46" stroke="#10b981" rx="6"/>
        <text x="85" y="25" fill="#a7f3d0" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">STAGE 1: SURVEYS</text>
        <text x="85" y="48" fill="#fff" font-family="sans-serif" font-size="11" text-anchor="middle">Reconnaissance (RES)</text>
        <text x="85" y="65" fill="#fff" font-family="sans-serif" font-size="11" text-anchor="middle">Preliminary Survey</text>
        <text x="85" y="80" fill="#fff" font-family="sans-serif" font-size="11" text-anchor="middle">Traffic Survey (TS)</text>
      </g>
      <polygon points="215,105 235,105 235,100 245,105 235,110 235,105" fill="#10b981"/>
      <g transform="translate(250, 60)">
        <rect x="0" y="0" width="170" height="90" fill="#065f46" stroke="#10b981" rx="6"/>
        <text x="85" y="25" fill="#a7f3d0" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">STAGE 2: FINANCIAL VET</text>
        <text x="85" y="48" fill="#fff" font-family="sans-serif" font-size="11" text-anchor="middle">Abstract Estimate</text>
        <text x="85" y="65" fill="#fff" font-family="sans-serif" font-size="11" text-anchor="middle">DCF / IRR Analysis</text>
        <text x="85" y="80" fill="#fcd34d" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">ROR &gt;= 10% Required</text>
      </g>
      <polygon points="435,105 455,105 455,100 465,105 455,110 455,105" fill="#10b981"/>
      <g transform="translate(470, 60)">
        <rect x="0" y="0" width="160" height="90" fill="#065f46" stroke="#10b981" rx="6"/>
        <text x="80" y="25" fill="#a7f3d0" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">STAGE 3: SANCTION</text>
        <text x="80" y="48" fill="#fff" font-family="sans-serif" font-size="11" text-anchor="middle">ZWP approval by GM</text>
        <text x="80" y="65" fill="#fff" font-family="sans-serif" font-size="11" text-anchor="middle">IRPSM submission</text>
        <text x="80" y="80" fill="#f43f5e" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">PINK BOOK Sanction</text>
      </g>
      <polygon points="645,105 665,105 665,100 675,105 665,110 665,105" fill="#10b981"/>
      <g transform="translate(680, 60)">
        <rect x="0" y="0" width="140" height="90" fill="#065f46" stroke="#10b981" rx="6"/>
        <text x="70" y="25" fill="#a7f3d0" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">STAGE 4: TECHNICAL</text>
        <text x="70" y="52" fill="#fff" font-family="sans-serif" font-size="11" text-anchor="middle">Detailed Estimate</text>
        <text x="70" y="72" fill="#fff" font-family="sans-serif" font-size="11" text-anchor="middle">Technical Sanction</text>
      </g>
      <g transform="translate(80, 200)">
        <rect x="0" y="0" width="690" height="130" fill="#044e42" stroke="#059669" rx="8"/>
        <text x="345" y="25" fill="#a7f3d0" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">STAGE 5: TENDERING &amp; EXECUTION (GCC 2022)</text>
        <rect x="30" y="40" width="190" height="70" fill="#065f46" rx="6"/>
        <text x="125" y="62" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">IREPS e-Tendering</text>
        <text x="125" y="80" fill="#d1fae5" font-family="sans-serif" font-size="10" text-anchor="middle">EMD + Performance Guarantee (5%)</text>
        <text x="125" y="95" fill="#d1fae5" font-family="sans-serif" font-size="10" text-anchor="middle">Letter of Acceptance (LOA)</text>
        <rect x="250" y="40" width="190" height="70" fill="#065f46" rx="6"/>
        <text x="345" y="62" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Execution &amp; Billing</text>
        <text x="345" y="80" fill="#d1fae5" font-family="sans-serif" font-size="10" text-anchor="middle">Electronic Measurement (e-MB)</text>
        <text x="345" y="95" fill="#d1fae5" font-family="sans-serif" font-size="10" text-anchor="middle">SD deduction @ 10% (max 5%)</text>
        <rect x="470" y="40" width="190" height="70" fill="#065f46" rx="6"/>
        <text x="565" y="62" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Variations &amp; PVC</text>
        <text x="565" y="80" fill="#d1fae5" font-family="sans-serif" font-size="10" text-anchor="middle">Variations up to 25% at rate</text>
        <text x="565" y="95" fill="#d1fae5" font-family="sans-serif" font-size="10" text-anchor="middle">Price Variation Clause (&gt;12 mo)</text>
      </g>
      <g transform="translate(180, 360)">
        <rect x="0" y="0" width="490" height="120" fill="#134e4a" stroke="#2dd4bf" rx="8"/>
        <text x="245" y="28" fill="#5eead4" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">STAGE 6: COMMISSIONING &amp; COMPLETION</text>
        <text x="245" y="55" fill="#fff" font-family="sans-serif" font-size="12" text-anchor="middle">CRS (Commissioner of Railway Safety) Inspection &amp; Authorization</text>
        <text x="245" y="78" fill="#fef08a" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Preparation of Completion Report within 6 Months</text>
        <text x="245" y="100" fill="#ccfbf1" font-family="sans-serif" font-size="11" text-anchor="middle">Release of Security Deposit after Defect Liability Period</text>
      </g>
    </svg>`,
      details: [
        "Pink Book works: Sanctioned by Railway Board / Parliament for works costing above Rs. 2.5 Crore.",
        "LAW Book (List of Approved Works): Sanctioned by General Manager for works between Rs. 50 Lakhs and Rs. 2.5 Crore.",
        "Completion Report: Reconciles sanctioned vs actual outlay, liquidates outstanding liabilities, and closes work orders within 6 months."
      ]
    },
    tech_2: {
      id: "flow_cpu_memory_hierarchy",
      topic_id: "tech_2",
      title: "Computer Memory & Storage Hierarchy Map",
      category: "Technical: Computer Architecture",
      description: "Visual hierarchy showing capacity, access latency, bandwidth, and cost-per-bit from CPU registers to cold storage.",
      type: "hierarchy_map",
      svg: `
    <svg viewBox="0 0 850 520" class="flow-svg" xmlns="http://www.w3.org/2000/svg">
      <rect width="850" height="520" fill="#0f172a" rx="12"/>
      <polygon points="425,30 360,95 490,95" fill="#dc2626"/>
      <text x="425" y="70" fill="#fff" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">CPU REGISTERS</text>
      <text x="425" y="85" fill="#fecaca" font-family="monospace" font-size="10" text-anchor="middle">&lt; 1 KB | ~0.5 ns</text>
      <polygon points="355,100 495,100 540,175 310,175" fill="#ea580c"/>
      <text x="425" y="132" fill="#fff" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">ON-CHIP SRAM CACHE (L1, L2, L3)</text>
      <text x="425" y="152" fill="#ffedd5" font-family="monospace" font-size="11" text-anchor="middle">L1: 32-64KB (~1ns) | L2: 1MB (~4ns) | L3: 32-64MB (~15ns)</text>
      <polygon points="305,180 545,180 600,265 250,265" fill="#d97706"/>
      <text x="425" y="215" fill="#fff" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">MAIN MEMORY: DDR4 / DDR5 DRAM</text>
      <text x="425" y="235" fill="#fef3c7" font-family="monospace" font-size="11" text-anchor="middle">16 GB - 512 GB | 50 - 80 ns latency | 50-100 GB/s bandwidth</text>
      <polygon points="245,270 605,270 665,360 185,360" fill="#0284c7"/>
      <text x="425" y="307" fill="#fff" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">SOLID STATE DRIVES (NVMe PCIe Gen 4/5 SSD)</text>
      <text x="425" y="327" fill="#e0f2fe" font-family="monospace" font-size="11" text-anchor="middle">1 TB - 16 TB | 10 - 50 µs latency | 7,000 MB/s read</text>
      <polygon points="180,365 670,365 735,445 115,445" fill="#4338ca"/>
      <text x="425" y="397" fill="#fff" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">MAGNETIC HARD DISK DRIVES (HDD - SAS/SATA)</text>
      <text x="425" y="417" fill="#e0e7ff" font-family="monospace" font-size="11" text-anchor="middle">4 TB - 24 TB | 5 - 10 ms seek latency | 250 MB/s</text>
      <polygon points="110,450 740,450 790,505 60,505" fill="#374151"/>
      <text x="425" y="475" fill="#fff" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">COLD ARCHIVAL: LTO MAGNETIC TAPE / CLOUD GLACIER</text>
      <text x="425" y="492" fill="#d1d5db" font-family="monospace" font-size="10" text-anchor="middle">Petabytes | Seconds to Minutes mount time | Lowest cost per TB</text>
      <line x1="60" y1="40" x2="60" y2="440" stroke="#f43f5e" stroke-width="3"/>
      <text x="75" y="240" fill="#f43f5e" font-family="sans-serif" font-size="13" font-weight="bold" transform="rotate(-90 75 240)">▲ HIGHER SPEED &amp; COST PER BIT</text>
      <line x1="790" y1="40" x2="790" y2="440" stroke="#10b981" stroke-width="3"/>
      <text x="805" y="240" fill="#10b981" font-family="sans-serif" font-size="13" font-weight="bold" transform="rotate(90 805 240)">▼ HIGHER CAPACITY &amp; PERSISTENCE</text>
    </svg>`,
      details: [
        "CPU register access (~0.5 ns) is ~10,000,000x faster than mechanical HDD seek latency (5-10 ms).",
        "Locality of Reference: Temporal Locality (re-used data) and Spatial Locality (adjacent addresses) drive cache hit ratios.",
        "Cache Miss Penalties: L1 miss falls to L2, L2 to L3, and L3 miss triggers a 50-80 ns DRAM memory stall."
      ]
    },
    tech_4: {
      id: "flow_os_memory",
      topic_id: "tech_4",
      title: "OS Process Memory Map & Address Space Layout",
      category: "Technical: Operating Systems",
      description: "Detailed memory map showing the virtual address space layout of a 32-bit / 64-bit user process in Unix/Linux and Windows.",
      type: "memory_map",
      svg: `
    <svg viewBox="0 0 850 560" class="flow-svg" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="gKernel" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#b91c1c"/><stop offset="100%" stop-color="#7f1d1d"/></linearGradient>
        <linearGradient id="gStack" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#d97706"/><stop offset="100%" stop-color="#b45309"/></linearGradient>
        <linearGradient id="gMmap" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0284c7"/><stop offset="100%" stop-color="#0369a1"/></linearGradient>
        <linearGradient id="gHeap" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#16a34a"/><stop offset="100%" stop-color="#15803d"/></linearGradient>
        <linearGradient id="gBss" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6b7280"/><stop offset="100%" stop-color="#4b5563"/></linearGradient>
        <linearGradient id="gData" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4f46e5"/><stop offset="100%" stop-color="#3730a3"/></linearGradient>
        <linearGradient id="gText" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#059669"/><stop offset="100%" stop-color="#047857"/></linearGradient>
      </defs>
      <rect width="850" height="560" fill="#1e293b" rx="12"/>
      <text x="50" y="45" fill="#f87171" font-family="monospace" font-size="13" font-weight="bold">0xFFFFFFFF (Top of 32-bit Address Space)</text>
      <text x="50" y="110" fill="#cbd5e1" font-family="monospace" font-size="12">0xC0000000 (3GB Boundary)</text>
      <text x="50" y="175" fill="#f59e0b" font-family="monospace" font-size="12">Top of User Stack (%esp / %rsp)</text>
      <text x="50" y="275" fill="#38bdf8" font-family="monospace" font-size="12">mmap() Shared Libraries (libc.so / DLLs)</text>
      <text x="50" y="360" fill="#4ade80" font-family="monospace" font-size="12">Program Break (brk / sbrk)</text>
      <text x="50" y="420" fill="#94a3b8" font-family="monospace" font-size="12">BSS Segment (Uninitialized Data)</text>
      <text x="50" y="470" fill="#818cf8" font-family="monospace" font-size="12">Data Segment (Initialized Globals)</text>
      <text x="50" y="520" fill="#34d399" font-family="monospace" font-size="12">Text Segment (Machine Code)</text>
      <text x="50" y="545" fill="#cbd5e1" font-family="monospace" font-size="13" font-weight="bold">0x00000000 (Bottom of Address Space)</text>
      <g transform="translate(360, 25)">
        <rect x="0" y="0" width="450" height="75" fill="url(#gKernel)" rx="6"/>
        <text x="225" y="32" fill="#fff" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle">KERNEL SPACE (1 GB)</text>
        <text x="225" y="55" fill="#fca5a5" font-family="sans-serif" font-size="12" text-anchor="middle">Page Tables, Device Drivers, Process Control Blocks (PCB)</text>
        <rect x="0" y="85" width="450" height="75" fill="url(#gStack)" rx="6"/>
        <text x="225" y="118" fill="#fff" font-family="sans-serif" font-size="15" font-weight="bold" text-anchor="middle">USER STACK (Grows Downward ▼)</text>
        <text x="225" y="140" fill="#fde68a" font-family="sans-serif" font-size="12" text-anchor="middle">Local variables, function call frames, return addresses, arguments</text>
        <rect x="0" y="165" width="450" height="40" fill="#0f172a" stroke="#334155" stroke-dasharray="4 4" rx="4"/>
        <text x="225" y="190" fill="#64748b" font-family="sans-serif" font-size="12" text-anchor="middle">▲ Dynamic Growth Space ▼</text>
        <rect x="0" y="210" width="450" height="55" fill="url(#gMmap)" rx="6"/>
        <text x="225" y="238" fill="#fff" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">MEMORY MAPPING SEGMENT (mmap)</text>
        <text x="225" y="255" fill="#bae6fd" font-family="sans-serif" font-size="11" text-anchor="middle">Shared memory, dynamic linked libraries (libc.so, kernel32.dll)</text>
        <rect x="0" y="270" width="450" height="70" fill="url(#gHeap)" rx="6"/>
        <text x="225" y="302" fill="#fff" font-family="sans-serif" font-size="15" font-weight="bold" text-anchor="middle">RUNTIME HEAP (Grows Upward ▲)</text>
        <text x="225" y="324" fill="#bbf7d0" font-family="sans-serif" font-size="12" text-anchor="middle">Dynamic memory allocation: malloc(), calloc(), realloc(), C++ new</text>
        <rect x="0" y="345" width="450" height="45" fill="url(#gBss)" rx="6"/>
        <text x="225" y="367" fill="#fff" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">BSS SEGMENT (Block Started by Symbol)</text>
        <text x="225" y="382" fill="#e2e8f0" font-family="sans-serif" font-size="11" text-anchor="middle">Uninitialized global &amp; static variables (automatically zeroed by OS)</text>
        <rect x="0" y="395" width="450" height="50" fill="url(#gData)" rx="6"/>
        <text x="225" y="420" fill="#fff" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">INITIALIZED DATA SEGMENT</text>
        <text x="225" y="435" fill="#c7d2fe" font-family="sans-serif" font-size="11" text-anchor="middle">Global &amp; static variables initialized explicitly in source code</text>
        <rect x="0" y="450" width="450" height="50" fill="url(#gText)" rx="6"/>
        <text x="225" y="475" fill="#fff" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">TEXT SEGMENT (Executable Binary Code)</text>
        <text x="225" y="490" fill="#a7f3d0" font-family="sans-serif" font-size="11" text-anchor="middle">Read-Only assembly instructions shared across multiple process instances</text>
      </g>
    </svg>`,
      details: [
        "Text Segment: Stored in read-only pages to prevent accidental self-modifying code and allow safe sharing across forks.",
        "Data & BSS Segments: Initialized globals live in Data; uninitialized globals are zero-filled in BSS upon exec.",
        "Heap & Stack: Heap grows upward via brk()/mmap(); Stack grows downward via CPU call/ret frames."
      ]
    },
    tech_13: {
      id: "flow_railway_prs_architecture",
      topic_id: "tech_13",
      title: "Indian Railways PRS (CONCERT) & Enterprise Flow",
      category: "Indian Railways IT: Enterprise Architecture",
      description: "End-to-end multi-tier architecture of the Passenger Reservation System (CONCERT), IRCTC web gateway, and terminal stations.",
      type: "system_architecture",
      svg: `
    <svg viewBox="0 0 850 540" class="flow-svg" xmlns="http://www.w3.org/2000/svg">
      <rect width="850" height="540" fill="#111827" rx="12"/>
      <text x="425" y="32" fill="#38bdf8" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">CRIS CONCERT (PRS) ENTERPRISE ARCHITECTURE</text>
      <g transform="translate(40, 60)">
        <rect x="0" y="0" width="770" height="70" fill="#1f2937" stroke="#374151" rx="8"/>
        <text x="385" y="25" fill="#f3f4f6" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">CLIENT &amp; ACCESS CHANNELS TIER</text>
        <rect x="20" y="35" width="160" height="25" fill="#2563eb" rx="4"/>
        <text x="100" y="52" fill="#fff" font-family="sans-serif" font-size="11" text-anchor="middle">Station PRS Counters</text>
        <rect x="210" y="35" width="160" height="25" fill="#2563eb" rx="4"/>
        <text x="290" y="52" fill="#fff" font-family="sans-serif" font-size="11" text-anchor="middle">IRCTC Web &amp; Mobile</text>
        <rect x="400" y="35" width="160" height="25" fill="#2563eb" rx="4"/>
        <text x="480" y="52" fill="#fff" font-family="sans-serif" font-size="11" text-anchor="middle">Post Offices / YTSK Agents</text>
        <rect x="590" y="35" width="160" height="25" fill="#2563eb" rx="4"/>
        <text x="670" y="52" fill="#fff" font-family="sans-serif" font-size="11" text-anchor="middle">TTE Handhelds (HHT)</text>
      </g>
      <g transform="translate(40, 150)">
        <rect x="0" y="0" width="770" height="60" fill="#1e1b4b" stroke="#4338ca" rx="8"/>
        <text x="385" y="22" fill="#a5b4fc" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">SECURE INGRESS &amp; HIGH CONCURRENCY MANAGEMENT</text>
        <text x="385" y="44" fill="#e0e7ff" font-family="monospace" font-size="11" text-anchor="middle">Anti-DDoS Scrubbing ➔ WAF ➔ F5 BIG-IP Load Balancers (SSL Offloading &amp; Rate Limiting)</text>
      </g>
      <g transform="translate(40, 230)">
        <rect x="0" y="0" width="770" height="110" fill="#064e3b" stroke="#059669" rx="8"/>
        <text x="385" y="24" fill="#6ee7b7" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">APPLICATION PROCESSING &amp; BUSINESS LOGIC TIER</text>
        <rect x="30" y="40" width="220" height="55" fill="#047857" rx="6"/>
        <text x="140" y="62" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">CONCERT Core Engine</text>
        <text x="140" y="80" fill="#d1fae5" font-family="sans-serif" font-size="10" text-anchor="middle">Train schedule, quota rules, fares</text>
        <rect x="275" y="40" width="220" height="55" fill="#047857" rx="6"/>
        <text x="385" y="62" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Waitlist &amp; Charting Engine</text>
        <text x="385" y="80" fill="#d1fae5" font-family="sans-serif" font-size="10" text-anchor="middle">RAC/WL churning, 4-hr chart release</text>
        <rect x="520" y="40" width="220" height="55" fill="#047857" rx="6"/>
        <text x="630" y="62" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Payment &amp; Refund Gateways</text>
        <text x="630" y="80" fill="#d1fae5" font-family="sans-serif" font-size="10" text-anchor="middle">UPI, Net Banking, instant refunds</text>
      </g>
      <g transform="translate(40, 360)">
        <rect x="0" y="0" width="770" height="95" fill="#451a03" stroke="#b45309" rx="8"/>
        <text x="385" y="24" fill="#fcd34d" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">ENTERPRISE CLUSTERED DATABASE TIER (Primary: New Delhi)</text>
        <rect x="40" y="40" width="320" height="42" fill="#78350f" rx="6"/>
        <text x="200" y="65" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Oracle RAC Multi-Node Active Cluster</text>
        <rect x="410" y="40" width="320" height="42" fill="#78350f" rx="6"/>
        <text x="570" y="65" fill="#fff" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">In-Memory Redis Caching (Seat Inventory)</text>
      </g>
      <g transform="translate(40, 470)">
        <rect x="0" y="0" width="770" height="50" fill="#1f2937" stroke="#dc2626" rx="6"/>
        <text x="385" y="30" fill="#f87171" font-family="monospace" font-size="12" text-anchor="middle">⇄ Oracle Data Guard Real-Time Sync ➔ DISASTER RECOVERY CENTRE (Secunderabad)</text>
      </g>
    </svg>`,
      details: [
        "CONCERT runs across major railway nodes with synchronized transaction journaling and real-time DR sync to Secunderabad.",
        "During Tatkal windows (10:00 AM AC, 11:00 AM Non-AC), concurrency exceeds 30,000 bookings per minute.",
        "Redis in-memory caching provides millisecond seat availability checks before committing to Oracle RAC."
      ]
    }
  };

  // Comprehensive Syllabus-Researched Mind Maps & Process Flows for All 47 Topics
  const TOPIC_SPECS = [
    // ================= ESTABLISHMENT RULES (Page 2: est_1 to est_11) =================
    {
      topic_id: "est_1",
      category: "Establishment Rules • Page 2 (Topic 1)",
      accent: "#38bdf8",
      mindmap: {
        title: "Personnel Department Organization Mind Map",
        desc: "Administrative hierarchy, statutory codes (IREC/IREM), and core HR functions from Railway Board down to Workshops & Units.",
        centerTitle: "Personnel Dept. Organization",
        centerSub: "IREC I (101-103) & IREM I",
        branches: [
          { title: "Railway Board Apex", color: "#38bdf8", items: ["Member (Infra/Staff) & DG (HR)", "Estt. Directorates & Cadre Review", "Policy Formulation & SOPs"] },
          { title: "Zonal HQ Tier", color: "#10b981", items: ["PCPO (Principal Chief Personnel Officer)", "CPO (Admn) & CPO (IR)", "SPO / APO Zonal Cadre Control"] },
          { title: "Divisional & Workshop", color: "#f59e0b", items: ["Sr.DPO / DPO at Divisions", "WPO at Workshops / PUs", "Staff & Welfare Inspectors (S&WI)"] },
          { title: "Core Functions", color: "#a855f7", items: ["Recruitment, Seniority & Promotions", "D&A, Leave, Pass & Settlements", "IR, PNM/PREM & Welfare (SBF)"] }
        ],
        details: [
          "PCPO heads the Personnel Department at Zonal HQ under the General Manager (GM).",
          "Sr.DPO heads the Divisional Personnel branch reporting functionally to DRM and technically to PCPO.",
          "Digital transition: Physical Service Registers and paper passes replaced by CRIS HRMS and e-Office."
        ]
      },
      flow: {
        title: "Personnel Policy & Digital HR Delivery Flow",
        subtitle: "End-to-end administrative chain from Railway Board Policy to Employee Service Delivery",
        steps: [
          { stage: "TIER 1: BOARD", title: "Policy & Rules", color: "#38bdf8", lines: ["Railway Board Estt. Circulars", "IREC / IREM Amendments", "Cadre Restructuring"] },
          { stage: "TIER 2: ZONE", title: "PCPO & Zonal HQ", color: "#10b981", lines: ["Zonal Seniority & Panels", "Gazetted / Non-Gaz. Control", "Union PNM / PREM"] },
          { stage: "TIER 3: DIVISION", title: "Sr.DPO / WPO", color: "#f59e0b", lines: ["Service Book (e-SR)", "Leave, Pass & Transfers", "Grievance Redressal"] },
          { stage: "TIER 4: DIGITAL", title: "HRMS & IPAS", color: "#a855f7", lines: ["Self-Service Portal", "Payroll & e-PPO", "NIVARAN / CPGRAMS"] }
        ],
        footer: "Governing Framework: IREC Vol. I Rules 101-103 & IREM Vol. I Chapter I (Paras 101-105)",
        details: [
          "Every personnel decision flows from Railway Board directives through Zonal PCPO to Sr.DPO/WPO.",
          "S&WIs act as the field interface inspecting depots, crew lobbies, and staff welfare compliance."
        ]
      }
    },
    {
      topic_id: "est_2",
      category: "Establishment Rules • Page 2 (Topic 2)",
      accent: "#38bdf8",
      mindmap: {
        title: "Recruitment, Training, Apprentices & APAR Mind Map",
        desc: "Service classification (Group A/B/C), RRB/RRC pipelines, CGA, Central Training Institutes, Apprentices Act 1961, and SPARROW APAR.",
        centerTitle: "Recruitment, Training & APAR",
        centerSub: "IREC 106-107 & IREM Ch. I-II",
        branches: [
          { title: "Service Classification", color: "#38bdf8", items: ["Group A: UPSC (CSE/ESE/IRMS)", "Group B: 70% Selection + 30% LDCE", "Group C (L1-L7): RRB & RRC"] },
          { title: "Agencies & CGA", color: "#10b981", items: ["21 RRBs (NTPC, JE, ALP, Tech)", "16 RRCs (Level-1, Sports, Cultural)", "CGA Priorities I, II & III"] },
          { title: "Training Ecosystem", color: "#f59e0b", items: ["6 CTIs: NAIR, IRICEN, IRISET...", "ZRTIs, STCs & Online iGOT", "Initial, Refresher & Promotional"] },
          { title: "Apprentices & APAR", color: "#a855f7", items: ["Apprentices Act 1961 Sec 22(1)", "20% Level-1 CCAA Reservation", "SPARROW Online APAR Filing"] }
        ],
        details: [
          "Group 'B' selection is 70% seniority-cum-suitability CBT + 30% LDCE competitive CBT.",
          "Course Completed Act Apprentices (CCAAs) receive 20% horizontal reservation in Level-1 and 1/3rd NCVT marks weightage.",
          "APARs are filed digitally via SPARROW with mandatory disclosure to the reported officer."
        ]
      },
      flow: {
        title: "Recruitment, Training & Annual Appraisal Lifecycle",
        subtitle: "From indent assessment to CBT selection, induction training, and SPARROW APAR",
        steps: [
          { stage: "STAGE 1", title: "Indent & Notification", color: "#38bdf8", lines: ["Assess Vacancy Bank", "Apply Reservation Roster", "Publish RRB / RRC CEN"] },
          { stage: "STAGE 2", title: "CBT & Verification", color: "#10b981", lines: ["Centralized CBT / PET", "Document & Medical Exam", "Provisional Panel Approval"] },
          { stage: "STAGE 3", title: "Training & Probation", color: "#f59e0b", lines: ["CTI / ZRTI / STC Modules", "Passing Initial Exam", "2-Year Probation Period"] },
          { stage: "STAGE 4", title: "In-Service APAR", color: "#a855f7", lines: ["Refresher Every 3-5 Yrs", "SPARROW Self-Appraisal", "Reporting & Reviewing Grades"] }
        ],
        footer: "Key CTIs: NAIR Vadodara, IRICEN Pune, IRISET Secunderabad, IRIMEE Jamalpur, IRIEEN Nashik, IRITM Lucknow",
        details: [
          "Direct recruits must pass the initial induction training examination to fix seniority (Para 303 IREM I).",
          "SPARROW ensures time-bound recording of Reporting, Reviewing, and Accepting remarks."
        ]
      }
    },
    {
      topic_id: "est_3",
      category: "Establishment Rules • Page 2 (Topic 3)",
      accent: "#38bdf8",
      mindmap: {
        title: "Service Conditions, Leave, Passes, HOER & 7th CPC Mind Map",
        desc: "Seniority, Lien (Rule 240), Transfers, Liberalized Leave Rules, Pass Rules 1986, HOER 2005, Pay Matrix, and MACP.",
        centerTitle: "Service Conditions & Entitlements",
        centerSub: "IREC Ch. 2, 5, 11 & IREM Ch. III",
        branches: [
          { title: "Seniority & Lien", color: "#38bdf8", items: ["Para 303: Training Merit (DR)", "Para 306: Panel Order (Promotee)", "Rule 240: Lien & Transfers"] },
          { title: "Leave Rules (IREC V)", color: "#10b981", items: ["LAP: 30/yr (Max 300 days)", "LHAP: 20/yr | CL: 8 or 10 days", "Maternity 180d, Paternity 15d, CCL 730d"] },
          { title: "Pass Rules 1986", color: "#f59e0b", items: ["Non-Gaz: 1 (<5yr) / 3 (>5yr) + 4 PTO", "Gazetted: 6 Sets + 4 PTOs/yr", "HRMS Digital e-Pass with UPN"] },
          { title: "HOER & 7th CPC", color: "#a855f7", items: ["Intensive 42h, Cont 54h, EI 72/60h", "Pay Matrix Levels 1 to 18", "MACP: 10, 20, 30 Yrs | OT @ 2x"] }
        ],
        details: [
          "Own-request transfer places the employee at bottom seniority in the recruitment grade (Para 312 IREM I).",
          "HOER Overtime (Section 132 Railways Act): Paid at 2 times ordinary rate of wages beyond statutory roster limits.",
          "MACP grants up to 3 financial upgradations at 10, 20, and 30 years of regular service."
        ]
      },
      flow: {
        title: "Career Progression, Leave & Transfer Governance Flow",
        subtitle: "How Seniority, MACP, Transfers, and HOER Compliance Operate in HRMS",
        steps: [
          { stage: "ENTRY", title: "Seniority & Lien", color: "#38bdf8", lines: ["Para 303 Merit Fixing", "Substantive Lien (Rule 240)", "Reservation Roster Check"] },
          { stage: "SERVICE", title: "Leave, Pass & HOER", color: "#10b981", lines: ["HRMS LAP/LHAP Credit", "e-Pass UPN + IRCTC Booking", "HOER Roster & 2x OT"] },
          { stage: "MOBILITY", title: "Transfer & Joining", color: "#f59e0b", lines: ["Admin / Mutual / Own Req", "Bottom Seniority Rule 312", "Joining Time (Rule 1101)"] },
          { stage: "GROWTH", title: "Promotion & MACP", color: "#a855f7", lines: ["Selection / Suitability / Trade", "7th CPC Level Fixation", "MACP at 10 / 20 / 30 Yrs"] }
        ],
        footer: "Note: Erstwhile Payment of Wages Act 1936 provisions now harmonized under Code on Wages, 2019",
        details: [
          "Joining time is 10/12/15 days based on distance (<1000 / 1000-2000 / >2000 km) for administrative transfers.",
          "Unavailed joining time in administrative transfers can be credited to LAP (up to max 300 ceiling)."
        ]
      }
    },
    {
      topic_id: "est_4",
      category: "Establishment Rules • Page 2 (Topic 4)",
      accent: "#38bdf8",
      mindmap: {
        title: "Manpower Planning, Rightsizing & Benchmarking Mind Map",
        desc: "Post creation, matching surrender (1:1 money value), workcharged posts, MPRK, and digital vacancy banks.",
        centerTitle: "Manpower & Rightsizing",
        centerSub: "IREM I Ch. I Sec C & RB Norms",
        branches: [
          { title: "Creation of Posts", color: "#38bdf8", items: ["New Assets (Doubling/Electrification)", "1:1 Money Value Matching Surrender", "Associate Finance Concurrence"] },
          { title: "Workcharged Posts", color: "#10b981", items: ["Charged to Capital Project Estimate", "Strictly Temporary Project Tenure", "Lapses on Project Commissioning"] },
          { title: "Rightsizing & Surrender", color: "#f59e0b", items: ["Identify Redundant Categories", "Supernumerary / Redeployment", "Digital Vacancy Bank in HRMS"] },
          { title: "Benchmarking KPIs", color: "#a855f7", items: ["MPRK (Men Per Route Km)", "Staff per Million GTKM", "Zero-Base Manpower Reviews"] }
        ],
        details: [
          "Creation of a new non-safety post normally requires matching surrender of equivalent 1:1 money value.",
          "Workcharged posts cannot be continued indefinitely after completion of the Pink Book capital work.",
          "Rightsizing optimizes staff-to-output ratio via mechanization, outsourcing of non-core tasks, and multi-skilling."
        ]
      },
      flow: {
        title: "Post Creation, Matching Surrender & Extension Workflow",
        subtitle: "Statutory sequence before sanctioning or extending railway posts",
        steps: [
          { stage: "STEP 1", title: "Workload Justification", color: "#38bdf8", lines: ["Yardstick / New Asset Need", "MPRK & GTKM Benchmarking", "Identify Pinpointed Posts"] },
          { stage: "STEP 2", title: "Matching Surrender", color: "#10b981", lines: ["Locate Redundant Posts", "Compute 1:1 Money Value", "Freeze in Vacancy Bank"] },
          { stage: "STEP 3", title: "Finance & GM Sanction", color: "#f59e0b", lines: ["Associate Finance Vetting", "DRM / GM Delegated SOP", "Non-Redelegable Board Check"] },
          { stage: "STEP 4", title: "Currency & Audit", color: "#a855f7", lines: ["Pin in IPAS / HRMS", "Track Workcharged Tenure", "Surrender on Commissioning"] }
        ],
        footer: "Rule: Creation of permanent posts without Board/matching surrender is a non-redelegable power",
        details: [
          "Workcharged posts require periodic extension reviews tied directly to project progress.",
          "Digital Vacancy Bank prevents ghost positions and ensures auditability in IPAS."
        ]
      }
    },
    {
      topic_id: "est_5",
      category: "Establishment Rules • Page 2 (Topic 5)",
      accent: "#f43f5e",
      mindmap: {
        title: "RS (D&A) Rules 1968 Comprehensive Mind Map",
        desc: "Constitutional safeguards (Art. 311), Standard Forms (SF-1 to SF-11), Minor vs Major Penalties, Inquiry, Appeals & Revision.",
        centerTitle: "RS (D&A) Rules, 1968",
        centerSub: "GSR 1181 & Article 311",
        branches: [
          { title: "Constitutional Shield", color: "#f43f5e", items: ["Art. 311(1): Appointing Auth Only", "Art. 311(2): Reasonable Opportunity", "Rule 14(ii): Exceptional Dispensation"] },
          { title: "Standard Forms", color: "#38bdf8", items: ["SF-1 Suspension | SF-2 Deemed", "SF-5 Major | SF-11 Minor Charge", "SF-7 IO Appt | SF-8 PO Appt"] },
          { title: "Penalties (Rule 6)", color: "#f59e0b", items: ["Minor (i-vi): Censure, WIT, Pass", "Major (vii-x): Reduction, Comp Ret", "Removal vs Dismissal (Bar)"] },
          { title: "Post-Order Remedies", color: "#10b981", items: ["Appeal (Rule 18-24): 45 Days", "Revision (Rule 25): 6 Months", "Presidential Review (Rule 31)"] }
        ],
        details: [
          "Dismissal disqualifies future government employment; Removal does not bar future employment.",
          "Withholding increments without cumulative effect is Minor; with cumulative effect (affecting pension) requires Major procedure (Rule 11(2))."
        ]
      }
    },
    {
      topic_id: "est_6",
      category: "Establishment Rules • Page 2 (Topic 6)",
      accent: "#f59e0b",
      mindmap: {
        title: "RS (Conduct) Rules, 1966 Mind Map",
        desc: "Integrity (Rule 3), POSH (Rule 3C), Politics (Rule 5), Gifts (Rule 11), Private Trade (Rule 13), and Property Returns (Rule 18).",
        centerTitle: "RS (Conduct) Rules, 1966",
        centerSub: "GSR 182 & Master Circular 43",
        branches: [
          { title: "Core Duties (Rule 3)", color: "#38bdf8", items: ["3(1): Integrity & Devotion", "3A: Promptness & Courtesy", "3B: Govt Policy Observance"] },
          { title: "POSH Act & Rule 3C", color: "#f43f5e", items: ["Zero Tolerance Workplace Harassment", "Internal Complaints Committee (ICC)", "90-Day Inquiry Timeline"] },
          { title: "Gifts & Hospitality", color: "#f59e0b", items: ["Rule 11: Near Relatives/Weddings", "Gr-A: ₹25k | Gr-B: ₹15k | Gr-C: ₹7.5k", "Others: ₹5,000 / ₹2,000 Ceiling"] },
          { title: "Trade, Politics & APR", color: "#10b981", items: ["Rule 5: No Political Participation", "Rule 13: No Private Business", "Rule 18: Movable/Immovable APR"] }
        ],
        details: [
          "Under Rule 18, movable property transactions exceeding 2 months' basic pay must be reported within 1 month.",
          "Immovable property transactions require prior sanction (if with someone having official dealings) or prior intimation."
        ]
      },
      flow: {
        title: "Conduct Compliance, POSH ICC & Property Return Flow",
        subtitle: "Preventive vigilance, disclosure timelines, and ICC complaint redressal",
        steps: [
          { stage: "PREVENTIVE", title: "Annual Declarations", color: "#38bdf8", lines: ["File APR on SPARROW (Jan 31)", "Declare Dependent Family", "Disclose Foreign Visits"] },
          { stage: "TRANSACTIONS", title: "Rule 18 Intimation", color: "#10b981", lines: ["Immovable: Prior Intimation", "Movable >2 Mo Pay: 1 Month", "Official Dealings: Prior Sanction"] },
          { stage: "POSH (3C)", title: "ICC Redressal Flow", color: "#f43f5e", lines: ["Complaint Within 3 Months", "ICC Inquiry Within 90 Days", "DAR Action on Proven Misconduct"] },
          { stage: "ENFORCEMENT", title: "Conduct Breach -> DAR", color: "#f59e0b", lines: ["Fact-Finding / Vigilance", "Invoke RS (D&A) Rules 1968", "SF-11 / SF-5 Proceedings"] }
        ],
        footer: "Rule 3C aligns directly with Sexual Harassment of Women at Workplace (POSH) Act, 2013",
        details: [
          "Breach of Conduct Rules is not penalized under Conduct Rules itself—it triggers disciplinary proceedings under RS (D&A) Rules 1968."
        ]
      }
    },
    {
      topic_id: "est_7",
      category: "Establishment Rules • Page 2 (Topic 7)",
      accent: "#10b981",
      mindmap: {
        title: "Retirement Benefits, NPS & Unified Pension Scheme Mind Map",
        desc: "Qualifying service, Basic Pension, Commutation (40%/15 yrs), Gratuity (₹25L), Family Pension, NPS, and UPS 2024/2025.",
        centerTitle: "Retirement, NPS & UPS",
        centerSub: "Pension Rules 1993 & UPS 2024",
        branches: [
          { title: "OPS Pension & Commutation", color: "#10b981", items: ["Min 10 Yrs Qualifying Service", "50% of Last Pay or 10-Mo Avg", "40% Commutation (Restored 15 Yrs)"] },
          { title: "Gratuity & Leave Encash", color: "#38bdf8", items: ["Min 5 Yrs QS for Ret. Gratuity", "Max 16.5x | Ceiling ₹25 Lakhs", "LAP/LHAP Encashment Max 300d"] },
          { title: "Family Pension (Rule 54)", color: "#f59e0b", items: ["Normal Rate: 30% of Basic Pay", "Enhanced: 50% (10 yrs or age 67)", "Additional Quantum from Age 80+"] },
          { title: "NPS vs UPS (2024)", color: "#a855f7", items: ["NPS: 10% Emp + 14% Govt (PRAN)", "UPS: 50% Assured Pension (25 Yrs)", "UPS: 18.5% Govt Contrib & DR Link"] }
        ],
        details: [
          "Gratuity ceiling enhanced from ₹20 Lakhs to ₹25 Lakhs effective 01.01.2024 upon DA reaching 50%.",
          "UPS guarantees 50% of 12-month average basic pay for 25+ years qualifying service (proportionate down to 10 years, min ₹10,000/month)."
        ]
      },
      flow: {
        title: "End-to-End Digital Retirement & Settlement Flow (HRMS -> ARPAN)",
        subtitle: "6-month pre-retirement verification to e-PPO & terminal benefit disbursement",
        steps: [
          { stage: "T - 6 MONTHS", title: "Service Verification", color: "#38bdf8", lines: ["Audit e-SR Qualifying Service", "Clear No-Dues / Quarter", "Verify Family & Nominees"] },
          { stage: "CALCULATION", title: "Benefit Computation", color: "#10b981", lines: ["Pension / UPS / NPS Corpus", "Gratuity (1/4 x Emol x 6m)", "300-Day Leave Encashment"] },
          { stage: "SANCTION", title: "Accounts & e-PPO", color: "#f59e0b", lines: ["Sr.DFM / PFA Financial Vetting", "Generate Digital e-PPO", "ARPAN Portal Sync"] },
          { stage: "DISBURSAL", title: "IPAS / PFMS Payout", color: "#a855f7", lines: ["Retiring Day Bank Credit", "Commutation & Gratuity", "ANUBHAV Memoir Upload"] }
        ],
        footer: "Superannuation Age: 60 Years | Pension Minimum: ₹9,000/month (OPS) / ₹10,000/month (UPS)",
        details: [
          "Zero-delay settlement ensures retiring staff receive terminal dues and e-PPO on the final working day."
        ]
      }
    },
    {
      topic_id: "est_8",
      category: "Establishment Rules • Page 2 (Topic 8)",
      accent: "#10b981",
      mindmap: {
        title: "Staff Welfare, SBF, Institutes & Incentive Bonus Mind Map",
        desc: "Staff Benefit Fund (IREM II Ch. 17), Railway Institutes, Ex-gratia, CLW Incentive Bonus Scheme, and NIVARAN.",
        centerTitle: "Welfare & Incentive Bonus",
        centerSub: "IREM II Ch. 17-18 & CLW Scheme",
        branches: [
          { title: "Staff Benefit Fund (SBF)", color: "#10b981", items: ["Paras 1701-1711 IREM Vol. II", "Per-Capita Railway Revenue Grant", "Chaired by PCPO at Zonal HQ"] },
          { title: "SBF & Welfare Heads", color: "#38bdf8", items: ["Technical Education Scholarships", "Medical / Distress Relief & Camps", "Sports, Recreation & Women"] },
          { title: "CLW Incentive Bonus", color: "#f59e0b", items: ["Direct Workers: 100% Bonus", "Essential Indirect (EIW): 80%", "Max Ceiling: 50% of Basic Pay"] },
          { title: "Grievance & Ex-Gratia", color: "#a855f7", items: ["NIVARAN Railway Portal", "CPGRAMS (DARPG 21-Day SLA)", "Ex-Gratia Duty Death: ₹25L-₹45L"] }
        ],
        details: [
          "Time Saved = Allowed Time - Time Taken; bonus is paid on actual hours worked using standard hourly incentive rates.",
          "Railway Institutes & Clubs (Ch. 18 IREM II) operate on self-supporting principles aided by SBF grants."
        ]
      },
      flow: {
        title: "Workshop CLW Incentive Bonus & Welfare Processing Flow",
        subtitle: "From PCO time standards to WISE job card clocking and IPAS payroll credit",
        steps: [
          { stage: "PLANNING", title: "PCO Time Standards", color: "#38bdf8", lines: ["Set Allowed Time per Job", "Classify Direct vs EIW", "Issue Digital Job Card"] },
          { stage: "EXECUTION", title: "Shop Floor Clocking", color: "#10b981", lines: ["Biometric / WISE Tracking", "Record Actual Time Taken", "Compute Time Saved (TS)"] },
          { stage: "COMPUTATION", title: "Bonus & Ceiling Check", color: "#f59e0b", lines: ["(TS / TT) x Rate x Hours", "80% Factor for EIW", "Cap at 50% Basic Pay"] },
          { stage: "AUDIT & PAY", title: "Accounts & IPAS Credit", color: "#a855f7", lines: ["Workshop Accounts Vetting", "Monthly IPAS Salary Credit", "Idle Time Loss Monitoring"] }
        ],
        footer: "Grievance Escalation: Depot S&WI -> NIVARAN Portal -> CPGRAMS -> Pension Adalat",
        details: [
          "Profit-center accountability tracks idle time separately from productive bonus hours in WISE."
        ]
      }
    },
    {
      topic_id: "est_9",
      category: "Establishment Rules • Page 2 (Topic 9)",
      accent: "#a855f7",
      mindmap: {
        title: "Industrial Relations & IR Code 2020 Mind Map",
        desc: "Recognized Federations (AIRF/NFIR), Secret Ballot (35%), PNM (3-tier), PREM (4-tier), JCM, and Industrial Relations Code 2020.",
        centerTitle: "Industrial Relations & IR Code",
        centerSub: "PNM, PREM, JCM & Act 35 of 2020",
        branches: [
          { title: "Union Recognition", color: "#38bdf8", items: ["AIRF & NFIR Federations", "Secret Ballot Election (SBE)", "35% Single Vote Threshold"] },
          { title: "PNM (3-Tier, 1952)", color: "#10b981", items: ["Divisional: DRM (Bi-Monthly)", "Zonal: GM (Quarterly)", "Board Level & Ad-hoc Tribunal"] },
          { title: "PREM & JCM", color: "#f59e0b", items: ["PREM (1977): 4-Tier Productivity", "JCM (1966): Dept & National", "Arbitration Board for Pay/Hours"] },
          { title: "IR Code, 2020", color: "#f43f5e", items: ["Repeals TU 1926, SO 1946, ID 1947", "Universal 14-Day Strike Notice", "Standing Orders >=300 Workers"] }
        ],
        details: [
          "Industrial Relations Code 2020 mandates a 14-day advance notice for strikes/lockouts across ALL industrial establishments.",
          "PNM focuses on staff grievances/conditions; PREM focuses on productivity, safety, and passenger service."
        ]
      },
      flow: {
        title: "3-Tier PNM Escalation & Industrial Dispute Resolution Flow",
        subtitle: "Structured dialogue from Divisional level to Railway Board and JCM",
        steps: [
          { stage: "TIER 1", title: "Divisional PNM", color: "#38bdf8", lines: ["DRM + Sr.DPO + Union", "Meets Every 2 Months", "Local Posting & Welfare"] },
          { stage: "TIER 2", title: "Zonal PNM", color: "#10b981", lines: ["GM + PCPO + Zonal Union", "Meets Quarterly", "Unresolved Div. Items"] },
          { stage: "TIER 3", title: "Railway Board PNM", color: "#f59e0b", lines: ["Board Members + AIRF/NFIR", "National Policy Disputes", "Ad-hoc Tribunal Reference"] },
          { stage: "APEX / STATUTORY", title: "JCM & IR Code 2020", color: "#a855f7", lines: ["JCM National Council", "14-Day Strike Notice Rule", "Conciliation / Tribunal"] }
        ],
        footer: "IR Code 2020 consolidates Trade Unions Act 1926, Industrial Employment (SO) Act 1946 & ID Act 1947",
        details: [
          "No flash strikes are legally permissible under the IR Code 2020 without prior 14-day notice and conciliation."
        ]
      }
    },
    {
      topic_id: "est_10",
      category: "Establishment Rules • Page 2 (Topic 10)",
      accent: "#a855f7",
      mindmap: {
        title: "OSH Code 2020, Social Security Code & RTI Act 2005 Mind Map",
        desc: "Workplace safety, compensation & maternity under new Labour Codes, CIRM Labour Enforcement Officers, and RTI timelines & exemptions.",
        centerTitle: "OSH, Social Security & RTI",
        centerSub: "2020 Labour Codes & RTI Act 2005",
        branches: [
          { title: "OSH Code, 2020", color: "#38bdf8", items: ["Repeals Factories Act 1948 + 12 Acts", "Canteens (>100), Creches (>50)", "Safety Committee & Health Checks"] },
          { title: "Social Security Code", color: "#10b981", items: ["Repeals EC Act 1923, Gratuity 1972", "PTD 60% / Death 50% x Age Factor", "26 Weeks Paid Maternity Leave"] },
          { title: "LEO & Enforcement", color: "#f59e0b", items: ["Labour Enforcement Officers (CIRM)", "Inspector-cum-Facilitator Role", "Minimum Wages & Contract Audit"] },
          { title: "RTI Act, 2005", color: "#f43f5e", items: ["30d Normal | 48h Life & Liberty", "Sec 8: 10 Exemption Clauses", "CPIO -> FAA -> CIC (₹250/day fine)"] }
        ],
        details: [
          "Permanent Total Disablement compensation = 60% x Monthly Wages x Age Factor; Death = 50% x Monthly Wages x Age Factor.",
          "Under RTI Act Sec 20, CIC can impose penalty of ₹250 per day up to ₹25,000 for malafide denial or delay."
        ]
      },
      flow: {
        title: "RTI Act 2005 Processing & Appellate Timeline Flow",
        subtitle: "Statutory clock from Section 6 application to CPIO, FAA, and CIC",
        steps: [
          { stage: "DAY 0", title: "Sec 6 Application", color: "#38bdf8", lines: ["Online rtionline.gov.in / Post", "₹10 Fee (BPL Exempt)", "APIO Adds +5 Days"] },
          { stage: "WITHIN 30 DAYS", title: "CPIO Disposal (Sec 7)", color: "#10b981", lines: ["48 Hours if Life/Liberty", "Check Sec 8 Exemptions", "Sec 11 Third-Party (+10d)"] },
          { stage: "30 DAYS", title: "First Appeal (Sec 19(1))", color: "#f59e0b", lines: ["Filed Before Senior FAA", "Disposal Within 30-45 Days", "Zero Additional Fee"] },
          { stage: "90 DAYS", title: "Second Appeal to CIC", color: "#f43f5e", lines: ["Central Info. Commission", "Binding Disclosure Orders", "Sec 20 Penalty Up to ₹25k"] }
        ],
        footer: "Labour Codes Note: Railway Board E(GP)2026/2/5 mandates reading erstwhile Labour Acts under the 4 Codes",
        details: [
          "If CPIO fails to respond within 30 days, it is treated as Deemed Refusal under Section 7(2) of RTI Act."
        ]
      }
    },
    {
      topic_id: "est_11",
      category: "Establishment Rules • Page 2 (Topic 11)",
      accent: "#38bdf8",
      mindmap: {
        title: "IT in Railway Administration Mind Map",
        desc: "CRIS HRMS, IPAS centralized payroll, e-Office, LIMBS legal tracking, ARPAN pension, CPGRAMS, and ANUBHAV.",
        centerTitle: "IT in Railway Admin",
        centerSub: "HRMS, IPAS, e-Office & Portals",
        branches: [
          { title: "CRIS HRMS Modules", color: "#38bdf8", items: ["e-SR, Leave & e-Pass (UPN)", "APAR/SPARROW & Settlement", "UMID Smart Medical Card"] },
          { title: "IPAS & ARPAN", color: "#10b981", items: ["Centralized Cloud Payroll (IPAS)", "Direct NEFT & Form 16 Sync", "ARPAN Digital Pension & e-PPO"] },
          { title: "Governance & Legal", color: "#f59e0b", items: ["NIC e-Office (e-File & DSC)", "LIMBS (Court Cases & CAT)", "NIVARAN Internal Grievances"] },
          { title: "Citizen & Retiree Portals", color: "#a855f7", items: ["CPGRAMS (DARPG 21-Day SLA)", "ANUBHAV (Retiree Memoirs)", "RTI Online Digital Gateway"] }
        ],
        details: [
          "HRMS + IPAS integration provides single-source-of-truth for employee master data, pay fixation, and PF balances.",
          "UMID (Unique Medical Identity Card) integrates with EMPANELLED hospitals and Railway Health Management (HMIS)."
        ]
      },
      flow: {
        title: "Integrated Digital Railway Administration Pipeline",
        subtitle: "Real-time data flow across HRMS, e-Office, IPAS, LIMBS, and ARPAN",
        steps: [
          { stage: "INPUT", title: "HRMS & e-Office", color: "#38bdf8", lines: ["e-SR & Attendance Updates", "DSC-Signed Sanction Orders", "Online Transfer / Leave"] },
          { stage: "PROCESSING", title: "IPAS Payroll Engine", color: "#10b981", lines: ["Auto Pay Bill & DA/HRA", "Income Tax & NPS/UPS", "Bank Scroll Generation"] },
          { stage: "MONITORING", title: "LIMBS & CPGRAMS", color: "#f59e0b", lines: ["Track CAT / High Court", "21-Day Grievance SLA", "Dashboard Escalation"] },
          { stage: "RETIREMENT", title: "ARPAN & ANUBHAV", color: "#a855f7", lines: ["e-PPO & Settlement Payout", "Pension Revision Sync", "Retiree Knowledge Capture"] }
        ],
        footer: "Legacy Replacement: Replaces decentralized PRIME/AFRES servers and manual paper Service Registers",
        details: [
          "DSC (Digital Signature Certificate) and e-Sign ensure non-repudiation of electronic office orders."
        ]
      }
    },

    // ================= FINANCIAL RULES (Page 3: fin_1 to fin_17) =================
    {
      topic_id: "fin_1",
      category: "Financial Rules • Page 3 (Topic 1)",
      accent: "#10b981",
      mindmap: {
        title: "Parliamentary Control & Canons of Financial Propriety Mind Map",
        desc: "Constitutional Articles 112-117, 265, 266, 148-151, Para 116 IRFC I Canons, Public Accountability, and PAC.",
        centerTitle: "Parliamentary Control & Propriety",
        centerSub: "IRFC I Para 116 & Constitution",
        branches: [
          { title: "Constitutional Articles", color: "#10b981", items: ["Art. 265: No Tax Without Law", "Art. 266(3): Appropriation Must", "Art. 112: Annual Financial Statement"] },
          { title: "Para 116 Canons (4)", color: "#38bdf8", items: ["1. Prudent Man Rule", "2. No Direct/Indirect Advantage", "3. No Benefit to One Section", "4. Allowances Not Source of Profit"] },
          { title: "Legislative Instruments", color: "#f59e0b", items: ["Demand for Grants & Cut Motions", "Appropriation Bill (Art. 114)", "Supplementary / Excess Grants"] },
          { title: "Accountability (PAC)", color: "#a855f7", items: ["22 MPs (15 Lok Sabha + 7 RS)", "C&AG Report Scrutiny (Art. 151)", "Standing Committee on Railways"] }
        ],
        details: [
          "Public Accounts Committee (PAC) has 22 members (15 Lok Sabha, 7 Rajya Sabha) and is traditionally chaired by an Opposition MP.",
          "Para 116 of IRFC Vol. I mirrors Rule 21 of GFR 2017 as the supreme ethical code of railway spending."
        ]
      },
      flow: {
        title: "Parliamentary Authorization & Public Accountability Chain",
        subtitle: "From Consolidated Fund withdrawal sanction to C&AG audit and PAC review",
        steps: [
          { stage: "CONSTITUTION", title: "Consolidated Fund", color: "#38bdf8", lines: ["All Revenue Credited (Art 266)", "No Withdrawal Without Law", "Executive Estimates"] },
          { stage: "LEGISLATURE", title: "Parliamentary Vote", color: "#10b981", lines: ["Demand No. 85 Debate", "Cut Motions Scrutiny", "Appropriation Act Enacted"] },
          { stage: "EXECUTION", title: "Para 116 Propriety", color: "#f59e0b", lines: ["Prudent Spending Bounds", "Associate Finance Vetting", "Exchequer Control"] },
          { stage: "ACCOUNTABILITY", title: "C&AG & PAC Review", color: "#a855f7", lines: ["Statutory Audit (Art 148)", "Reports Tabled (Art 151)", "PAC & ATN Closure"] }
        ],
        footer: "Historical Shift: 1924 Acworth Separation Convention ended in FY 2017-18 via Union Budget merger",
        details: [
          "Even when funds exist in budget, expenditure violating any of the 4 Canons of Para 116 is irregular."
        ]
      }
    },
    {
      topic_id: "fin_2",
      category: "Financial Rules • Page 3 (Topic 2)",
      accent: "#10b981",
      mindmap: {
        title: "Railway Budget, Demand No. 85 & Budgetary Reviews Mind Map",
        desc: "Union Budget merger (2017-18), Demand No. 85, Budget types, August Review, RE/BE, Final Modification, and Vote on Account.",
        centerTitle: "Railway Budget & Reviews",
        centerSub: "IRFC I Ch. III (Paras 301-382)",
        branches: [
          { title: "Budget Architecture", color: "#10b981", items: ["Merged in Union Budget (2017-18)", "Single Demand No. 85", "No Dividend Liability to Gen Rev"] },
          { title: "Types of Budgets", color: "#38bdf8", items: ["Revenue vs Capital Budget", "Performance & Outcome Budget", "Zero-Based & Gender Budgeting"] },
          { title: "3 Mandatory Reviews", color: "#f59e0b", items: ["August Review (Apr-Jul Actuals)", "RE / BE (Nov-Dec Submissions)", "Final Modification (Feb-Mar)"] },
          { title: "Special Grants", color: "#a855f7", items: ["Vote on Account (Art. 116)", "Supplementary Grant (Art. 115)", "Excess Grant (Post-PAC Vet)"] }
        ],
        details: [
          "August Review (Para 352) is the earliest formal mid-year appraisal comparing April-June/July actuals to budget proportion.",
          "Final Modification (Para 371) in February-March surrenders unutilized funds or seeks final reappropriations before March 31."
        ]
      },
      flow: {
        title: "Annual Railway Budget & Review Calendar Cycle",
        subtitle: "Sequential financial cycle from April execution through August Review, RE/BE, and Final Modification",
        steps: [
          { stage: "APR - JUL", title: "Execution & August Review", color: "#38bdf8", lines: ["Monthly Proportionate Watch", "August Review (Para 352)", "Early Surrender / Excess Flag"] },
          { stage: "OCT - DEC", title: "RE & Next BE Framing", color: "#10b981", lines: ["Revised Estimates (Current Yr)", "Budget Estimates (Next Yr)", "MoF Pre-Budget Meetings"] },
          { stage: "FEB 1", title: "Union Budget & FM", color: "#f59e0b", lines: ["Demand No. 85 Presentation", "Final Modification (Para 371)", "Appropriation Bill Passed"] },
          { stage: "MAR 31", title: "Year-End Closing", color: "#a855f7", lines: ["No Rush of March Spending", "Lapse of Unspent Grants", "Appropriation Accounts"] }
        ],
        footer: "Budget Merger: Replaced 16 separate Railway Demands with Single Demand No. 85 (Ministry of Railways)",
        details: [
          "Grants lapse strictly on March 31; unspent capital or revenue authority cannot be carried forward automatically."
        ]
      }
    },
    {
      topic_id: "fin_3",
      category: "Financial Rules • Page 3 (Topic 3)",
      accent: "#10b981",
      mindmap: {
        title: "Allocation, Expenditure Classification & Operating Ratio Mind Map",
        desc: "Capital vs Revenue allocation, Abstracts A-L, Plan Heads 11-65, Exchequer Control, Responsibility Accounting & Operating Ratio.",
        centerTitle: "Allocation & Operating Ratio",
        centerSub: "IRFC I Ch. IV & IRFC II",
        branches: [
          { title: "Capital Funds", color: "#10b981", items: ["Capital (New Assets)", "DRF (Replacements) & DF", "RRSK (Safety) & OLWR"] },
          { title: "Revenue Abstracts", color: "#38bdf8", items: ["Abstracts A to L (Demand 3-13)", "Primary Units (01 Salaries...)", "8-Digit IPAS Allocation Code"] },
          { title: "Capital Plan Heads", color: "#f59e0b", items: ["11 New Lines | 15 Doubling", "21 Rolling Stock | 33 Signaling", "41 M&P | 42 Workshops"] },
          { title: "Controls & KPIs", color: "#a855f7", items: ["Operating Ratio = (TWE/GTR)x100", "Exchequer Cash Authorization", "Responsibility Accounting"] }
        ],
        details: [
          "Operating Ratio below 100% indicates net working surplus; above 100% means working expenses exceed gross traffic receipts.",
          "Exchequer Control restricts actual cash outgo (cheques/NEFT) to the monthly/quarterly Cash Authorization issued by Railway Board."
        ]
      },
      flow: {
        title: "8-Digit Allocation Coding & Exchequer Control Flow",
        subtitle: "How every rupee spent is classified, checked against cash authorization, and measured in Operating Ratio",
        steps: [
          { stage: "CLASSIFY", title: "Capital vs Revenue", color: "#38bdf8", lines: ["Apply IRFC I Ch. IV Rules", "New Asset -> Capital/DF/RRSK", "Maintenance -> Revenue Abs A-L"] },
          { stage: "CODE", title: "8-Digit Allocation", color: "#10b981", lines: ["Demand / Sub-Head / Plan Head", "Primary Unit (01-99)", "Responsibility Center Tag"] },
          { stage: "CHECK", title: "Exchequer Control", color: "#f59e0b", lines: ["Verify Budget Availability", "Check RB Cash Authorization", "IPAS Electronic Bill Pass"] },
          { stage: "MEASURE", title: "Financial Results", color: "#a855f7", lines: ["Compute TWE vs GTR", "Derive Operating Ratio %", "Route-Wise Profitability"] }
        ],
        footer: "Formula: Operating Ratio = (Ordinary Working Expenses + DRF + Pension Appropriation) / Gross Traffic Receipts x 100",
        details: [
          "RRSK (Rashtriya Rail Sanraksha Kosh) finances critical track renewal, bridge, and signaling safety replacements."
        ]
      }
    },
    {
      topic_id: "fin_4",
      category: "Financial Rules • Page 3 (Topic 4)",
      accent: "#10b981",
      mindmap: {
        title: "Works Programme, Estimates & DCF Justification Mind Map",
        desc: "Surveys (RES/PS/FLS/TS), Abstract/Detailed/Revised estimates, DCF/IRR (10% ROR), Pink Book, LAW Book, and Reappropriation.",
        centerTitle: "Works Programme & Estimates",
        centerSub: "IRFC I Ch. V-VI & IRPSM",
        branches: [
          { title: "Railway Surveys", color: "#38bdf8", items: ["Reconnaissance (RES)", "Preliminary & Traffic Survey", "Final Location Survey (FLS)"] },
          { title: "DCF & ROR (>=10%)", color: "#10b981", items: ["Discounted Cash Flow (NPV=0)", "Min 10% ROR Benchmark", "Waived for Safety / Strategic"] },
          { title: "Types of Estimates", color: "#f59e0b", items: ["Abstract (Pink Book Entry)", "Detailed (Technical Sanction)", "Revised (>10% Excess) & Completion"] },
          { title: "Sanction & Control", color: "#a855f7", items: ["Pink Book (>₹2.5 Cr - RB)", "LAW Book (₹50L-₹2.5 Cr - GM)", "Reappropriation & IRPSM"] }
        ],
        details: [
          "Material Modification (change in scope/route) requires fresh competent sanction even if total cost remains within estimate.",
          "Completion Report must be prepared within 6 months of work completion."
        ]
      }
    },
    {
      topic_id: "fin_5",
      category: "Financial Rules • Page 3 (Topic 5)",
      accent: "#10b981",
      mindmap: {
        title: "Stores Financial Control & Inventory Analysis Mind Map",
        desc: "Stores Code, ABC/VED/FSN selective control, EOQ Wilson formula, Turnover Ratio (TOR), Stock Verification, and iMMS/UDM.",
        centerTitle: "Stores & Inventory Control",
        centerSub: "IRFC I Ch. XVII & Stores Code",
        branches: [
          { title: "Selective Analysis", color: "#38bdf8", items: ["ABC: Value (70/20/10% Rule)", "VED: Vital, Essential, Desirable", "FSN: Fast, Slow, Non-Moving"] },
          { title: "Financial Metrics", color: "#10b981", items: ["TOR = (Closing/Issues) x 100", "Lower TOR = Better Efficiency", "EOQ = sqrt(2DS / H)"] },
          { title: "Accounts & Verification", color: "#f59e0b", items: ["Priced Ledger & Stores Suspense", "Accounts Stock Verifier Audits", "Survey Committee (Scrap/Surplus)"] },
          { title: "Digital Stores Stack", color: "#a855f7", items: ["iMMS (Depot & HQ Procure)", "UDM (5,000+ User Depots)", "IREPS & GeM Integration"] }
        ],
        details: [
          "Category 'A' items (~10% of SKUs accounting for ~70% of annual issue value) receive tightest safety-stock and frequent review.",
          "Combining ABC with VED (3x3 matrix) prioritizes Vital + High-Value (AV) spares."
        ]
      },
      flow: {
        title: "Stores Procurement, Inventory Control & Stock Audit Flow",
        subtitle: "End-to-end lifecycle from demand recoupment in iMMS/UDM to stock verification",
        steps: [
          { stage: "FORECAST", title: "AAC & Selective Check", color: "#38bdf8", lines: ["Compute Annual Consumption", "Apply ABC / VED / EOQ", "Trigger Recoupment (iMMS)"] },
          { stage: "PROCURE", title: "IREPS / GeM Ordering", color: "#10b981", lines: ["e-Tender / GeM Order", "Material Receipt & RITES", "Create Receipt Note (RNote)"] },
          { stage: "ISSUE", title: "Depot & UDM Control", color: "#f59e0b", lines: ["Barcoded Issue to Consignee", "Debit Consuming Head", "Monitor Non-Moving Items"] },
          { stage: "AUDIT", title: "Stock Verification & TOR", color: "#a855f7", lines: ["Physical Verification (Accts)", "Survey Unserviceable Scrap", "Compute Annual TOR %"] }
        ],
        footer: "Stores Suspense (Capital) clears when materials are issued to Revenue or Capital work heads",
        details: [
          "Stock Verifiers work independently under the Accounts Department (PFA) to prevent depot-level collusion."
        ]
      }
    },
    {
      topic_id: "fin_6",
      category: "Financial Rules • Page 3 (Topic 6)",
      accent: "#f59e0b",
      mindmap: {
        title: "Workshop Costing, WMS & Oncost Charges Mind Map",
        desc: "Workshop Manufacturing Suspense (WMS), Job/Route cards, Shop/General/Proforma Oncost, and WISE integration.",
        centerTitle: "Workshop Costing & WMS",
        centerSub: "IRFC I Ch. XV & Accounts Code XIII",
        branches: [
          { title: "WMS Account", color: "#f59e0b", items: ["Capital Suspense Head", "Holds Labor + Material + Oncost", "Cleared on Job Completion"] },
          { title: "3 Oncost Tiers", color: "#38bdf8", items: ["Shop Oncost (Shop Indirect)", "General Oncost (WM, Power, PCO)", "Proforma Oncost (Interest/Depr)"] },
          { title: "Job Costing Docs", color: "#10b981", items: ["Work Order (POH/IOH/Mfg)", "Job Card & Route Card", "Material Requisition Indents"] },
          { title: "WISE & Cost Control", color: "#a855f7", items: ["WISE Digital Job Costing", "Idle Time & Incentive Check", "Unit Cost Benchmarking (POH)"] }
        ],
        details: [
          "Proforma Oncost (depreciation, interest on capital, pensionary charges) is added for outside/private/deposit jobs, NOT routine railway jobs.",
          "WMS must maintain near-zero unadjusted overdue work orders."
        ]
      },
      flow: {
        title: "Workshop Manufacturing Suspense (WMS) Job Costing Flow",
        subtitle: "Accumulation of direct and indirect costs into WMS and clearance to final heads",
        steps: [
          { stage: "INITIATE", title: "Work Order & Estimate", color: "#38bdf8", lines: ["Open Work Order in WISE", "Verify Budget Allocation", "Issue Route & Job Cards"] },
          { stage: "ACCUMULATE", title: "Direct Debits to WMS", color: "#10b981", lines: ["Direct Labor (Clocked Hours)", "CLW Incentive Bonus", "Direct Stores Indents (UDM)"] },
          { stage: "ABSORB", title: "Apply Oncost %", color: "#f59e0b", lines: ["Add Shop Oncost %", "Add General Oncost %", "Proforma (If Deposit Work)"] },
          { stage: "CLEAR", title: "Outturn & WMS Credit", color: "#a855f7", lines: ["Coach/Loco POH Dispatch", "Debit Client / Revenue Head", "Clear WMS Suspense Balance"] }
        ],
        footer: "Formula: Shop Oncost % = (Total Shop Indirect Expenses / Total Direct Labor Cost of Shop) x 100",
        details: [
          "Workshop Accounts Officer (WAO) exercises independent financial control over labor, stores, and oncost recovery."
        ]
      }
    },
    {
      topic_id: "fin_7",
      category: "Financial Rules • Page 3 (Topic 7)",
      accent: "#10b981",
      mindmap: {
        title: "Tenders, Contracts, GCC 2022, M&P & RSP Mind Map",
        desc: "Open/Limited/Single tenders, Two-Packet, IREPS e-RA, EMD/PG/SD, Variation +/-25%, M&P Programme, and Rolling Stock Programme.",
        centerTitle: "Tenders, GCC 2022 & M&P/RSP",
        centerSub: "GCC 2022, IRFC I Ch. VII & SOP",
        branches: [
          { title: "Tender Types & Modes", color: "#38bdf8", items: ["Open (Default), Limited, Single", "Two-Packet (Tech + Financial)", "IREPS e-Tendering & e-RA"] },
          { title: "Securities (GCC 2022)", color: "#10b981", items: ["EMD (Bid Security)", "PG: 5% Before Agreement", "SD: 5% (@10% per Running Bill)"] },
          { title: "Contract Execution", color: "#f59e0b", items: ["Variation: Up to +25% at Rate", "PVC for Contracts >12 Months", "e-MB & Liquidated Damages"] },
          { title: "M&P & RSP Programmes", color: "#a855f7", items: ["M&P (Plan Head 41): COFMOW", "RSP (Plan Head 21): Locos/Coaches", "Annual Pink Book Sanction"] }
        ],
        details: [
          "Performance Guarantee (PG) is 5% of contract value and is released after physical completion; SD (5%) is held during Defect Liability Period.",
          "Variations beyond +25% (up to +50% with higher sanction) require rate negotiation and Associate Finance concurrence."
        ]
      },
      flow: {
        title: "IREPS e-Tendering & Contract Execution Flow (GCC 2022)",
        subtitle: "Transparent procurement from NIT publication to LoA, e-MB billing, and DLP closure",
        steps: [
          { stage: "STAGE 1", title: "NIT & Two-Packet Bid", color: "#38bdf8", lines: ["Publish on IREPS + Online EMD", "Packet A: Tech Eligibility", "Packet B: Financial / e-RA"] },
          { stage: "STAGE 2", title: "Tender Committee & LoA", color: "#10b981", lines: ["TC Financial Evaluation", "Competent Authority (SOP)", "Issue LoA + Collect 5% PG"] },
          { stage: "STAGE 3", title: "Execution & Billing", color: "#f59e0b", lines: ["Execute Contract Agreement", "e-MB Measurement & PVC", "Deduct 10% SD (Cap 5%)"] },
          { stage: "STAGE 4", title: "Completion & Release", color: "#a855f7", lines: ["Release 5% PG on Completion", "Defect Liability Period (DLP)", "Final Bill & SD Refund"] }
        ],
        footer: "M&P = Machinery & Plant (PH-41) | RSP = Rolling Stock Programme (PH-21) | PAC = Proprietary Article Certificate",
        details: [
          "Single tender to a private firm on PAC requires strict proprietary justification and high-level Model SOP approval."
        ]
      }
    },
    {
      topic_id: "fin_8",
      category: "Financial Rules • Page 3 (Topic 8)",
      accent: "#f43f5e",
      mindmap: {
        title: "Audit Objections, Draft Paras & PAC Mind Map",
        desc: "Internal Check vs Statutory Audit (C&AG/PDA), Audit Note to Draft Para escalation, timelines, ATNs, and APMS.",
        centerTitle: "Audit Objections & Draft Paras",
        centerSub: "IR Accounts Code I Ch. IV",
        branches: [
          { title: "Dual Audit System", color: "#38bdf8", items: ["Internal Audit: PFA / Accounts", "Statutory Audit: C&AG / PDA", "Art. 148-151 Constitutional Mandate"] },
          { title: "Escalation Ladder", color: "#f59e0b", items: ["Audit Note -> Part II IR", "Part I IR -> Special Letter", "Draft Para -> C&AG Report -> PAC"] },
          { title: "Statutory Timelines", color: "#f43f5e", items: ["Part II IR: 3 Weeks Reply", "Part I IR: 4 Weeks Reply", "Draft Para: 6 Weeks (GM/PFA)"] },
          { title: "Resolution & ATN", color: "#10b981", items: ["APMS Online Para Tracking", "Action Taken Notes (ATN) to PAC", "Recovery / Systemic Correction"] }
        ],
        details: [
          "Draft Paras must be responded to within 6 weeks; unresolved paras get printed in the C&AG Union Audit Report laid before Parliament.",
          "Action Taken Notes (ATN) on PAC recommendations require vetting by C&AG before submission to Lok Sabha Secretariat."
        ]
      },
      flow: {
        title: "Audit Objection Escalation & PAC Settlement Flow",
        subtitle: "Time-bound progression from field inspection to C&AG Draft Para and Parliament PAC",
        steps: [
          { stage: "FIELD AUDIT", title: "Inspection Report (IR)", color: "#38bdf8", lines: ["Audit Note / Part II (Minor)", "Part I IR (Serious Irregularity)", "Reply in 3 to 4 Weeks"] },
          { stage: "ESCALATION", title: "Special Letter -> Draft Para", color: "#f59e0b", lines: ["Issued by PDA to GM/PFA", "6-Week Mandatory Verification", "Fact Sheet Agreement"] },
          { stage: "PARLIAMENT", title: "C&AG Report & PAC", color: "#f43f5e", lines: ["Tabled in Parliament (Art 151)", "PAC Oral Evidence (CRB/FC)", "PAC Recommendations Issued"] },
          { stage: "CLOSURE", title: "ATN & APMS Settlement", color: "#10b981", lines: ["Draft ATN Vetted by C&AG", "Systemic Circular / Recovery", "Drop Para in APMS"] }
        ],
        footer: "APMS (Audit Para Monitoring System) enforces strict digital tracking across Zonal Railways & Board",
        details: [
          "Timely factual replies at the Part II / Part I IR stage prevent escalation into prestigious Parliamentary Draft Paras."
        ]
      }
    },
    {
      topic_id: "fin_9",
      category: "Financial Rules • Page 3 (Topic 9)",
      accent: "#38bdf8",
      mindmap: {
        title: "Delegation of Powers & Model SOP 2018 Mind Map",
        desc: "Uniform Zonal SOP 2018 across 5 parts, GM/PHOD/DRM/Branch officer tiers, Associate Finance concurrence, and non-redelegable powers.",
        centerTitle: "Model SOP 2018",
        centerSub: "IRFC I (104-108) & Transformation Cell",
        branches: [
          { title: "5 Parts of Model SOP", color: "#38bdf8", items: ["Part A: Works | Part B: Medical", "Part C: Misc | Part D: Stores", "Part E: Establishment Matters"] },
          { title: "Authority Hierarchy", color: "#10b981", items: ["General Manager (GM)", "PHOD / CHOD & DRM / ADRM", "JAG/Sr.Scale & Assistant Scale"] },
          { title: "Associate Finance Role", color: "#f59e0b", items: ["Mandatory Financial Concurrence", "GM Can Overrule (Record Reasons)", "Report Overruling to RB/Audit"] },
          { title: "Non-Redelegable Limits", color: "#f43f5e", items: ["Creation of Permanent Posts", "Write-Offs Beyond Ceiling", "Single Tenders Above Threshold"] }
        ],
        details: [
          "Model SOP 2018 replaced fragmented zonal SOPs with a single uniform pan-Indian Railways delegation framework.",
          "When an executive authority exercises powers where Finance concurrence is specified, overriding Finance requires GM's recorded reasons."
        ]
      },
      flow: {
        title: "Financial Concurrence & Delegated Sanction Flow",
        subtitle: "Decision path through Executive Officer, Associate Finance, and Competent Authority",
        steps: [
          { stage: "PROPOSAL", title: "Originate & Quantify", color: "#38bdf8", lines: ["Identify Model SOP Item", "Check Budget & Allocation", "Prepare Financial Implication"] },
          { stage: "VETTING", title: "Associate Finance", color: "#10b981", lines: ["Verify Propriety (Para 116)", "Check Estimate / Tender Rules", "Accord or Return With Query"] },
          { stage: "SANCTION", title: "Competent Authority", color: "#f59e0b", lines: ["Asst / JAG / DRM / PHOD / GM", "GM Overrule Rule (Recorded)", "RB Approval if Beyond GM"] },
          { stage: "AUDIT", title: "Execution & Record", color: "#a855f7", lines: ["Issue Sanction Memo", "Pin in IPAS / IREPS", "Subject to Internal/C&AG Audit"] }
        ],
        footer: "Core Principle: No officer can split a proposal to bring it within lower delegated financial limits",
        details: [
          "Splitting of works or indents to bypass higher sanctioning authority or finance concurrence is a serious financial irregularity."
        ]
      }
    },
    {
      topic_id: "fin_10",
      category: "Financial Rules • Page 3 (Topic 10)",
      accent: "#f43f5e",
      mindmap: {
        title: "Losses, Frauds & Embezzlements Mind Map",
        desc: "Classification of losses, Para 202 mandatory reporting (>₹50,000), investigation, recovery under D&A, and write-off limits.",
        centerTitle: "Losses, Frauds & Write-Off",
        centerSub: "IRFC I Ch. II (Paras 201-225)",
        branches: [
          { title: "Loss Categories", color: "#f43f5e", items: ["Cash / Treasure Defalcation", "Stores Shortage & Pilferage", "Revenue / Freight Leakage"] },
          { title: "Para 202 Reporting", color: "#f59e0b", items: ["Threshold: Exceeding ₹50,000", "Immediate Report to RB & PDA", "Serious Fraud -> Vigilance / CBI"] },
          { title: "Inquiry & Recovery", color: "#38bdf8", items: ["Joint Departmental Fact-Finding", "Fix Systemic & Individual Fault", "Recovery via RS (D&A) Rules"] },
          { title: "Write-Off Rules", color: "#10b981", items: ["SOP Ceiling per Authority Tier", "No Write-Off Before Action", "VCIS Digital Case Tracking"] }
        ],
        details: [
          "Under Para 202 IRFC I, any loss of cash, stores, or public money exceeding ₹50,000 must be promptly reported to Railway Board and PDA.",
          "Losses due to negligence cannot be written off without initiating disciplinary action against responsible staff."
        ]
      },
      flow: {
        title: "Loss Detection, Reporting, Investigation & Regularization Flow",
        subtitle: "Mandatory statutory sequence under IRFC Vol. I Chapter II",
        steps: [
          { stage: "DETECT", title: "Discover & Freeze", color: "#f43f5e", lines: ["Cash Check / Stock Verifier", "Secure Ledgers & Digital Logs", "Suspend Suspect if Fraud"] },
          { stage: "REPORT", title: "Para 202 Intimation", color: "#f59e0b", lines: ["Notify PFA & GM Immediately", ">₹50,000 -> Report RB & PDA", "Refer Fraud to CBI / Police"] },
          { stage: "INVESTIGATE", title: "Inquiry & Accountability", color: "#38bdf8", lines: ["Joint Inquiry Committee", "Quantify Net Loss Value", "Initiate DAR Recovery Action"] },
          { stage: "REGULARIZE", title: "Recovery or Write-Off", color: "#10b981", lines: ["Effect Pay/Gratuity Recovery", "Competent Finance Write-Off", "Patch Systemic Control Gap"] }
        ],
        footer: "Digital Safeguard: VCIS + IPAS Maker-Checker + PFMS Audit Trail prevent duplicate/ghost bills",
        details: [
          "Prompt internal check of receipts and disbursements (Accounts Code I Ch. IX) is the first line of defense against defalcation."
        ]
      }
    },
    {
      topic_id: "fin_11",
      category: "Financial Rules • Page 3 (Topic 11)",
      accent: "#38bdf8",
      mindmap: {
        title: "General Financial Rules (GFR 2017) & Procurement Mind Map",
        desc: "Rule 144 principles, Rule 144(xi) border restriction, Rule 149 GeM, Rule 153 MSE 25% quota, and Make in India Order 2017.",
        centerTitle: "GFR 2017 & Public Procurement",
        centerSub: "Rules 144-175, MSE & MII",
        branches: [
          { title: "Core Rules (144-149)", color: "#38bdf8", items: ["Rule 144: Fairness & Efficiency", "Rule 144(xi): Land Border Security", "Rule 149: Mandatory GeM Portal"] },
          { title: "MSE Policy (Rule 153)", color: "#10b981", items: ["25% Mandatory Annual Target", "4% SC/ST + 3% Women MSEs", "EMD Exemption & 15% L1+15% Match"] },
          { title: "Make in India (DPIIT)", color: "#f59e0b", items: ["Class-I Local: >=50% Content", "Class-II Local: 20% to <50%", "No Global Tender <= ₹200 Cr"] },
          { title: "Procurement Modes", color: "#a855f7", items: ["Quality & Cost Based (QCBS)", "Consultancy vs Non-Consultancy", "Two-Stage / E-Publishing"] }
        ],
        details: [
          "Rule 144(xi) restricts bidders from countries sharing a land border with India unless registered with the DPIIT Competent Authority.",
          "Global Tender Enquiries (GTE) below ₹200 Crore are prohibited without Department of Expenditure exemption."
        ]
      },
      flow: {
        title: "GFR 2017 Statutory Compliance Gate Flow",
        subtitle: "Mandatory checks applied to every Railway public procurement tender",
        steps: [
          { stage: "GATE 1", title: "GeM Availability (R.149)", color: "#38bdf8", lines: ["Search GeM Catalogue First", "If Absent, Download GAR ID", "Proceed to IREPS Outside GeM"] },
          { stage: "GATE 2", title: "MII & Border Check", color: "#10b981", lines: ["Apply Rule 144(xi) Declaration", "Prefer Class-I Local (>=50%)", "No GTE Under ₹200 Crore"] },
          { stage: "GATE 3", title: "MSE Benefits (R.153)", color: "#f59e0b", lines: ["Waive Tender Fee & EMD", "L1+15% Purchase Preference", "Track 25% / 4% / 3% Quotas"] },
          { stage: "GATE 4", title: "Award & Transparency", color: "#a855f7", lines: ["Publish Award on CPP / IREPS", "Verify Integrity Pact", "Process Payment via IPAS"] }
        ],
        footer: "Rule 21 GFR 2017 matches Para 116 IRFC Vol. I for Standards of Financial Propriety",
        details: [
          "GeM Availability Report & Past Transaction Summary (GARPTS) is mandatory before floating non-GeM tenders for common goods."
        ]
      }
    },
    {
      topic_id: "fin_12",
      category: "Financial Rules • Page 3 (Topic 12)",
      accent: "#10b981",
      mindmap: {
        title: "Government e-Marketplace (GeM) Mind Map",
        desc: "Rule 149 mandate, procurement slabs (₹25k / ₹5L / >₹5L), L1 comparison, Custom/BOQ Bids, e-RA, and GeM-IREPS-IPAS integration.",
        centerTitle: "GeM & Railway Procurement",
        centerSub: "Rule 149 GFR & GeM 4.0",
        branches: [
          { title: "Financial Slabs", color: "#10b981", items: ["Up to ₹25,000: Direct Purchase", "₹25k - ₹5L: L1 Among Min 3 OEMs", "Above ₹5L: Mandatory Bid / e-RA"] },
          { title: "Bidding Instruments", color: "#38bdf8", items: ["Catalogue Bid & Custom Bid", "BOQ Based Bid & Bunching", "e-Reverse Auction (e-RA)"] },
          { title: "Compliance & Controls", color: "#f59e0b", items: ["GARPTS Before Non-GeM Buy", "Reasonability of Rates Certificate", "No Splitting to Evade Slabs"] },
          { title: "Railway Integration", color: "#a855f7", items: ["GeM <-> IREPS <-> UDM Link", "CRAC (Consignee Receipt)", "10-Day Payment SLA via IPAS"] }
        ],
        details: [
          "After Consignee Receipt and Acceptance Certificate (CRAC) generation, payment must be processed within 10 calendar days to avoid 1% monthly interest.",
          "GeM-IREPS integration passes Contract Orders directly into UDM/IPAS."
        ]
      },
      flow: {
        title: "GeM 4.0 End-to-End Procurement & CRAC Payment Flow",
        subtitle: "Paperless workflow from demand creation to CRAC acceptance and 10-day IPAS payment",
        steps: [
          { stage: "DEMAND", title: "Select GeM Mode", color: "#38bdf8", lines: ["<=₹25k Direct | <=₹5L L1 (3)", ">₹5L Formal Bid / Custom Bid", "Check MII & MSE Filters"] },
          { stage: "ORDER", title: "GeM Contract & Dispatch", color: "#10b981", lines: ["Evaluate Technical & Price", "Generate GeM Contract Order", "Sync with IREPS / UDM"] },
          { stage: "RECEIPT", title: "Inspection & CRAC", color: "#f59e0b", lines: ["Verify Quantity & Spec", "Generate PRC Within 48 Hrs", "Issue CRAC Within 10 Days"] },
          { stage: "PAYMENT", title: "IPAS / PFMS Settlement", color: "#a855f7", lines: ["Auto-Push Bill to IPAS", "Deduct GST TDS (Sec 51)", "Pay Vendor Within 10 Days"] }
        ],
        footer: "Mandatory Mandate: Rule 149 of GFR 2017 makes GeM compulsory for all available goods & services",
        details: [
          "PRC (Provisional Receipt Certificate) records physical arrival; CRAC authorizes final bill release."
        ]
      }
    },
    {
      topic_id: "fin_13",
      category: "Financial Rules • Page 3 (Topic 13)",
      accent: "#38bdf8",
      mindmap: {
        title: "Classification of Railway Revenue & Traffic Accounts Mind Map",
        desc: "4 Revenue Pillars (Passenger, Freight, Other Coaching, Sundry), Station Balance Sheet, Traffic Book, and Inter-Zonal Apportionment.",
        centerTitle: "Railway Revenue & Traffic Accts",
        centerSub: "IR Accounts Code II & IRFC II",
        branches: [
          { title: "4 Revenue Pillars", color: "#38bdf8", items: ["1. Goods / Freight (~65-70%)", "2. Passenger (~25%)", "3. Other Coaching (Parcel/Luggage)", "4. Sundry Other (Catering/Ad/Rent)"] },
          { title: "Station Accounting", color: "#10b981", items: ["Station Balance Sheet (Debits/Cr)", "PRS / UTS / FOIS e-RR Returns", "Cash Remittance Note (CRN)"] },
          { title: "Traffic Accounts Office", color: "#f59e0b", items: ["Traffic Book (Gross Earnings)", "Suspense: Traffic Account / Station", "TAMS Automated Audit"] },
          { title: "Apportionment", color: "#a855f7", items: ["Through-Traffic Route Split", "Originating / Terminating / Via", "Reserve / Remittance to RBI"] }
        ],
        details: [
          "Goods (Freight) accounts for ~65-70% of Indian Railways' Gross Traffic Receipts, cross-subsidizing Passenger operations.",
          "Variation in Traffic Suspense adjusts Gross Earnings to arrive at Gross Traffic Receipts (GTR)."
        ]
      },
      flow: {
        title: "Station Earnings to Traffic Book & GTR Compilation Flow",
        subtitle: "How station ticket & freight collections flow into Zonal Traffic Accounts and Operating Ratio",
        steps: [
          { stage: "STATION", title: "Collection & e-RR/UTS", color: "#38bdf8", lines: ["PRS/UTS Ticketing & FOIS e-RR", "Bank Remittance via SBI/RBI", "Submit Station Balance Sheet"] },
          { stage: "CHECK", title: "TAMS Audit & Checking", color: "#10b981", lines: ["Verify Fares & Freight Rates", "Reconcile Under/Overcharges", "Match Bank Scroll Receipts"] },
          { stage: "APPORTION", title: "Inter-Zonal Division", color: "#f59e0b", lines: ["Split Multi-Zone Traffic", "Distance / Terminal Shares", "Adjust Zonal Transfer Credits"] },
          { stage: "LEDGER", title: "Traffic Book -> GTR", color: "#a855f7", lines: ["Compile Gross Earnings", "Add Variation in Suspense", "Feed Gross Traffic Receipts"] }
        ],
        footer: "GTR = Gross Earnings (Passenger + Goods + Other Coaching + Sundry) + Variation in Traffic Suspense",
        details: [
          "Station Outstandings (uncollected freight/demurrage) are tracked rigorously through Traffic Suspense accounts."
        ]
      }
    },
    {
      topic_id: "fin_14",
      category: "Financial Rules • Page 3 (Topic 14)",
      accent: "#38bdf8",
      mindmap: {
        title: "IT Applications in Railway Finance & Accounts Mind Map",
        desc: "IPAS, IREPS, UDM, FIMS, TAMS, e-MB, PFMS, and TSA real-time financial integration.",
        centerTitle: "Railway Finance IT Ecosystem",
        centerSub: "IPAS, IREPS, UDM, TAMS & PFMS",
        branches: [
          { title: "IPAS Core", color: "#38bdf8", items: ["Centralized Payroll & Bills", "CO6/CO7 Passing & Ledgers", "GST / TDS & Form 16 Automation"] },
          { title: "IREPS & UDM", color: "#10b981", items: ["e-Tendering & e-Auction (IREPS)", "e-MB (Electronic Measurement)", "UDM (5,000+ User Depots)"] },
          { title: "Revenue & MIS", color: "#f59e0b", items: ["TAMS (Traffic Accounts)", "FIMS (Financial Info MIS)", "WISE (Workshop Job Costing)"] },
          { title: "Treasury Sync", color: "#a855f7", items: ["PFMS (Public Fin Mgmt System)", "RBI e-Kuber Direct Credit", "ARPAN Pension Integration"] }
        ],
        details: [
          "IPAS replaced decentralized legacy PRIME (Payroll) and AFRES (Accounting) applications across all Zonal Railways and PUs.",
          "End-to-end digital pipeline eliminates manual bill registers and physical cheque signing."
        ]
      },
      flow: {
        title: "Digital Financial Pipeline: UDM / IREPS -> IPAS -> PFMS -> RBI",
        subtitle: "Zero-paper transaction flow from procurement or payroll to RBI bank settlement",
        steps: [
          { stage: "ORIGIN", title: "IREPS / HRMS / UDM", color: "#38bdf8", lines: ["e-MB Contractor Bill (IREPS)", "HRMS Attendance/Pay Changes", "Vendor e-Invoice Upload"] },
          { stage: "INTERNAL CHECK", title: "IPAS Maker-Checker", color: "#10b981", lines: ["Budget & Allocation Check", "Auto GST-TDS & IT-TDS", "Generate CO6 / CO7 Pass Order"] },
          { stage: "CLEARANCE", title: "PFMS Gateway", color: "#f59e0b", lines: ["Digital Signature Validation", "TSA / Cash Auth Verification", "Transmit Payment File"] },
          { stage: "SETTLEMENT", title: "RBI e-Kuber Credit", color: "#a855f7", lines: ["NEFT/RTGS to Vendor/Staff", "Auto Bank Reconciliation", "Real-Time Ledger Posting"] }
        ],
        footer: "Legacy Retired: PRIME, AFRES, MMIS & paper Measurement Books replaced by centralized CRIS/CGA portals",
        details: [
          "Maker-Checker-Approver role separation in IPAS enforces strict internal audit prior to payment release."
        ]
      }
    },
    {
      topic_id: "fin_15",
      category: "Financial Rules • Page 3 (Topic 15)",
      accent: "#f59e0b",
      mindmap: {
        title: "GST & Income Tax Matters in Railways Mind Map",
        desc: "State-wise Railway GSTINs, GST rates (5%/18%), ITC, RCM, Sec 51 GST-TDS (2%), and Income Tax TDS (Sec 192, 194C, 194J).",
        centerTitle: "Taxation: GST & Income Tax",
        centerSub: "CGST Act 2017 & IT Act 1961",
        branches: [
          { title: "GST Architecture", color: "#f59e0b", items: ["State-Wise Railway GSTINs", "5% AC Passenger & Freight", "18% Catering, Ads & Works"] },
          { title: "ITC & Reverse Charge", color: "#38bdf8", items: ["Input Tax Credit (GSTR-2B Match)", "RCM: Legal Fees, GTA, Renting", "GSTR-1, GSTR-3B, GSTR-7"] },
          { title: "GST TDS (Sec 51)", color: "#10b981", items: ["Threshold: Contract > ₹2.5 Lakhs", "Rate: 2% (1% CGST+1% SGST/2% IGST)", "Deposit by 10th of Next Month"] },
          { title: "Income Tax TDS", color: "#a855f7", items: ["Sec 192: Staff Salaries (Form 16)", "Sec 194C: Contractors (1% / 2%)", "Sec 194J: Prof/Tech (10% / 2%)"] }
        ],
        details: [
          "Section 51 GST TDS applies when total contract value exceeds ₹2,50,000 (excluding GST).",
          "Section 194C contractor TDS is 1% for Individuals/HUFs and 2% for Companies/Firms (threshold ₹30k single / ₹1L annual)."
        ]
      },
      flow: {
        title: "IPAS Tax Deduction, Deposit & Return Filing Flow",
        subtitle: "Monthly statutory compliance for GST TDS (Sec 51) and Income Tax TDS",
        steps: [
          { stage: "BILL PASS", title: "Invoice & Threshold Check", color: "#38bdf8", lines: ["Verify Vendor GSTIN & PAN", "Contract >₹2.5L -> 2% GST TDS", "194C (1/2%) or 194J (2/10%)"] },
          { stage: "DEDUCT", title: "IPAS Auto-Deduction", color: "#10b981", lines: ["Split CGST/SGST vs IGST", "Compute RCM Tax Liability", "Hold Tax in Suspense Head"] },
          { stage: "DEPOSIT", title: "Challan & Portal Remit", color: "#f59e0b", lines: ["Income Tax: By 7th Next Mo", "GST TDS: By 10th Next Mo", "GST Monthly Return: 20th"] },
          { stage: "CERTIFY", title: "GSTR-7 / TRACES Form 16", color: "#a855f7", lines: ["File GSTR-7 & Issue GSTR-7A", "File 24Q / 26Q Quarterly", "Issue Digital Form 16 / 16A"] }
        ],
        footer: "Single PAN 'Ministry of Railways' holds separate GSTINs in every Indian State & Union Territory",
        details: [
          "Late deposit of TDS attracts statutory interest (1.5%/month for IT, 18% p.a. for GST) and late fees."
        ]
      }
    },
    {
      topic_id: "fin_16",
      category: "Financial Rules • Page 3 (Topic 16)",
      accent: "#a855f7",
      mindmap: {
        title: "Organization of CGA & C&AG of India Mind Map",
        desc: "Constitutional authority of C&AG (Art 148-151), DPC Act 1971, PDA in Zonal Railways vs CGA internal accounting under MoF.",
        centerTitle: "CGA & C&AG Organization",
        centerSub: "Articles 148-151 & 1976 Separation",
        branches: [
          { title: "C&AG (Articles 148-151)", color: "#a855f7", items: ["Independent Constitutional Body", "6 Yrs or Age 65 Tenure", "Art. 151: Reports to Parliament"] },
          { title: "C&AG DPC Act, 1971", color: "#38bdf8", items: ["Audit of Consolidated/Contingency", "Performance, Propriety & Compliance", "Heads IA&AD (PDA at Zones)"] },
          { title: "CGA (Ministry of Finance)", color: "#10b981", items: ["Head of Civil Accounts Org", "Dept of Expenditure, MoF", "Principal Accounting Adviser"] },
          { title: "Railways Dual Model", color: "#f59e0b", items: ["Internal Accts: FC(R) -> PFA", "External Audit: PDA (Under C&AG)", "1976 Act Separated Accts/Audit"] }
        ],
        details: [
          "C&AG is an independent constitutional external auditor; CGA is the executive government's internal principal accounting adviser.",
          "In Railways, Principal Financial Adviser (PFA) heads internal accounts/finance; Principal Director of Audit (PDA) represents C&AG."
        ]
      },
      flow: {
        title: "Separation of Executive Accounting (CGA/PFA) vs Statutory Audit (C&AG)",
        subtitle: "Checks and balances ensuring financial independence under the Constitution",
        steps: [
          { stage: "EXECUTIVE", title: "CGA & Railway PFA", color: "#10b981", lines: ["Maintain Books & PFMS/IPAS", "Internal Pre-Check & Pay", "Compile Appropriation Accts"] },
          { stage: "SUBMISSION", title: "Annual Accounts Handoff", color: "#38bdf8", lines: ["Finance & Appropriation Accts", "Submit to C&AG / PDA", "Certify Closing Balances"] },
          { stage: "EXTERNAL AUDIT", title: "C&AG & Zonal PDA", color: "#a855f7", lines: ["Independent Statutory Audit", "Test Propriety & Efficiency", "Finalize Audit Report (Art 151)"] },
          { stage: "PARLIAMENT", title: "President -> Lok Sabha", color: "#f59e0b", lines: ["Tabled in Parliament", "PAC Examination of Paras", "Executive Action Taken Notes"] }
        ],
        footer: "1976 Departmentalisation of Union Accounts Act formally separated Accounting from Statutory Audit",
        details: [
          "C&AG enjoys Supreme Court Judge-level removal protection to ensure fearless audit of executive spending."
        ]
      }
    },
    {
      topic_id: "fin_17",
      category: "Financial Rules • Page 3 (Topic 17)",
      accent: "#10b981",
      mindmap: {
        title: "Emerging Financial Paradigms: NRP 2030, Gati Shakti & TSA Mind Map",
        desc: "National Rail Plan 2030 (45% freight), PM Gati Shakti, Gati Shakti Cargo Terminals (GCT), EBR/IRFC, and Treasury Single Account.",
        centerTitle: "NRP 2030, Gati Shakti & TSA",
        centerSub: "Modern Rail Finance & Logistics",
        branches: [
          { title: "National Rail Plan 2030", color: "#10b981", items: ["Freight Share: 27% -> 45%", "Capacity Ahead of Demand", "Dedicated Freight Corridors"] },
          { title: "PM Gati Shakti & GCT", color: "#38bdf8", items: ["GIS Multi-Modal Master Plan", "Divisional Gati Shakti Units (CPM)", "GCT Policy (Zero Land/OHE Dept)"] },
          { title: "Innovative Financing", color: "#f59e0b", items: ["Extra-Budgetary Resources (EBR)", "IRFC Market Bonds & Leasing", "PPP & JV SPV Investments"] },
          { title: "Treasury Single Account", color: "#a855f7", items: ["TSA / SNA Just-in-Time Release", "Eliminate Idle Cash Parking", "Real-Time RBI Liquidity Control"] }
        ],
        details: [
          "National Rail Plan 2030 targets raising Railway's freight modal share from ~27% to 45% by 2030.",
          "Gati Shakti Units (GSUs) integrate Civil, Electrical, S&T, and Traffic under a single CPM for rapid execution."
        ]
      },
      flow: {
        title: "PM Gati Shakti Planning & Treasury Single Account (TSA) Flow",
        subtitle: "Multi-modal GIS clearance paired with just-in-time RBI fund release",
        steps: [
          { stage: "GIS PLAN", title: "Gati Shakti NMP", color: "#38bdf8", lines: ["Overlay Rail/Road/Port Layers", "Identify Missing Connectivity", "Assign to Divisional GSU (CPM)"] },
          { stage: "FINANCING", title: "GBS + EBR / PPP Mix", color: "#10b981", lines: ["Gross Budgetary Support", "IRFC Leasing / EBR Funds", "GCT Private Terminal Capex"] },
          { stage: "TSA RELEASE", title: "Just-in-Time RBI Flow", color: "#f59e0b", lines: ["Zero Idle Bank Balances", "Issue TSA Assignment Limit", "Direct Contractor Debit at RBI"] },
          { stage: "OUTCOME", title: "NRP 2030 Freight Target", color: "#a855f7", lines: ["Lower Logistics Cost (% GDP)", "Net Zero Carbon 2030 Goal", "45% Modal Freight Share"] }
        ],
        footer: "GCT Policy (Dec 2021): Streamlines private multi-modal cargo terminal approvals within 90 days",
        details: [
          "TSA prevents huge government interest costs caused by idle funds sitting in autonomous body bank accounts."
        ]
      }
    },

    // ================= TECHNICAL SUBJECT (Pages 4-10: tech_1 to tech_19) =================
    {
      topic_id: "tech_1",
      category: "Technical Subject • Module 1 (1.1)",
      accent: "#38bdf8",
      mindmap: {
        title: "Business Data Processing & Information Systems Mind Map",
        desc: "Off-line vs On-line OLTP, TPS -> MIS -> DSS -> ESS pyramid, Office Suites, and DBMS storage fundamentals.",
        centerTitle: "Business Data Processing",
        centerSub: "Syllabus 1.1: TPS, MIS, DSS & Suites",
        branches: [
          { title: "Processing Modes", color: "#38bdf8", items: ["Off-Line / Batch (IPAS Payroll)", "On-Line Real-Time OLTP (PRS/UTS)", "Atomic ACID Updates"] },
          { title: "IS Pyramid", color: "#10b981", items: ["TPS: Operational Transactions", "MIS: Tactical Exception Reports", "DSS: What-If & ESS: e-Drishti"] },
          { title: "Office Productivity", color: "#f59e0b", items: ["Word (DOCX/ODF) & Mail Merge", "Spreadsheets ($A$1, VLOOKUP, Pivot)", "Email: SMTP, IMAP, POP3"] },
          { title: "GUI & DBMS Basics", color: "#a855f7", items: ["WIMP GUI & Web Browsers", "Records, Fields, Primary Keys", "Indexed Sequential vs Direct Access"] }
        ],
        details: [
          "OLTP systems prioritize sub-second concurrency and ACID integrity; OLAP/DSS systems optimize analytical aggregations.",
          "In spreadsheets, `$A$1` locks both column and row during formula replication."
        ]
      },
      flow: {
        title: "Enterprise Information Systems Pyramid (TPS -> MIS -> DSS -> ESS)",
        subtitle: "Transformation of raw daily railway transactions into strategic executive decisions",
        steps: [
          { stage: "BASE: TPS", title: "Transaction Processing", color: "#38bdf8", lines: ["PRS/UTS Tickets, FOIS e-RR", "High-Volume OLTP Capturing", "Operational Staff Use"] },
          { stage: "LEVEL 2: MIS", title: "Management Info System", color: "#10b981", lines: ["Scheduled Summary Reports", "Divisional Punctuality / Earnings", "Middle Management Control"] },
          { stage: "LEVEL 3: DSS", title: "Decision Support System", color: "#f59e0b", lines: ["What-If & Linear Optimization", "FOIS Empty Rake Routing", "Ad-Hoc Analytical Models"] },
          { stage: "APEX: ESS", title: "Executive Support System", color: "#a855f7", lines: ["Railway Board e-Drishti", "Drill-Down KPI Dashboards", "Long-Term Policy Strategy"] }
        ],
        footer: "Storage Foundation: Structured records stored in RDBMS tables with B+ Tree indexes for fast retrieval",
        details: [
          "MIS extracts structured summaries from TPS databases; DSS combines internal MIS data with external models."
        ]
      }
    },
    {
      topic_id: "tech_2",
      category: "Technical Subject • Module 1 (1.2)",
      accent: "#f59e0b",
      mindmap: {
        title: "Computer Organisation & Digital Logic Mind Map",
        desc: "Logic gates, K-maps, Number systems & IEEE 754, Registers/Counters, Microprocessor architecture, Memory Hierarchy & Assembly.",
        centerTitle: "Computer Org & Digital Logic",
        centerSub: "Syllabus 1.2: Logic, CPU & Memory",
        branches: [
          { title: "Digital Logic & K-Maps", color: "#f43f5e", items: ["NAND / NOR Universal Gates", "De Morgan: (A+B)' = A'B'", "K-Map (2^n Cells) SOP / POS"] },
          { title: "Number Systems", color: "#38bdf8", items: ["Binary, Octal, Hex Conversions", "2's Complement (-2^(n-1) to 2^(n-1)-1)", "IEEE 754 (32-bit Bias 127 / 64-bit 1023)"] },
          { title: "Sequential & CPU", color: "#10b981", items: ["Flip-Flops, Registers, Counters", "PC, IR, MAR, MDR, Accumulator", "Mux (2^n->1) & Decoder (n->2^n)"] },
          { title: "Architecture & I/O", color: "#a855f7", items: ["Von Neumann vs Harvard Bus", "RISC Pipeline (k-x Speedup)", "DMA, Interrupts & Assembly"] }
        ],
        details: [
          "NAND and NOR are Universal Gates because any Boolean function can be constructed solely from either gate.",
          "Fetch-Decode-Execute cycle uses PC -> MAR -> MDR -> IR sequentially under system clock control."
        ]
      }
    },
    {
      topic_id: "tech_3",
      category: "Technical Subject • Module 1 (1.3)",
      accent: "#38bdf8",
      mindmap: {
        title: "Data Structures, Algorithms & Complexity Mind Map",
        desc: "Big-O/Omega/Theta, Arrays/Lists/Stacks/Queues, BST/AVL/Red-Black/B+ Trees, Graphs, Sorting, Searching, and Hashing.",
        centerTitle: "Data Structures & Algorithms",
        centerSub: "Syllabus 1.3: Structures & Big-O",
        branches: [
          { title: "Linear Structures", color: "#38bdf8", items: ["Array O(1) Access / Linked List", "Stack (LIFO): Recursion / Undo", "Queue (FIFO) & Circular / Heap"] },
          { title: "Trees & Indexing", color: "#10b981", items: ["BST (Avg O(log n), Worst O(n))", "AVL (|hL-hR|<=1) & Red-Black", "B+ Tree (Fan-out B, DB Indexes)"] },
          { title: "Graphs & Shortest Path", color: "#f59e0b", items: ["Matrix O(V^2) vs List O(V+E)", "BFS (Queue) & DFS (Stack)", "Dijkstra, Bellman-Ford, Floyd"] },
          { title: "Sorting, Search & Hash", color: "#a855f7", items: ["Merge/Heap O(n log n) | QuickSort", "Binary Search O(log n)", "Hash Table (Load Factor alpha=n/m)"] }
        ],
        details: [
          "Master Theorem solves recurrences T(n) = aT(n/b) + f(n); comparison sorts have a lower bound of Omega(n log n).",
          "Union-Find with Union by Rank + Path Compression achieves nearly O(1) amortized complexity O(alpha(n))."
        ]
      },
      flow: {
        title: "Algorithmic Paradigm & Data Structure Selection Flow",
        subtitle: "Choosing optimal data structures and complexity bounds for enterprise workloads",
        steps: [
          { stage: "LOOKUP / HASH", title: "O(1) Key Access", color: "#38bdf8", lines: ["Arrays (Direct Index)", "Hash Tables (alpha = n/m)", "Collision: Chaining / Probing"] },
          { stage: "ORDERED / RANGE", title: "O(log n) Balanced Trees", color: "#10b981", lines: ["AVL / Red-Black (In-Memory)", "B+ Tree (Disk / DBMS Indexes)", "Sorted Array Binary Search"] },
          { stage: "SORTING", title: "O(n log n) Optimal Sort", color: "#f59e0b", lines: ["Merge Sort (Stable, O(n) Aux)", "QuickSort (In-Place Cache Fast)", "Heap Sort (O(1) Aux Space)"] },
          { stage: "NETWORK / ROUTE", title: "Graph Optimization", color: "#a855f7", lines: ["BFS Unweighted Shortest Path", "Dijkstra O((V+E) log V)", "MST: Kruskal & Prim"] }
        ],
        footer: "Complexity Order: O(1) < O(log n) < O(n) < O(n log n) < O(n^2) < O(2^n)",
        details: [
          "B+ Trees minimize disk I/O in databases by storing all data pointers in linked leaf nodes with high fan-out."
        ]
      }
    },
    {
      topic_id: "tech_4",
      category: "Technical Subject • Module 2 (2.1)",
      accent: "#38bdf8",
      mindmap: {
        title: "Operating Systems (Unix/Linux & Windows) Mind Map",
        desc: "Process scheduling, Deadlocks (Coffman), Virtual Memory & Paging, EXT4/NTFS, Linux grep/awk/vi, and Windows Active Directory.",
        centerTitle: "Operating Systems",
        centerSub: "Syllabus 2.1: Linux & Windows",
        branches: [
          { title: "Process & CPU Scheduling", color: "#38bdf8", items: ["5 States + PCB Context Switch", "FCFS, SJF, SRTF, Round Robin", "Deadlocks: 4 Coffman & Banker's"] },
          { title: "Memory & Paging", color: "#10b981", items: ["Virtual Memory & Page Tables", "TLB Hit Ratio & Page Faults", "LRU / FIFO / Optimal & Thrashing"] },
          { title: "Unix / Linux Admin", color: "#f59e0b", items: ["Inodes, VFS, EXT4 / XFS", "vi Modes, Shell, grep, awk", "chmod / chown & SSH Keys"] },
          { title: "Windows Server & FS", color: "#a855f7", items: ["FAT32 (4GB Cap) vs NTFS (MFT)", "Active Directory (AD DS / Kerberos)", "Registry Hives (HKLM / HKCU)"] }
        ],
        details: [
          "Copy-on-Write (COW) in Unix fork() shares parent memory pages read-only until either process modifies a page.",
          "NTFS uses Master File Table (MFT), USN Journaling, ACLs, and supports volumes far beyond FAT32's 4 GB file limit."
        ]
      }
    },
    {
      topic_id: "tech_5",
      category: "Technical Subject • Module 2 (2.2)",
      accent: "#10b981",
      mindmap: {
        title: "DBMS, Relational Model, SQL & Concurrency Mind Map",
        desc: "ER & Relational Algebra, Keys, Normalization (1NF-BCNF), SQL/Joins/Windows, Query Tuning/B+ Indexes, ACID, MVCC & Backup.",
        centerTitle: "DBMS & SQL Architecture",
        centerSub: "Syllabus 2.2: Relational, SQL & DBA",
        branches: [
          { title: "Relational & ER Model", color: "#38bdf8", items: ["Sigma (Select), Pi (Project), Join", "Super, Candidate, Primary, FK", "ER Entities, Cardinality, Weak Set"] },
          { title: "Normalization", color: "#10b981", items: ["1NF Atomic | 2NF Full FD", "3NF No Transitive FD", "BCNF: Every Determinant Superkey"] },
          { title: "SQL & Optimization", color: "#f59e0b", items: ["DDL, DML, DCL, TCL Commands", "Joins, CTEs, Window Functions", "CBO, EXPLAIN PLAN & B+ Indexes"] },
          { title: "ACID & DBA Tuning", color: "#a855f7", items: ["ACID + 2PL / Deadlock Detect", "MVCC (Readers Don't Block Writers)", "WAL Redo/Undo Rollback & Archive"] }
        ],
        details: [
          "Truncate (DDL) deallocates pages with minimal logging and cannot normally roll back; Delete (DML) logs each row and triggers ON DELETE.",
          "Write-Ahead Logging (WAL) guarantees Durability (Redo) and Atomicity (Undo) across server crashes."
        ]
      },
      flow: {
        title: "SQL Query Execution & ACID Transaction Recovery Flow",
        subtitle: "From SQL parsing & Cost-Based Optimizer (CBO) plan to WAL commit/rollback",
        steps: [
          { stage: "PARSE", title: "SQL Parser & Semantics", color: "#38bdf8", lines: ["Syntax & Privilege Check", "Resolve Tables & Views", "Generate Parse Tree"] },
          { stage: "OPTIMIZE", title: "Cost-Based Optimizer", color: "#10b981", lines: ["Evaluate Table Statistics", "Choose Index Scan vs Full Scan", "Pick Hash / Nested Loop Join"] },
          { stage: "EXECUTE", title: "MVCC / Lock Manager", color: "#f59e0b", lines: ["Acquire Snapshot / Row Locks", "Modify Buffer Pool Pages", "Write Before/After to WAL Log"] },
          { stage: "DURABILITY", title: "Commit or Rollback", color: "#a855f7", lines: ["COMMIT: Flush WAL to Disk", "ABORT: Undo Using WAL Log", "Crash: Redo + Undo Recovery"] }
        ],
        footer: "DBA Platforms: Oracle RAC, PostgreSQL, MS SQL Server | Backup: Full + Incremental + Archive Redo Logs",
        details: [
          "MVCC avoids read-write lock contention in high-concurrency OLTP systems like PRS and IPAS."
        ]
      }
    },
    {
      topic_id: "tech_6",
      category: "Technical Subject • Module 2 (2.3)",
      accent: "#38bdf8",
      mindmap: {
        title: "Computer Networking, OSI, TCP/IP & Security Mind Map",
        desc: "OSI 7 layers, TCP/IP 4 layers, Ethernet 802.3 & Wi-Fi 802.11, IPv4/IPv6 Subnetting/CIDR, OSPF/BGP, and Firewalls/IDS/Zero Trust.",
        centerTitle: "Networking & Security",
        centerSub: "Syllabus 2.3: OSI, TCP/IP & WAN",
        branches: [
          { title: "OSI & TCP/IP Layers", color: "#38bdf8", items: ["7-Layer PDUs: Bit/Frame/Pkt/Seg", "TCP 3-Way Handshake vs UDP", "TLS, DNS, HTTP, SNMP, DHCP"] },
          { title: "LAN & Switching", color: "#10b981", items: ["802.3 CSMA/CD | 802.11 CSMA/CA", "VLAN 802.1Q Tagging & Trunking", "STP / RSTP 802.1w Loop Guard"] },
          { title: "IP, CIDR & Routing", color: "#f59e0b", items: ["IPv4 (/22 = 1022 Hosts) & RFC 1918", "IPv6 (128-bit Hex, SLAAC, IPSec)", "RIP (15), OSPF (Dijkstra), BGP"] },
          { title: "WAN, Mux & Security", color: "#f43f5e", items: ["TDM, FDM, WDM / DWDM (RailTel)", "MPLS, SD-WAN & Packet Switching", "NGFW, IDS/IPS, Zero Trust"] }
        ],
        details: [
          "In CIDR `/n`, usable host addresses = 2^(32-n) - 2 (excluding network and broadcast addresses).",
          "RailTel operates pan-India DWDM Optical Fiber networks along railway tracks."
        ]
      },
      flow: {
        title: "OSI / TCP-IP Packet Encapsulation & Secure Routing Flow",
        subtitle: "Data transformation across protocol stack and enterprise perimeter security",
        steps: [
          { stage: "L7 - L5", title: "Application Data", color: "#38bdf8", lines: ["HTTP/TLS, DNS, SSH, SMTP", "TLS 1.3 Encryption", "Generate Data Payload"] },
          { stage: "L4: TRANSPORT", title: "TCP / UDP Segment", color: "#10b981", lines: ["Attach Src/Dst Ports", "TCP Seq/Ack & Windowing", "SYN -> SYN-ACK -> ACK"] },
          { stage: "L3: NETWORK", title: "IP Packet & Routing", color: "#f59e0b", lines: ["Attach Src/Dst IPv4/IPv6", "OSPF / BGP Longest Prefix", "NGFW / ACL Policy Check"] },
          { stage: "L2 - L1", title: "Frame & Physical Wire", color: "#a855f7", lines: ["ARP -> MAC + 802.1Q VLAN", "FCS CRC Trailer Check", "Tx on Cat6A / Fiber / Wi-Fi"] }
        ],
        footer: "Security Shift: Legacy Telnet/FTP/WEP/Classful IP -> SSH/SFTP/WPA3/CIDR/IPv6/Zero Trust",
        details: [
          "Switches operate at Layer 2 (MAC learning & VLANs); Routers operate at Layer 3 (IP forwarding & OSPF/BGP)."
        ]
      }
    },
    {
      topic_id: "tech_7",
      category: "Technical Subject • Module 3 (3.1)",
      accent: "#10b981",
      mindmap: {
        title: "Systems Analysis & Design (SAD) & OOAD Mind Map",
        desc: "SDLC models (Waterfall, V, Spiral, Agile/Scrum), Elicitation & IEEE 830 SRS, DFDs, ERDs, UML 2.5, and SOLID OOAD principles.",
        centerTitle: "SAD & Object Orientation",
        centerSub: "Syllabus 3.1: SDLC, DFD, UML, SOLID",
        branches: [
          { title: "SDLC & Agile Scrum", color: "#10b981", items: ["Waterfall, V-Model, Spiral (Risk)", "Scrum: PO, SM, Dev Team", "Sprints, Standups & Burndown"] },
          { title: "Requirements & Tools", color: "#38bdf8", items: ["Interviews, JAD, User Stories", "IEEE 830 SRS Specification", "DFD (Level 0/1/2), ERD & Tables"] },
          { title: "UML 2.5 Diagrams", color: "#f59e0b", items: ["Use Case (<<include>>/<<extend>>)", "Class, Sequence & Activity", "Component & Deployment"] },
          { title: "OOAD & SOLID", color: "#a855f7", items: ["Abstract, Encap, Inherit, Poly", "SOLID (SRP, OCP, LSP, ISP, DIP)", "REST / Directory Services (LDAP)"] }
        ],
        details: [
          "DFD balancing requires inputs and outputs of a Level-1 exploded diagram to match its parent Level-0 process.",
          "In UML Use Cases, `<<include>>` is mandatory sub-behavior; `<<extend>>` is conditional optional extension."
        ]
      },
      flow: {
        title: "Agile Iterative SDLC & Structured Design Pipeline",
        subtitle: "Combining requirements elicitation, DFD/UML modeling, and continuous Sprint delivery",
        steps: [
          { stage: "ELICIT", title: "Feasibility & Backlog", color: "#38bdf8", lines: ["JAD & Stakeholder Interviews", "IEEE 830 SRS / User Stories", "Prioritize Product Backlog"] },
          { stage: "MODEL", title: "DFD, ERD & UML Design", color: "#10b981", lines: ["Context & Level-1 DFDs", "Normalized ERD Schema", "UML Class & Sequence"] },
          { stage: "ITERATE", title: "Scrum Sprints & SOLID", color: "#f59e0b", lines: ["2-4 Week Timeboxed Sprints", "Apply SOLID & Design Patterns", "Daily Standup & Code Review"] },
          { stage: "DELIVER", title: "Review, CI/CD & Retro", color: "#a855f7", lines: ["Sprint Demo to Product Owner", "Automated CI/CD Deployment", "Sprint Retrospective Tuning"] }
        ],
        footer: "Architecture: Transitioned from rigid Waterfall + paper SRS to Agile Scrum, DDD & Microservices",
        details: [
          "High Cohesion (focused module responsibility) and Low Coupling (minimal inter-module dependency) govern modular design."
        ]
      }
    },
    {
      topic_id: "tech_8",
      category: "Technical Subject • Module 3 (3.2)",
      accent: "#a855f7",
      mindmap: {
        title: "Application Development: GUI, 3GLs & COBOL Mind Map",
        desc: "GUI tools (VB6/D2K vs React/.NET), C/C++ pointers/RAII, Java JVM & C# CLR, and COBOL 4 divisions, PIC clauses & file handling.",
        centerTitle: "GUI Tools, 3GLs & COBOL",
        centerSub: "Syllabus 3.2: C/C++, Java, C#, COBOL",
        branches: [
          { title: "GUI Client Tools", color: "#38bdf8", items: ["Legacy: VB6, Oracle D2K, PB", "Modern: React, Angular, .NET MAUI", "ODBC / JDBC / ADO.NET Reports"] },
          { title: "Native 3GL (C / C++)", color: "#f59e0b", items: ["Stack vs Heap (malloc/free)", "Pointers, RAII & Smart Pointers", "Zero GC Overhead (System Speed)"] },
          { title: "Managed VMs (Java / C#)", color: "#10b981", items: ["Java Bytecode -> JVM + JIT + GC", "C# CIL -> .NET CLR + Managed Heap", "Write Once, Run Anywhere"] },
          { title: "COBOL Batch Systems", color: "#a855f7", items: ["IDENTIFICATION, ENV, DATA, PROC", "PIC 9(5), X(20), S9(7)V99 COMP-3", "OPEN/READ AT END/SORT/EVALUATE"] }
        ],
        details: [
          "COBOL's `COMP-3` (Packed Decimal) stores two decimal digits per byte, eliminating binary floating-point rounding in financial payroll.",
          "Both JVM and .NET CLR use Generational Garbage Collection to eliminate dangling pointers and memory leaks."
        ]
      },
      flow: {
        title: "Compilation & Execution Pipelines (Native vs VM vs COBOL)",
        subtitle: "Comparing C/C++ native binaries, Java JVM / .NET CLR bytecode VMs, and COBOL batch execution",
        steps: [
          { stage: "NATIVE (C/C++)", title: "Compile -> Machine Code", color: "#f59e0b", lines: ["Preprocessor -> Compiler -> Linker", "Direct OS CPU Instructions", "Manual Heap / RAII Cleanup"] },
          { stage: "JVM (JAVA)", title: "javac -> Bytecode -> JIT", color: "#10b981", lines: ["Compile .java to .class", "JVM ClassLoader + Verifier", "HotSpot JIT + G1 GC"] },
          { stage: "CLR (C# .NET)", title: "Roslyn -> CIL -> CLR", color: "#38bdf8", lines: ["Compile C# to Common IL", "CLR RyuJIT Native Compile", "Managed Memory & LINQ"] },
          { stage: "COBOL BATCH", title: "4 Divisions -> JCL Run", color: "#a855f7", lines: ["SELECT ASSIGN Sequential/VSAM", "COMP-3 Exact Financial Math", "PERFORM VARYING / SORT/MERGE"] }
        ],
        footer: "UI Modernization: Retired VB6 (2008) & D2K Forms -> Responsive HTML5/React SPA + REST APIs",
        details: [
          "Java's `try-with-resources` and C#'s `using` deterministically release unmanaged file/DB handles."
        ]
      }
    },
    {
      topic_id: "tech_9",
      category: "Technical Subject • Module 3 (3.3)",
      accent: "#f43f5e",
      mindmap: {
        title: "Software Engineering, Testing & Info Security Mind Map",
        desc: "COCOMO I/II, Function Points, Verification vs Validation, Black/White-Box testing, Cyclomatic Complexity V(G), and PKI/DSC.",
        centerTitle: "SE, Testing & Security",
        centerSub: "Syllabus 3.3: Estimation, QA & PKI",
        branches: [
          { title: "Sizing & Estimation", color: "#38bdf8", items: ["COCOMO: Effort = a*(KLOC)^b", "Modes: Organic, Semi-Det, Embed", "IFPUG FP: ILF, EIF, EI, EO, EQ"] },
          { title: "V&V & QA Testing", color: "#10b981", items: ["Verify (Static) vs Validate (Exec)", "Unit -> Integration -> System -> UAT", "Black-Box: BVA & Eq. Partition"] },
          { title: "White-Box & V(G)", color: "#f59e0b", items: ["Basis Path & Condition Coverage", "V(G) = E - N + 2P = Pd + 1", "V(G) > 50 High-Risk Code"] },
          { title: "PKI & Digital Signatures", color: "#f43f5e", items: ["Asymmetric (RSA-2048 / ECC)", "SHA-256 Hash + Private Key Sign", "X.509 Certs & IREPS DSC"] }
        ],
        details: [
          "Verification asks 'Are we building the product right?'; Validation asks 'Are we building the right product?'",
          "Digital Signatures provide Authentication, Integrity, and Non-Repudiation using sender's Private Key on a SHA-256 digest."
        ]
      },
      flow: {
        title: "V-Model Testing Pyramid & PKI Digital Signature Flow",
        subtitle: "Alignment of test stages with SDLC and cryptographic signing in IREPS/e-Office",
        steps: [
          { stage: "ESTIMATE", title: "FP & COCOMO Sizing", color: "#38bdf8", lines: ["Count UFP x VAF", "Estimate Effort & TDEV", "Risk Matrix & Test Plan"] },
          { stage: "VERIFY", title: "Static Reviews & White-Box", color: "#10b981", lines: ["Walkthroughs & Inspections", "Unit Tests + V(G) Basis Paths", "SonarQube Static Analysis"] },
          { stage: "VALIDATE", title: "Black-Box, System & UAT", color: "#f59e0b", lines: ["Integration (Top-Down/Bottom)", "BVA & Equivalence Classes", "User Acceptance & Regression"] },
          { stage: "SIGN (PKI)", title: "SHA-256 + DSC Sign", color: "#f43f5e", lines: ["Hash Document (SHA-256)", "Encrypt Hash With Private Key", "Verify via X.509 CA Cert"] }
        ],
        footer: "Security Standard: Legacy MD5/SHA-1 & 1024-bit RSA replaced by SHA-256 & RSA-2048 / ECDSA",
        details: [
          "Regression testing re-runs existing test suites after code fixes to verify zero unintended side-effects."
        ]
      }
    },
    {
      topic_id: "tech_10",
      category: "Technical Subject • Module 4 (4.1)",
      accent: "#f59e0b",
      mindmap: {
        title: "CAD / CAM, 3D Modeling, FEA & CNC Mind Map",
        desc: "Bresenham raster algorithms, Homogeneous transformations, CSG/B-Rep/NURBS, FEA ([K]{u}={F}), CNC G/M-Codes, and STEP/IGES.",
        centerTitle: "CAD / CAM & FEA",
        centerSub: "Syllabus 4.1: Geometry, FEA & CNC",
        branches: [
          { title: "2D Graphics & Transforms", color: "#38bdf8", items: ["Bresenham Integer Line/Circle", "Cohen-Sutherland Line Clipping", "3x3 / 4x4 Homogeneous Matrices"] },
          { title: "3D Modeling & Standards", color: "#10b981", items: ["NURBS Curved Surfaces", "CSG (Booleans) vs B-Rep", "DXF, IGES, STEP (ISO 10303)"] },
          { title: "FEA Simulation", color: "#f59e0b", items: ["CAD Mesh Discretization", "Global Stiffness [K]{u}={F}", "Von Mises Bogie Stress Check"] },
          { title: "CNC & Railway PUs", color: "#a855f7", items: ["G00 Rapid, G01 Linear, G02/03 Arc", "M03 Spindle, M05 Stop, M30 End", "ICF/RCF/MCF/CLW Rolling Stock"] }
        ],
        details: [
          "Homogeneous coordinates allow translation, rotation, and scaling to be combined via single matrix multiplication.",
          "STEP (ISO 10303) preserves full 3D solid topology and PLM metadata across CATIA, Siemens NX, and SolidWorks."
        ]
      },
      flow: {
        title: "Rolling Stock CAD -> FEA -> CAM -> CNC Manufacturing Pipeline",
        subtitle: "Digital twin workflow in ICF, RCF, MCF, and CLW Production Units",
        steps: [
          { stage: "CAD DESIGN", title: "3D Parametric Model", color: "#38bdf8", lines: ["B-Rep / CSG / NURBS Shell", "LHB Coach / Bogie Assembly", "Export STEP (ISO 10303)"] },
          { stage: "CAE / FEA", title: "Structural Stress Analysis", color: "#10b981", lines: ["Finite Element Meshing", "Solve [K]{u} = {F}", "Crashworthiness & Fatigue"] },
          { stage: "CAM TOOLPATH", title: "Part Program Generation", color: "#f59e0b", lines: ["Simulate Cutter Collision", "Post-Process to G & M Codes", "G90 Abs / G01 Feed / G02 Arc"] },
          { stage: "CNC FLOOR", title: "DNC Machining", color: "#a855f7", lines: ["Send via Industrial Ethernet", "Multi-Axis Milling/Turning", "CMM Quality Inspection"] }
        ],
        footer: "G-Codes = Preparatory Motion (G00/G01/G02/G03) | M-Codes = Machine Aux (M03/M05/M08/M30)",
        details: [
          "Direct Numerical Control (DNC) replaced legacy punched paper tapes for streaming CNC part programs."
        ]
      }
    },
    {
      topic_id: "tech_11",
      category: "Technical Subject • Module 4 (4.2)",
      accent: "#f43f5e",
      mindmap: {
        title: "Embedded Systems, RTOS, PLCs & SIL-4 Interlocking Mind Map",
        desc: "Microcontrollers (WDT, SPI/I2C/CAN), RTOS & Priority Inheritance, IEC 61131-3 PLCs, SIL-4 (EN 50126/8/9), EI, Data Loggers & KAVACH.",
        centerTitle: "Embedded, PLCs & SIL-4",
        centerSub: "Syllabus 4.2: RTOS, PLC & Signaling",
        branches: [
          { title: "MCU & Peripherals", color: "#38bdf8", items: ["CPU + Flash + SRAM + ADC/PWM", "Watchdog Timer (WDT) Reset", "UART, SPI, I2C, CAN Bus"] },
          { title: "RTOS & Real-Time", color: "#10b981", items: ["Hard vs Soft Deterministic SLA", "Preemptive Priority Scheduling", "Priority Inheritance Protocol"] },
          { title: "PLC (IEC 61131-3)", color: "#f59e0b", items: ["Ladder (LD), ST, FBD, SFC, IL", "Scan: Input -> Logic -> Output", "Opto-Isolated Industrial I/O"] },
          { title: "Railway Safety (SIL-4)", color: "#f43f5e", items: ["CENELEC EN 50126 / 50128 / 50129", "PFH 10^-9 to 10^-8 | 2oo3 TMR", "Electronic Interlocking & KAVACH"] }
        ],
        details: [
          "Priority Inheritance Protocol (PIP) prevents unbounded priority inversion by temporarily elevating the mutex-holding task's priority.",
          "SIL-4 Electronic Interlocking and KAVACH use fail-safe 2oo2 / 2oo3 voting so any hardware fault drives signals to RED (Danger)."
        ]
      },
      flow: {
        title: "PLC Scan Cycle & Fail-Safe 2oo3 Electronic Interlocking Loop",
        subtitle: "Deterministic real-time sensing, safety voting, and RDSO Data Logger telemetry",
        steps: [
          { stage: "SCAN 1: SENSE", title: "Field Inputs & Axle Ctrs", color: "#38bdf8", lines: ["Read Track Circuits / Points", "Opto-Isolated 24V/110V I/O", "Freeze Input Image Table"] },
          { stage: "SCAN 2: VOTE", title: "2oo3 TMR Safety Logic", color: "#10b981", lines: ["3 Parallel Microprocessors", "Execute Interlocking Equations", "Majority Vote + WDT Heartbeat"] },
          { stage: "SCAN 3: ACTUATE", title: "Fail-Safe Relay Outputs", color: "#f59e0b", lines: ["Drive Vital Signal Lamps", "Lock Point Machines", "Disagreement -> Drop to RED"] },
          { stage: "TELEMETRY", title: "Data Logger & KAVACH", color: "#f43f5e", lines: ["Millisecond Timestamp Logs", "OFC/GSM Fault Predictive RCM", "KAVACH UHF Cab Braking"] }
        ],
        footer: "Standard: RDSO/SPN/192 Electronic Interlocking & CENELEC SIL-4 (PFH < 10^-8 per hour)",
        details: [
          "RDSO Data Loggers capture every relay pick/drop event at millisecond resolution for post-incident root-cause analysis."
        ]
      }
    },
    {
      topic_id: "tech_12",
      category: "Technical Subject • Module 5 (5.1)",
      accent: "#38bdf8",
      mindmap: {
        title: "Data Centre Infrastructure & Operations Mind Map",
        desc: "Uptime Tiers I-IV, Dual Power & Double Conversion UPS, Precision Cooling & PUE, VESDA/FM-200, TIA-942 Cabling, and BCP/DR.",
        centerTitle: "Data Centre Infrastructure",
        centerSub: "Syllabus 5.1: Tiers, PUE & DR",
        branches: [
          { title: "Uptime Tiers (I-IV)", color: "#38bdf8", items: ["Tier I: Basic (99.671%)", "Tier II: N+1 Comp (99.741%)", "Tier III: Maint (N+1) | IV: 2(N+1)"] },
          { title: "Power & Cooling", color: "#10b981", items: ["Dual Feeds + ATS + DG (48h+)", "Online Double-Conversion UPS", "ASHRAE 18-27°C | PUE = Tot/IT"] },
          { title: "Security & Fire", color: "#f43f5e", items: ["Biometric Mantraps & CCTV", "VESDA Early Smoke Detection", "Clean Agent (FM-200/Novec 1230)"] },
          { title: "Cabling & Operations", color: "#a855f7", items: ["TIA-942: MDA -> HDA -> EDA", "3-2-1 Backup Rule & SOP Logs", "RPO & RTO Disaster Recovery"] }
        ],
        details: [
          "Tier III allows concurrent maintenance of any power/cooling path with zero downtime; Tier IV tolerates an unplanned single fault.",
          "Ideal PUE approaches 1.0 (typical enterprise target 1.2-1.5); DCiE = 1 / PUE."
        ]
      },
      flow: {
        title: "Tier-III/IV Power, Cooling & TIA-942 Structured Architecture",
        subtitle: "End-to-end redundancy from dual utility grids to dual-corded server racks",
        steps: [
          { stage: "POWER PATH", title: "Dual Grid -> ATS -> UPS", color: "#38bdf8", lines: ["Path A + Path B Utility Feeds", "Auto Transfer + N+1 DG Sets", "Online AC-DC-AC Double Conv."] },
          { stage: "COOLING", title: "PAC & Aisle Containment", color: "#10b981", lines: ["Raised Floor / Overhead Chilled", "Cold Aisle (18-27°C, 40-60% RH)", "Hot Aisle Return to PAHU"] },
          { stage: "CABLING", title: "ANSI/TIA-942 Hierarchy", color: "#f59e0b", lines: ["MDA (Core) -> HDA (Zone)", "Cat6A / OM4-OS2 Fiber", "EDA Server Racks (A+B PSU)"] },
          { stage: "SAFETY & DR", title: "VESDA, Clean Agent & DRC", color: "#f43f5e", lines: ["VESDA -> FM-200 / Novec 1230", "3-2-1 Immutable Backups", "Sync DRC Replication (RPO~0)"] }
        ],
        footer: "3-2-1 Rule: 3 Data Copies, 2 Different Media, 1 Offsite Air-Gapped / Remote DRC Copy",
        details: [
          "Clean agents like Novec 1230 and FM-200 extinguish fires without conducting electricity or leaving corrosive residue (replacing Halon 1301)."
        ]
      }
    },
    {
      topic_id: "tech_13",
      category: "Technical Subject • Module 5 (5.2)",
      accent: "#38bdf8",
      mindmap: {
        title: "Indian Railways Enterprise IT Ecosystem (CRIS) Mind Map",
        desc: "Passenger (PRS/UTS/NTES), Freight & Ops (FOIS RMS/TMS, ICMS, COA, RTIS), Finance (IPAS/IREPS/UDM), and HR (HRMS).",
        centerTitle: "CRIS Enterprise IT Apps",
        centerSub: "Syllabus 5.2: PRS, FOIS, IPAS, HRMS",
        branches: [
          { title: "Passenger Systems", color: "#38bdf8", items: ["PRS (CONCERT) & IRCTC Web", "UTS (ATVM, Geo-Fenced App)", "NTES & RailMadad (139)"] },
          { title: "Freight & Train Ops", color: "#10b981", items: ["FOIS: RMS (Rakes) + TMS (e-RR)", "COA (Control Office Charts)", "ICMS & ISRO RTIS Satellite"] },
          { title: "Finance & Supply Chain", color: "#f59e0b", items: ["IPAS (Centralized Payroll/Accts)", "IREPS (e-Tendering) & UDM", "WISE (Workshops) & TAMS"] },
          { title: "HR & PU Local Apps", color: "#a855f7", items: ["CRIS HRMS (e-SR, e-Pass, UMID)", "ARPAN, LIMBS & SPARROW", "PU Apps: RCF/ICF/DLW/RWF"] }
        ],
        details: [
          "FOIS combines Rake Management System (RMS) for real-time rolling stock tracking and Terminal Management System (TMS) for e-RR freight billing.",
          "RTIS uses ISRO GAGAN/S-band satellites on locomotives to feed live train positions directly into COA and NTES."
        ]
      }
    },
    {
      topic_id: "tech_14",
      category: "Technical Subject • Module 6",
      accent: "#a855f7",
      mindmap: {
        title: "ICT Infrastructure: Virtualization, SDDC & Cloud Mind Map",
        desc: "Server consolidation, Type-1/2 hypervisors, VT-x/EPT/SR-IOV, SDDC (Compute/SDS/SDN), NIST Cloud (SP 800-145), and SOA/Microservices.",
        centerTitle: "Virtualization, SDDC & Cloud",
        centerSub: "Syllabus 6.1-6.5: Hypervisors & Cloud",
        branches: [
          { title: "Hypervisors & Hardware", color: "#38bdf8", items: ["Type-1 Bare-Metal (ESXi, KVM)", "Type-2 Hosted (VirtualBox)", "VT-x/AMD-V, EPT & SR-IOV"] },
          { title: "SDDC Software Layers", color: "#10b981", items: ["Compute: vSphere / OpenStack", "Storage (SDS): Ceph / vSAN", "Network (SDN): VXLAN / NSX"] },
          { title: "NIST Cloud (SP 800-145)", color: "#f59e0b", items: ["5 Traits (Elastic, Metered, Pool)", "Models: IaaS, PaaS, SaaS", "Public, Private, Hybrid, MeghRaj"] },
          { title: "Containers & SOA", color: "#a855f7", items: ["Docker & Kubernetes (Pods)", "SOA / OpenShift (KubeVirt)", "Microservices (REST / gRPC)"] }
        ],
        details: [
          "RHEV (listed in syllabus 6.2) has been succeeded by Red Hat OpenShift Virtualization (KubeVirt) on Kubernetes.",
          "VM live migration (vMotion) transfers running VM memory and CPU state across physical hosts with near-zero downtime."
        ]
      },
      flow: {
        title: "Server Consolidation -> SDDC -> Hybrid Cloud Transformation Flow",
        subtitle: "Evolution from bare-metal silos to Software-Defined Data Centre and MeghRaj Cloud",
        steps: [
          { stage: "PHYSICAL", title: "Hardware Pool", color: "#38bdf8", lines: ["x86-64 VT-x / AMD-V Hosts", "NVMe / Flash + 25G/100G NIC", "SR-IOV Direct I/O"] },
          { stage: "HYPERVISOR", title: "Type-1 Compute & SDS", color: "#10b981", lines: ["ESXi / KVM / Hyper-V", "Distributed Ceph / vSAN Pool", "Live Migration & HA Cluster"] },
          { stage: "SDN & K8S", title: "SDN Overlay & Containers", color: "#f59e0b", lines: ["Micro-Segmented VXLAN/NSX", "Kubernetes Microservices", "Automated API Orchestration"] },
          { stage: "CLOUD", title: "MeghRaj / Hybrid SaaS", color: "#a855f7", lines: ["On-Demand Self-Service", "Rapid Auto-Scaling Elasticity", "SOC 2 / ISO 27017 Certs"] }
        ],
        footer: "Syllabus 6.2 Audit: Legacy RHEV retired -> Migrated to Red Hat OpenShift Virtualization (KubeVirt)",
        details: [
          "Type-1 hypervisors run directly on bare-metal hardware, offering near-native performance and enterprise HA."
        ]
      }
    },
    {
      topic_id: "tech_15",
      category: "Technical Subject • Modules 7 & 8",
      accent: "#38bdf8",
      mindmap: {
        title: "Mobility, MDM, UIDAI Authentication & APIs Mind Map",
        desc: "Native/Flutter/PWA mobile apps, MDM/EMM (Ivanti/Intune), UIDAI AUA/KUA/ASA & RD Services, and REST/OpenAPI/OAuth 2.0.",
        centerTitle: "Mobility, UIDAI & APIs",
        centerSub: "Syllabus 7.1-7.3 & 8.1-8.2",
        branches: [
          { title: "Mobile App Paradigms", color: "#38bdf8", items: ["Native (Kotlin / Swift)", "Cross-Platform (Flutter/RN)", "PWA (Service Workers + Offline)"] },
          { title: "MDM / EMM & Kiosk", color: "#10b981", items: ["Work Profile Containerization", "Remote Wipe & Kiosk Mode (HHT)", "MobileIron -> Ivanti / Intune"] },
          { title: "UIDAI Framework", color: "#f59e0b", items: ["AUA / KUA / ASA Ecosystem", "Demo, Bio (RD L0/L1), OTP Auth", "PKI+AES PID Block, VID, Masked"] },
          { title: "RESTful APIs & Auth", color: "#a855f7", items: ["REST (Stateless JSON) vs SOAP", "HTTP GET/POST/PUT/PATCH/DEL", "OpenAPI 3.0 & OAuth 2.0 / JWT"] }
        ],
        details: [
          "MobileIron (syllabus 7.3) was acquired by Ivanti in 2020 and integrated into Ivanti Neurons UEM.",
          "UIDAI Registered Devices (Level-0/Level-1) encrypt biometrics inside the device TEE before leaving the sensor."
        ]
      },
      flow: {
        title: "UIDAI Aadhaar Authentication & Enterprise REST API Flow",
        subtitle: "End-to-end encrypted biometric/OTP verification and OAuth2 microservice gateway",
        steps: [
          { stage: "CLIENT APP", title: "TTE HHT / Mobile App", color: "#38bdf8", lines: ["Locked MDM Kiosk / Work Profile", "Capture VID + Biometric (RD L1)", "Device-Signed Encrypted PID"] },
          { stage: "SUB-AUA / API", title: "CRIS / IRCTC Gateway", color: "#10b981", lines: ["OAuth 2.0 / mTLS Token Auth", "OpenAPI Schema Validation", "Compute SHA-256 HMAC"] },
          { stage: "ASA -> UIDAI", title: "ASA Secure Leased Line", color: "#f59e0b", lines: ["Sign XML Request (AUA Key)", "Route via ASA to UIDAI CIDR", "Verify PID & Match Biometric"] },
          { stage: "RESPONSE", title: "Signed Auth / e-KYC", color: "#a855f7", lines: ["Return Yes/No Auth Token", "Or Encrypted e-KYC XML", "Audit Log (Zero Raw Bio Store)"] }
        ],
        footer: "Privacy Rule: AUAs are legally prohibited from storing raw Aadhaar numbers (use Aadhaar Data Vault / Token)",
        details: [
          "RESTful PUT replaces an entire resource idempotently, whereas PATCH applies partial updates."
        ]
      }
    },
    {
      topic_id: "tech_16",
      category: "Technical Subject • Modules 9 & 10",
      accent: "#10b981",
      mindmap: {
        title: "Data Analytics, SLAs & APM Mind Map",
        desc: "Big Data 5Vs, Hadoop vs Spark, Star/Snowflake Warehouse & Lakehouse, 4 Analytics levels, SLA/SLO/SLI, MTBF/MTTR, and APM.",
        centerTitle: "Analytics, SLAs & APM",
        centerSub: "Syllabus 9.1 & 10.1-10.2",
        branches: [
          { title: "Big Data (5Vs & Stack)", color: "#38bdf8", items: ["Volume, Velocity, Variety, Veracity, Value", "Hadoop (HDFS/MapReduce/YARN)", "Spark (In-Memory RDD 100x Fast)"] },
          { title: "BI & Analytics Levels", color: "#10b981", items: ["Star vs Snowflake Warehouse", "Data Lakehouse (ACID on Lakes)", "Descriptive->Diag->Predict->Prescript"] },
          { title: "SLA & Reliability Math", color: "#f59e0b", items: ["SLA -> SLO -> SLI Hierarchy", "MTBF = OpTime / Failures", "Availability = MTBF/(MTBF+MTTR)"] },
          { title: "APM & Telemetry", color: "#a855f7", items: ["OpenTelemetry Distributed Trace", "Apdex Satisfaction Score", "Dynatrace, AppDynamics, Grafana"] }
        ],
        details: [
          "Gallop.net (syllabus 10.2) was acquired by Cigniti Technologies in 2014; modern APM relies on OpenTelemetry, Dynatrace, and Prometheus/Grafana.",
          "Four Nines (99.99%) availability allows only ~52.56 minutes of downtime per year."
        ]
      },
      flow: {
        title: "Big Data Spark Analytics & APM SLA Enforcement Loop",
        subtitle: "Ingesting operational telemetry into Spark Lakehouses and real-time SLA dashboards",
        steps: [
          { stage: "INGEST", title: "Kafka & OpenTelemetry", color: "#38bdf8", lines: ["Stream Logs, Traces & Metrics", "FOIS / PRS Event Streams", "Land Raw Data in Lake"] },
          { stage: "COMPUTE", title: "Spark & Lakehouse", color: "#10b981", lines: ["In-Memory Spark SQL / MLlib", "Star Schema Fact/Dimension", "Predictive Delay & Waitlist ML"] },
          { stage: "MEASURE", title: "APM & SLI Tracking", color: "#f59e0b", lines: ["Track p95 Latency & Error %", "Compute Apdex & MTBF/MTTR", "Dynatrace / Prometheus Alerts"] },
          { stage: "GOVERN", title: "SLA Penalty & Action", color: "#a855f7", lines: ["Evaluate Monthly Uptime %", "99.95% / 99.99% Compliance", "Auto-Scale or Vendor Penalty"] }
        ],
        footer: "Reliability Formula: Availability A = MTBF / (MTBF + MTTR) x 100% | Apdex = (Satisfied + Tolerating/2) / Total",
        details: [
          "SLI is the raw metric (e.g. 99.98% uptime), SLO is the internal target, and SLA is the legal vendor contract with penalties."
        ]
      }
    },
    {
      topic_id: "tech_17",
      category: "Technical Subject • Module 11",
      accent: "#a855f7",
      mindmap: {
        title: "IT Service Management, ISO Standards & CMMI Mind Map",
        desc: "ITIL 4 SVS & 34 practices, ISO/IEC 20000, ISO/IEC 27001:2022 (93 controls), ISO/IEC/IEEE 15288:2023, and CMMI Levels 1-5.",
        centerTitle: "ITSM, ISO & CMMI",
        centerSub: "Syllabus 11.1-11.5 Standards",
        branches: [
          { title: "ITIL 4 Framework", color: "#38bdf8", items: ["ITIL v3 Retired -> ITIL 4 SVS", "Service Value Chain & 4 Dims", "Incident, Problem (KEDB), CAB"] },
          { title: "ISO/IEC 20000 & 27001", color: "#10b981", items: ["ISO 20000-1:2018 (ITSM PDCA)", "ISO 27001:2022 ISMS (CIA)", "93 Controls (Org/Ppl/Phys/Tech)"] },
          { title: "ISO/IEC/IEEE 15288", color: "#f59e0b", items: ["2023 System Life Cycle Std", "Agreement, Org, Tech Mgmt, Tech", "Syllabus 15288.com is Defunct"] },
          { title: "CMMI Levels 1 to 5", color: "#a855f7", items: ["L1 Initial | L2 Managed", "L3 Defined (Org Standard)", "L4 Quant. (SPC) | L5 Optimizing"] }
        ],
        details: [
          "ITIL v3 (syllabus 11.1) was retired by AXELOS/PeopleCert in 2021-2022; ITIL 4 Service Value System is the current benchmark.",
          "ISO/IEC 27001:2022 reorganized Annex A from 114 controls (14 domains) into 93 controls across 4 themes."
        ]
      },
      flow: {
        title: "ITIL 4 Service Value System & CMMI Maturity Progression Flow",
        subtitle: "Converting IT demand into governed service value via ISO PDCA and CMMI practices",
        steps: [
          { stage: "DEMAND", title: "Opportunity / Incident", color: "#38bdf8", lines: ["User Ticket or Business Need", "Apply Guiding Principles", "ISO 27001 Risk Assessment"] },
          { stage: "VALUE CHAIN", title: "Plan, Build & Transition", color: "#10b981", lines: ["ISO 15288 Lifecycle Specs", "CAB Change Enablement", "CMMI L3 Defined Processes"] },
          { stage: "OPERATE", title: "Deliver & Support (SLA)", color: "#f59e0b", lines: ["Incident Restore vs Problem RCA", "Update Known Error DB (KEDB)", "ISO 20000 Continual Check"] },
          { stage: "OPTIMIZE", title: "CMMI L4-L5 Improvement", color: "#a855f7", lines: ["Statistical Process Control", "PDCA Act & Continual Improve", "Audit & Certification Renewal"] }
        ],
        footer: "Standards Audit: 11.1 ITILv3 (Retired) -> ITIL 4 | 11.4 15288.com (Defunct) -> ISO/IEC/IEEE 15288:2023",
        details: [
          "Incident Management focuses on rapid restoration of service; Problem Management investigates root cause to prevent recurrence."
        ]
      }
    },
    {
      topic_id: "tech_18",
      category: "Technical Subject • Modules 12 & 13",
      accent: "#f43f5e",
      mindmap: {
        title: "Cyber Laws, CERT-In, DPDP 2023 & Social Media Mind Map",
        desc: "UNCITRAL 1996, IT Act 2000/2008, SC judgments (Shreya Singhal/Puttaswamy), DPDP Act 2023, CERT-In 2022, NCIIPC, GIGW 3.0 & Social Media.",
        centerTitle: "Cyber Laws & Policies",
        centerSub: "Syllabus 12.1-12.8 & 13.1-13.4",
        branches: [
          { title: "IT Act 2000 & SC Cases", color: "#f43f5e", items: ["Sec 43/66/66F (Life Terrorism)", "Sec 69A Block | Sec 70 CII (10yr)", "66A Struck Down (2015) | Privacy"] },
          { title: "DPDP Act, 2023", color: "#a855f7", items: ["Data Principal vs Fiduciary", "Consent Manager & SDF", "DPBI Penalty Up to ₹250 Crore"] },
          { title: "CERT-In 2022 & NCIIPC", color: "#38bdf8", items: ["6-Hour Incident Report (20 Types)", "NIC/NPL NTP Sync & 180-Day Logs", "Sec 70A NCIIPC (PRS/FOIS/SCADA)"] },
          { title: "GIGW 3.0 & Social Media", color: "#10b981", items: ["GIGW 3.0: WCAG 2.1 AA + STQC", "NIC Password Policy & MFA", "X (Twitter), Meta, YT | Google+ Dead"] }
        ],
        details: [
          "CERT-In 28 April 2022 Directions (under Sec 70B) mandate 6-hour incident reporting, NTP sync, and 180-day log retention inside India.",
          "Google+ (syllabus 13.4) was permanently shut down on April 2, 2019; Twitter rebranded to X."
        ]
      },
      flow: {
        title: "CERT-In 6-Hour Cyber Incident & DPDP 2023 Compliance Flow",
        subtitle: "Mandatory statutory response for Indian Railways CII & digital portals",
        steps: [
          { stage: "DETECT (T=0)", title: "SIEM / SOC Alert", color: "#f43f5e", lines: ["NTP-Synced Log Correlation", "Identify 1 of 20 CERT-In Types", "Contain & Preserve Forensics"] },
          { stage: "WITHIN 6 HRS", title: "CERT-In & NCIIPC Report", color: "#f59e0b", lines: ["Mandatory Report to CERT-In", "Notify NCIIPC if CII (PRS/SCADA)", "Escalate to MHA I4C / 1930"] },
          { stage: "DPDP 2023", title: "Breach & Rights Handling", color: "#a855f7", lines: ["Notify Data Protection Board", "Notify Affected Data Principals", "Avoid ₹250 Cr Penalty Breach"] },
          { stage: "HARDENING", title: "180-Day Logs & GIGW 3.0", color: "#10b981", lines: ["Retain Indian Logs >= 180 Days", "Enforce MFA & NIC Passwords", "STQC Audit & WCAG 2.1 AA"] }
        ],
        footer: "Constitutional Landmarks: Shreya Singhal (2015) voided Sec 66A | Puttaswamy (2017) affirmed Privacy (Art 21)",
        details: [
          "NCIIPC (Sec 70A IT Act) is the statutory agency protecting Critical Information Infrastructure—NOT cis-india.org cited in legacy syllabus."
        ]
      }
    },
    {
      topic_id: "tech_19",
      category: "Technical Subject • Module 14",
      accent: "#38bdf8",
      mindmap: {
        title: "Web Tech, HTML5, XML, PHP 8 & Open Source CMS Mind Map",
        desc: "HTML5/CSS3/ES6+, XML (Well-Formed vs Valid, XSD, DOM vs SAX, XPath/XSLT), PHP 8 PDO & Sessions, and Liferay/Drupal/WP/Joomla.",
        centerTitle: "Web, XML, PHP & CMS",
        centerSub: "Syllabus 14.1-14.4 Web Stack",
        branches: [
          { title: "HTML5, CSS3 & JS", color: "#38bdf8", items: ["Semantic (<header>/<nav>/<main>)", "CSS3 Grid & Flexbox | ARIA", "ES6+ let/const, Promises, CSP"] },
          { title: "XML & Parsing", color: "#10b981", items: ["Well-Formed vs XSD Valid", "DOM O(N) Tree vs SAX O(1) Stream", "XPath, XSLT & XXE Prevention"] },
          { title: "PHP 8.x & Security", color: "#f59e0b", items: ["Zend VM + JIT Compiler", "Superglobals ($_GET/$_POST/$_SESSION)", "PDO Prepared Statements (No SQLi)"] },
          { title: "Open Source CMS", color: "#a855f7", items: ["Liferay DXP (Java JSR-286 Portals)", "Drupal (Enterprise Security)", "WordPress & Joomla (MVC)"] }
        ],
        details: [
          "DOM loads the entire XML tree into memory O(N) allowing modification; SAX is a read-only event stream using O(1) memory.",
          "Legacy mysql_query() was removed in PHP 7; PDO Prepared Statements separate SQL structure from user data to eliminate SQL Injection."
        ]
      },
      flow: {
        title: "Secure Modern Web Request, PHP PDO & CMS Rendering Flow",
        subtitle: "End-to-end HTTP lifecycle with Content-Security-Policy, PDO parameterization, and semantic HTML5",
        steps: [
          { stage: "REQUEST", title: "HTTPS + WAF + Nginx", color: "#38bdf8", lines: ["TLS 1.3 Termination", "PHP $_SESSION Cookie ID", "Input Sanitization & CSRF"] },
          { stage: "RUNTIME", title: "PHP 8 Zend JIT / CMS", color: "#10b981", lines: ["Liferay / Drupal / PHP App", "Safe XML SAX/DOM (No XXE)", "Validate Against XSD / JSON"] },
          { stage: "DATABASE", title: "PDO Prepared Statement", color: "#f59e0b", lines: ["$pdo->prepare() + Bind Params", "Zero SQL Injection Surface", "Fetch Result from RDBMS"] },
          { stage: "RESPONSE", title: "HTML5 + CSP Headers", color: "#a855f7", lines: ["Emit Semantic HTML5 + CSS3", "Set Content-Security-Policy", "GIGW 3.0 WCAG 2.1 AA Output"] }
        ],
        footer: "Syllabus 14 Audit: xmlfiles.com (Defunct) -> w3.org/XML | colorlib.com (Blog) -> learn.liferay.com / drupal.org",
        details: [
          "Changing default CMS database prefixes (e.g. from wp_) and disabling XML external entity resolution hardens CMS portals."
        ]
      }
    }
  ];

  // Assemble final window.AEDPM_MINDMAPS:
  // Every topic gets its Mind Map + its Flow Diagram (using BESPOKE_FLOWS where available, or generated Process Flow)
  const assembled = [];
  for (const spec of TOPIC_SPECS) {
    // 1. Mind Map for the topic
    assembled.push({
      id: `mm_${spec.topic_id}`,
      topic_id: spec.topic_id,
      title: spec.mindmap.title,
      category: spec.category + " • Mind Map",
      description: spec.mindmap.desc,
      type: "mind_map",
      svg: createMindMapSvg({
        header: spec.mindmap.title.toUpperCase(),
        centerTitle: spec.mindmap.centerTitle,
        centerSub: spec.mindmap.centerSub,
        accent: spec.accent,
        branches: spec.mindmap.branches
      }),
      details: spec.mindmap.details
    });

    // 2. Process / Architecture Flow for the topic
    if (BESPOKE_FLOWS[spec.topic_id]) {
      assembled.push(BESPOKE_FLOWS[spec.topic_id]);
    } else if (spec.flow) {
      assembled.push({
        id: `flow_${spec.topic_id}`,
        topic_id: spec.topic_id,
        title: spec.flow.title,
        category: spec.category + " • Process Flow",
        description: spec.flow.subtitle,
        type: "process_flow",
        svg: createProcessFlowSvg({
          title: spec.flow.title.toUpperCase(),
          subtitle: spec.flow.subtitle,
          accent: spec.accent,
          steps: spec.flow.steps,
          footer: spec.flow.footer
        }),
        details: spec.flow.details
      });
    }
  }

  window.AEDPM_MINDMAPS = assembled;
})();
