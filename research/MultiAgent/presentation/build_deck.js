// NomNom presentation — UCLA Biostat themed deck
// Grows slide-by-slide as Chris confirms each one.
const pptxgen = require("pptxgenjs");

// ---------- UCLA palette ----------
const C = {
  darkestBlue: "003B5C", // UCLA Darkest Blue — title/section backgrounds
  darkerBlue: "005587",  // UCLA Darker Blue
  uclaBlue: "2774AE",    // UCLA Blue — primary
  lightBlue: "8BB8E8",   // UCLA Lighter Blue
  paleBlue: "DAEBFE",    // UCLA Lightest Blue — subtle tint fills
  gold: "FFD100",        // UCLA Gold — accent
  darkGold: "FFB81C",    // UCLA Darker Gold
  white: "FFFFFF",
  ink: "1A1A1A",
  gray: "6B7280",
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5

pres.author = "Yiyao Hu";
pres.title = "NomNom Development: LLM Harnessing Techniques & Multi-Agent Systems";

// ---------- Shared banner for CONTENT slides (slides 2+) ----------
// UCLA-blue banner across the top with school branding; gold page chip.
function contentSlide(sectionLabel, titleText, partIdx) {
  // partIdx (optional): 0-4 highlights that letter in an A-E breadcrumb (Section IV wayfinding)
  const s = pres.addSlide();
  s.background = { color: C.white };
  // Banner
  s.addShape(pres.ShapeType.rect, {
    x: 0, y: 0, w: 13.33, h: 1.05, fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  // School branding (text-based; official logo can replace this block)
  s.addText(
    [
      { text: "UCLA ", options: { bold: true, color: C.gold } },
      { text: "Fielding School of Public Health", options: { color: C.white } },
    ],
    { x: 0.5, y: 0.12, w: 7.5, h: 0.32, fontFace: "Arial", fontSize: 12, margin: 0, align: "left" }
  );
  s.addText("Department of Biostatistics", {
    x: 0.5, y: 0.42, w: 7.5, h: 0.28, fontFace: "Arial", fontSize: 10,
    color: C.lightBlue, margin: 0, align: "left",
  });
  // Section label, right side of banner
  if (sectionLabel) {
    s.addText(sectionLabel, {
      x: 8.3, y: 0.12, w: 4.53, h: 0.32, fontFace: "Arial", fontSize: 11,
      color: C.lightBlue, margin: 0, align: "right", italic: true,
    });
  }
  // A-E breadcrumb chips (Section IV parts), under the section label
  if (partIdx !== undefined && partIdx !== null) {
    const letters = ["A", "B", "C", "D", "E"];
    const chipW = 0.3, chipGap = 0.09;
    const totalW = letters.length * chipW + (letters.length - 1) * chipGap;
    let bx = 12.83 - totalW;
    letters.forEach((L, i) => {
      const on = i === partIdx;
      s.addShape(pres.ShapeType.roundRect, {
        x: bx, y: 0.5, w: chipW, h: 0.26, rectRadius: 0.06,
        fill: { color: on ? C.gold : "1B5578" }, line: { type: "none" },
      });
      s.addText(L, {
        x: bx, y: 0.5, w: chipW, h: 0.26, fontFace: "Arial", fontSize: 10,
        bold: on, color: on ? C.darkestBlue : C.lightBlue,
        margin: 0, align: "center", valign: "middle",
      });
      bx += chipW + chipGap;
    });
  }
  // Slide title inside banner, bottom-aligned
  s.addText(titleText, {
    x: 0.5, y: 0.62, w: 12.33, h: 0.43, fontFace: "Cambria", fontSize: 20,
    bold: true, color: C.white, margin: 0, align: "left", valign: "bottom",
  });
  return s;
}

// ============================================================
// SLIDE 1 — Title Slide  [CONFIRMED: pending]
// ============================================================
{
  const s = pres.addSlide();
  s.background = { color: C.darkestBlue };

  // Subtle deep-blue side panel for depth (right third)
  s.addShape(pres.ShapeType.rect, {
    x: 9.2, y: 0, w: 4.13, h: 7.5, fill: { color: C.darkerBlue }, line: { type: "none" },
  });

  // School branding, top-left (swap for official logo image later)
  s.addText(
    [
      { text: "UCLA ", options: { bold: true, color: C.gold } },
      { text: "Fielding School of Public Health", options: { color: C.white } },
    ],
    { x: 0.6, y: 0.45, w: 8.0, h: 0.35, fontFace: "Arial", fontSize: 14, margin: 0 }
  );
  s.addText("Department of Biostatistics  |  Student Seminar Series", {
    x: 0.6, y: 0.82, w: 8.0, h: 0.3, fontFace: "Arial", fontSize: 11,
    color: C.lightBlue, margin: 0,
  });

  // Title block
  s.addText("NomNom Development", {
    x: 0.6, y: 1.9, w: 9.4, h: 0.9, fontFace: "Cambria", fontSize: 44,
    bold: true, color: C.white, margin: 0,
  });
  s.addText("LLM Harnessing Techniques & Multi-Agent Systems", {
    x: 0.6, y: 2.82, w: 9.4, h: 0.6, fontFace: "Cambria", fontSize: 26,
    bold: true, color: C.gold, margin: 0,
  });
  s.addText("An LLM-powered food tracking, nutrition analysis & food recommendation app", {
    x: 0.6, y: 3.5, w: 8.6, h: 0.4, fontFace: "Arial", fontSize: 15,
    italic: true, color: C.lightBlue, margin: 0,
  });

  // Presenter card (pale blue tint on dark bg -> use white card, subtle shadow)
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.6, y: 4.45, w: 7.9, h: 2.35, rectRadius: 0.08,
    fill: { color: C.white }, line: { type: "none" },
    shadow: { type: "outer", color: "000000", opacity: 0.35, blur: 8, offset: 3, angle: 90 },
  });
  s.addText("Yiyao Hu", {
    x: 0.95, y: 4.62, w: 6.2, h: 0.45, fontFace: "Cambria", fontSize: 22,
    bold: true, color: C.darkestBlue, margin: 0,
  });
  s.addText(
    [
      { text: "Biostat MPH, UCLA (2020-2022)", options: { bullet: { code: "2022" }, breakLine: true } },
      { text: "Senior Statistical Programmer, Arrowhead Pharmaceuticals (2022-2026)", options: { bullet: { code: "2022" }, breakLine: true } },
      { text: "Anthropic Certified Claude Architect (2026)", options: { bullet: { code: "2022" }, breakLine: true } },
      { text: "MLE / AI Engineer (in transition, 2026-)", options: { bullet: { code: "2022" } } },
    ],
    {
      x: 0.95, y: 5.12, w: 7.3, h: 1.55, fontFace: "Arial", fontSize: 13.5,
      color: C.ink, margin: 0, paraSpaceAfter: 6, align: "left",
    }
  );

  // Right panel: NomNom app icon
  s.addImage({
    path: "/home/claude/nomnom/NomNom-icon.png",
    x: 10.15, y: 2.35, w: 2.2, h: 2.2,
  });
  s.addText("NomNom", {
    x: 9.75, y: 4.75, w: 3.0, h: 0.5, fontFace: "Cambria", fontSize: 24,
    bold: true, color: C.gold, align: "center", margin: 0,
  });

  // Date footer
  s.addText("August 2026", {
    x: 0.6, y: 7.02, w: 4.0, h: 0.3, fontFace: "Arial", fontSize: 11,
    color: C.lightBlue, margin: 0,
  });

  s.addNotes(
    "SLIDE 1 - Title.\n" +
    "- Thank Dr. Zhou; honored to be here (~15s).\n" +
    "- Story arc: UCLA MPH -> Arrowhead statistical programming -> 2023 itch for ML challenge -> Feb 2026 formal LLM training (CCAF, Claude Architect cert) -> built NomNom June 2026.\n" +
    "- March 2026: left Arrowhead; family + intentional 2-year transition to MLE/AI.\n" +
    "- Keep under 90s; details live in the script, don't read the slide.\n" +
    "- Bridge: 'That journey is why I'm here - here's what we'll cover today.'"
  );
}

// ============================================================
// ROADMAP SLIDE (slide 2 + section dividers)
// highlightIdx: null = plain (slide 2), 0-6 = highlight that section row
// ============================================================
function roadmapSlide(highlightIdx, bannerLabel, titleText) {
  const s = contentSlide(bannerLabel, titleText);

  // --- Left: Main Focus (two stacked cards) ---
  s.addText("MAIN FOCUS", {
    x: 0.5, y: 1.35, w: 4.6, h: 0.35, fontFace: "Arial", fontSize: 13,
    bold: true, color: C.uclaBlue, charSpacing: 2, margin: 0,
  });
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 1.8, w: 4.6, h: 1.75, rectRadius: 0.08,
    fill: { color: C.paleBlue }, line: { type: "none" },
  });
  s.addText("1", {
    x: 0.75, y: 2.0, w: 0.6, h: 0.6, fontFace: "Cambria", fontSize: 30,
    bold: true, color: C.uclaBlue, margin: 0,
  });
  s.addText("Why LLM harnessing matters", {
    x: 1.35, y: 2.02, w: 3.6, h: 0.55, fontFace: "Arial", fontSize: 15,
    bold: true, color: C.darkestBlue, margin: 0,
  });
  s.addText("The critical 2026 skill across research, industry, and daily practice", {
    x: 1.35, y: 2.6, w: 3.5, h: 0.8, fontFace: "Arial", fontSize: 12,
    color: C.ink, margin: 0,
  });
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 3.75, w: 4.6, h: 1.75, rectRadius: 0.08,
    fill: { color: C.paleBlue }, line: { type: "none" },
  });
  s.addText("2", {
    x: 0.75, y: 3.95, w: 0.6, h: 0.6, fontFace: "Cambria", fontSize: 30,
    bold: true, color: C.uclaBlue, margin: 0,
  });
  s.addText("How to build with it", {
    x: 1.35, y: 3.97, w: 3.6, h: 0.55, fontFace: "Arial", fontSize: 15,
    bold: true, color: C.darkestBlue, margin: 0,
  });
  s.addText("Multi-agent systems: orchestrate specialized agents instead of one big model. NomNom is the running example", {
    x: 1.35, y: 4.55, w: 3.5, h: 0.9, fontFace: "Arial", fontSize: 12,
    color: C.ink, margin: 0,
  });

  s.addImage({ path: "/home/claude/nomnom/NomNom-icon.png", x: 0.5, y: 5.85, w: 0.95, h: 0.95 });
  s.addText("NomNom = our worked example throughout", {
    x: 1.6, y: 6.15, w: 3.5, h: 0.4, fontFace: "Arial", fontSize: 11,
    italic: true, color: C.gray, margin: 0,
  });

  // --- Right: Roadmap rows ---
  s.addText("ROADMAP  \u00b7  30-35 MIN", {
    x: 5.6, y: 1.35, w: 7.2, h: 0.35, fontFace: "Arial", fontSize: 13,
    bold: true, color: C.uclaBlue, charSpacing: 2, margin: 0,
  });

  const rows = [
    ["I",   "Opening",                                    "2 min"],
    ["II",  "Why This Matters: LLM Harnessing",           "10-11 min"],
    ["III", "Case Study: NomNom (Big Picture)",           "6-7 min"],
    ["IV",  "Technical Implementation: Reliable Multi-Agent Systems", "13-16 min"],
    ["V",   "Production Reality: Challenges & Next Steps","4-5 min"],
    ["VI",  "Key Takeaways",                              "1 min"],
    ["VII", "Q&A",                                        "2-3 min"],
  ];
  let ry = 1.8;
  const rowH = 0.62, rowGap = 0.09;
  rows.forEach(([num, label, time], i) => {
    const highlight = i === highlightIdx;
    s.addShape(pres.ShapeType.roundRect, {
      x: 5.6, y: ry, w: 7.2, h: rowH, rectRadius: 0.06,
      fill: { color: highlight ? C.darkestBlue : "F2F7FC" }, line: { type: "none" },
    });
    s.addText(num, {
      x: 5.8, y: ry, w: 0.65, h: rowH, fontFace: "Cambria", fontSize: 15, bold: true,
      color: highlight ? C.gold : C.uclaBlue, margin: 0, valign: "middle",
    });
    s.addText(label, {
      x: 6.5, y: ry, w: 5.1, h: rowH, fontFace: "Arial", fontSize: 12.5,
      bold: highlight, color: highlight ? C.white : C.ink, margin: 0, valign: "middle",
    });
    s.addText(time, {
      x: 11.65, y: ry, w: 1.0, h: rowH, fontFace: "Arial", fontSize: 11.5,
      color: highlight ? C.lightBlue : C.gray, margin: 0, valign: "middle", align: "right",
    });
    ry += rowH + rowGap;
  });
  return s;
}

// ============================================================
// SLIDE 2 — Today's Focus & Roadmap (no highlight)  [CONFIRMED 2026-08-18, rev: highlight removed]
// ============================================================
{
  const s = roadmapSlide(null, "Section I \u00b7 Opening", "Today's Focus & Roadmap");
  s.addNotes(
    "SLIDE 2 - Focus & Roadmap.\n" +
    "- Two things today: (1) why LLM harnessing is THE 2026 skill, (2) how to build multi-agent apps - NomNom as example.\n" +
    "- Walk the roadmap quickly; this same map replays before each section with our position highlighted.\n" +
    "- Don't linger: 45-60s max.\n" +
    "- Bridge: 'Let's start with Section II: why this matters.'"
  );
}

// ============================================================
// SLIDE 3 — DIVIDER: Section II  [auto-generated signpost]
// ============================================================
{
  const s = roadmapSlide(1, "Section II \u00b7 Why This Matters", "Where We Are");
  s.addNotes(
    "SLIDE 3 - Divider (5-10 seconds).\n" +
    "- Signpost only: 'We are here: Section II, why this matters.' Then advance."
  );
}

// ============================================================
// SLIDE 4 — Why LLM Harnessing Matters: The Gap & Where It Applies
// [CONFIRMED: pending] — single-slide version per Chris's request
// ============================================================
{
  const s = contentSlide("Section II · Why This Matters", "Why LLM Harnessing Matters: The Gap & Where It Applies");

  // --- Interactive opening strip ---
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 1.22, w: 12.33, h: 0.52, rectRadius: 0.06,
    fill: { color: "FFF7D6" }, line: { color: C.darkGold, width: 1 },
  });
  s.addText(
    [
      { text: "ASK THE ROOM:  ", options: { bold: true, color: C.darkestBlue } },
      { text: "\"Think about your last coding session or research task. Did you use AI? ChatGPT, Copilot, Cursor, Claude: what for?\"  (take 2-3 answers)", options: { italic: true, color: C.ink } },
    ],
    { x: 0.75, y: 1.22, w: 11.9, h: 0.52, fontFace: "Arial", fontSize: 11.5, margin: 0, valign: "middle" }
  );

  const colTop = 2.0;

  // --- Column 1: THE GAP ---
  s.addText("THE GAP", {
    x: 0.5, y: colTop, w: 3.7, h: 0.3, fontFace: "Arial", fontSize: 12,
    bold: true, color: C.uclaBlue, charSpacing: 2, margin: 0,
  });
  // Now card
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: colTop + 0.4, w: 3.7, h: 1.55, rectRadius: 0.06,
    fill: { color: "F2F7FC" }, line: { type: "none" },
  });
  s.addText("WHERE YOU ARE NOW", {
    x: 0.7, y: colTop + 0.52, w: 3.3, h: 0.28, fontFace: "Arial", fontSize: 10.5,
    bold: true, color: C.gray, margin: 0,
  });
  s.addText(
    [
      { text: "Single model as a tool: ChatGPT, Copilot, Cursor", options: { bullet: { code: "2022" }, breakLine: true } },
      { text: "Ask a question, get an answer, done", options: { bullet: { code: "2022" }, breakLine: true } },
      { text: "Works for personal, small-scale use", options: { bullet: { code: "2022" } } },
    ],
    { x: 0.7, y: colTop + 0.82, w: 3.35, h: 1.05, fontFace: "Arial", fontSize: 10.5, color: C.ink, margin: 0, paraSpaceAfter: 3 }
  );
  // Industry card
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: colTop + 2.1, w: 3.7, h: 1.55, rectRadius: 0.06,
    fill: { color: C.paleBlue }, line: { type: "none" },
  });
  s.addText("WHERE INDUSTRY IS", {
    x: 0.7, y: colTop + 2.22, w: 3.3, h: 0.28, fontFace: "Arial", fontSize: 10.5,
    bold: true, color: C.uclaBlue, margin: 0,
  });
  s.addText(
    [
      { text: "Multi-agent systems", options: { bullet: { code: "2022" }, breakLine: true } },
      { text: "Specialized agents running in parallel, orchestrated workflows", options: { bullet: { code: "2022" }, breakLine: true } },
      { text: "Why: reliability, scale, real users", options: { bullet: { code: "2022" } } },
    ],
    { x: 0.7, y: colTop + 2.52, w: 3.35, h: 1.05, fontFace: "Arial", fontSize: 10.5, color: C.ink, margin: 0, paraSpaceAfter: 3 }
  );
  // Gap statement
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: colTop + 3.8, w: 3.7, h: 1.1, rectRadius: 0.06,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "\"AI as a tool for me\"", options: { color: C.white, bold: true, breakLine: true } },
      { text: "vs.", options: { color: C.lightBlue, italic: true, breakLine: true } },
      { text: "\"AI as a system for users\"", options: { color: C.gold, bold: true } },
    ],
    { x: 0.7, y: colTop + 3.8, w: 3.3, h: 1.1, fontFace: "Arial", fontSize: 12.5, margin: 0, valign: "middle", align: "center" }
  );

  // --- Column 2: JOB MARKET (native chart, Indeed Hiring Lab data) ---
  s.addText("JOB MARKET", {
    x: 4.4, y: colTop, w: 2.85, h: 0.3, fontFace: "Arial", fontSize: 12,
    bold: true, color: C.uclaBlue, charSpacing: 2, margin: 0,
  });
  // Static chart image (replaced native pptxgenjs chart 2026-08-19: native charts
  // failed to render in some PowerPoint viewers). Same data: Indeed Hiring Lab
  // AI Tracker, US, Aug 2025 - Jul 2026 (3.23% -> 6.28%), CC BY 4.0; caption baked in.
  s.addImage({ path: "/home/claude/nomnom/ai-jobs-chart.png", x: 4.42, y: 2.32, w: 2.81, h: 2.72 });

  // Insight callout with the headline stat
  s.addShape(pres.ShapeType.roundRect, {
    x: 4.4, y: colTop + 3.15, w: 2.85, h: 1.75, rectRadius: 0.06,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "3.2%  \u2192  6.3%", options: { fontSize: 20, bold: true, breakLine: true } },
      { text: "AI mentions in US postings nearly doubled in 12 months", options: { fontSize: 11, breakLine: true } },
      { text: "Skill gap = market opportunity", options: { fontSize: 11, bold: true } },
    ],
    { x: 4.55, y: colTop + 3.15, w: 2.55, h: 1.75, fontFace: "Arial",
      color: C.darkestBlue, margin: 0, valign: "middle", align: "center", paraSpaceAfter: 4 }
  );

  // --- Column 3: THREE CONCRETE EXAMPLES (vertical agent lists) ---
  s.addText("THREE CONCRETE EXAMPLES", {
    x: 7.55, y: colTop, w: 5.28, h: 0.3, fontFace: "Arial", fontSize: 12,
    bold: true, color: C.uclaBlue, charSpacing: 2, margin: 0,
  });
  const ex = [
    ["1. Biostat research: literature review",
     [
       ["Agent 1", "Search & retrieve papers"],
       ["Agent 2", "Extract methods & statistical tests"],
       ["Agent 3", "Extract results & contradictions"],
       ["Agent 4", "Flag limitations"],
       ["Synthesizer", "Integrate all findings into summary"],
     ],
     "Hours (parallel)  vs.  weeks (manual reading)", 1.62],
    ["2. Code review: industry pipeline",
     [
       ["Agent 1", "Logic agent: is it correct?"],
       ["Agent 2", "Implementation agent: will it crash?"],
       ["Agent 3", "Style agent: conventions & readability"],
     ],
     "30s (parallel)  vs.  90s (sequential)", 1.26],
    ["3. Job search: workflow automation",
     [
       ["Agent 1", "Fetch & parse job posting"],
       ["Agent 2", "Evaluate fit against profile"],
       ["Agent 3", "Draft tailored CV"],
       ["Agent 4", "Research company (LinkedIn, web)"],
       ["Agent 5", "Reviewer: critique drafts, find gaps"],
       ["Agent 6", "Compile PDFs & ATS-verify"],
     ],
     "Real case: 69 apps, 20 first interviews, 1 offer (5.5 months)", 1.80],
  ];
  let ey = colTop + 0.4;
  const cardGap = 0.12;
  ex.forEach(([title, agents, stat, cardH]) => {
    s.addShape(pres.ShapeType.roundRect, {
      x: 7.55, y: ey, w: 5.28, h: cardH, rectRadius: 0.06,
      fill: { color: "F2F7FC" }, line: { type: "none" },
    });
    s.addText(title, {
      x: 7.75, y: ey + 0.06, w: 4.95, h: 0.26, fontFace: "Arial", fontSize: 11.5,
      bold: true, color: C.darkestBlue, margin: 0,
    });
    const runs = [];
    agents.forEach(([label, desc], i) => {
      runs.push({ text: label + "  ", options: { bold: true, color: C.uclaBlue, breakLine: false } });
      runs.push({ text: desc, options: { color: C.ink, breakLine: i < agents.length - 1 } });
    });
    s.addText(runs, {
      x: 7.75, y: ey + 0.33, w: 4.95, h: cardH - 0.62, fontFace: "Arial", fontSize: 9.5,
      margin: 0, paraSpaceAfter: 1.5, valign: "top",
    });
    s.addText(stat, {
      x: 7.75, y: ey + cardH - 0.28, w: 4.95, h: 0.24, fontFace: "Arial", fontSize: 10,
      bold: true, color: C.uclaBlue, margin: 0,
    });
    ey += cardH + cardGap;
  });

  s.addNotes(
    "SLIDE 4 - The Gap & Where It Applies (5-6 min, longest slide).\n" +
    "- Interactive opening: ask how they use AI now; take 2-3 answers (establishes 'tool' pattern).\n" +
    "- The Gap: you use single models personally; industry ships agent systems for users.\n" +
    "- Job market: AI Engineer postings exploding, SWE/MLE plateau, salary premium for agent skills. [Charts to be added]\n" +
    "- Walk 3 examples L-to-R: biostat lit review (hours vs weeks), code review (30s vs 90s), job search (real case: 69 apps -> 20 interviews -> 1 offer, 5.5 months).\n" +
    "- Takeaway: independent work parallelizes; specialists beat generalists; systems thinking beats tool thinking.\n" +
    "- Bridge: 'So what skills does this market actually want? Next slide.'"
  );
}

// ============================================================
// SLIDE 5 — Key AI-Engineer Skills & Learning Sources
// [CONFIRMED: pending] — rev 2: bullet list, screenshots, no why-box
// ============================================================
{
  const s = contentSlide("Section II \u00b7 Why This Matters", "Key AI-Engineer Skills for Your Resume & Learning Sources");

  // --- Left: skills as a vertical bullet list ---
  s.addText("KEY SKILLS ON HIRING RUBRICS", {
    x: 0.5, y: 1.3, w: 4.6, h: 0.3, fontFace: "Arial", fontSize: 12,
    bold: true, color: C.uclaBlue, charSpacing: 2, margin: 0,
  });
  s.addText("ATS-screening keywords. Representative, not a complete list.", {
    x: 0.5, y: 1.62, w: 4.6, h: 0.28, fontFace: "Arial", fontSize: 10.5,
    italic: true, color: C.gray, margin: 0,
  });
  const skillList = [
    "Prompt engineering",
    "LLM engineering",
    "Agentic workflows",
    "Multi-agent systems",
    "Tool use / Skills",
    "Subagent orchestration",
    "RAG (Retrieval-Augmented Generation)",
    "MCP (Model Context Protocol)",
    "Production reliability",
    "Failure detection & handling",
    "Evaluation & testing",
    "System design & architecture",
  ];
  s.addText(
    skillList.map((t2, i) => ({
      text: t2,
      options: { bullet: { code: "2022" }, breakLine: i < skillList.length - 1 },
    })),
    { x: 0.5, y: 2.0, w: 4.6, h: 4.35, fontFace: "Arial", fontSize: 12.5,
      color: C.ink, margin: 0, paraSpaceAfter: 6, valign: "top" }
  );

  // JD reference panel (cited excerpt; original posting: Pfizer careers #4952924)
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.35, w: 4.6, h: 0.95, rectRadius: 0.06,
    fill: { color: C.paleBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Real pharma JD:  Pfizer: \"AI Data Engineer: LLMs / Agentic Systems\" (Cambridge, MA)", options: { fontSize: 9.5, bold: true, color: C.darkestBlue, breakLine: true } },
      { text: "Asks for: RAG systems, agentic LLM architectures, prompt engineering, Claude, vector databases, AWS production deployment", options: { fontSize: 9, color: C.ink, breakLine: true } },
      { text: "Source: Pfizer careers, job #4952924", options: { fontSize: 8, italic: true, color: C.gray } },
    ],
    { x: 0.65, y: 6.35, w: 4.3, h: 0.95, fontFace: "Arial", margin: 0, valign: "middle", paraSpaceAfter: 2 }
  );

  // --- Right: LEARNING SOURCES with screenshots ---
  s.addText("LEARNING SOURCES", {
    x: 5.4, y: 1.3, w: 7.43, h: 0.3, fontFace: "Arial", fontSize: 12,
    bold: true, color: C.uclaBlue, charSpacing: 2, margin: 0,
  });

  // Anthropic courses screenshot (portrait)
  s.addImage({ path: "/home/claude/nomnom/anthropic-courses.png", x: 5.4, y: 1.75, w: 2.9, h: 4.94 });
  s.addText("Anthropic courses", {
    x: 5.4, y: 6.75, w: 2.9, h: 0.28, fontFace: "Arial", fontSize: 10,
    color: C.gray, margin: 0, align: "center",
  });

  // Claude Certified Architect screenshot (landscape)
  s.addImage({ path: "/home/claude/nomnom/claude-architect-cert.png", x: 8.5, y: 1.75, w: 4.33, h: 1.52 });
  s.addText("Claude Certified Architect: Foundations", {
    x: 8.5, y: 3.32, w: 4.33, h: 0.28, fontFace: "Arial", fontSize: 10,
    color: C.gray, margin: 0, align: "center",
  });

  // Emphasis card: purpose is systematic learning, not the certificate
  s.addShape(pres.ShapeType.roundRect, {
    x: 8.5, y: 3.85, w: 4.33, h: 1.85, rectRadius: 0.06,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "The certificate is not the purpose.", options: { fontSize: 13, bold: true, breakLine: true } },
      { text: "Systematic learning of LLM harnessing is.", options: { fontSize: 13, bold: true, breakLine: true } },
      { text: "Structured curriculum > scattered tutorials: one complete framework, hands-on.", options: { fontSize: 10.5, italic: true } },
    ],
    { x: 8.7, y: 3.85, w: 3.93, h: 1.85, fontFace: "Arial",
      color: C.darkestBlue, margin: 0, valign: "middle", align: "center", paraSpaceAfter: 5 }
  );

  // Link card
  s.addShape(pres.ShapeType.roundRect, {
    x: 8.5, y: 5.95, w: 4.33, h: 0.75, rectRadius: 0.06,
    fill: { color: "F2F7FC" }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "All free at:  ", options: { color: C.ink, fontSize: 11.5 } },
      { text: "anthropic.skilljar.com", options: {
          color: C.uclaBlue, fontSize: 12.5, bold: true,
          hyperlink: { url: "https://anthropic.skilljar.com" },
        } },
    ],
    { x: 8.7, y: 5.95, w: 3.93, h: 0.75, fontFace: "Arial", margin: 0, valign: "middle", align: "center" }
  );

  s.addNotes(
    "SLIDE 5 - Skills & Learning Sources (4-5 min).\n" +
    "- These 12 are ATS-screening keywords from AI-engineer postings. Representative, NOT exhaustive.\n" +
    "- Real pharma example: Pfizer 'AI Data Engineer: LLMs/Agentic Systems' JD asks for RAG, agentic architectures, prompt engineering, Claude, vector DBs. Cited panel on slide; posting may be delisted.\n" +
    "- Learning sources: Anthropic courses + Claude Certified Architect path, all at anthropic.skilljar.com.\n" +
    "- Key message: the certificate is a by-product. The value is learning LLM harnessing systematically, in one complete framework.\n" +
    "- Bridge: 'Enough landscape. Let me show you what these skills look like in a real build: NomNom.'"
  );
}

// ============================================================
// SLIDE 6 — DIVIDER: Section III  [auto-generated signpost]
// ============================================================
{
  const s = roadmapSlide(2, "Section III \u00b7 Case Study: NomNom", "Where We Are");
  s.addNotes(
    "SLIDE 6 - Divider (5-10 seconds).\n" +
    "- Signpost: 'Now the case study: NomNom, big picture first.' Then advance."
  );
}

// ============================================================
// SLIDE 7 — NomNom: 3 Key Features (row of app screens, text above)
// [CONFIRMED: pending] — rev: 3 features, 1x row layout
// ============================================================
{
  const s = contentSlide("Section III \u00b7 Case Study: NomNom", "NomNom: Three Key Features");

  const phW = 2.15, phH = 4.65, phY = 2.5;

  function group(x, w, dark, num, title, desc) {
    s.addShape(pres.ShapeType.roundRect, {
      x: x - 0.15, y: 1.35, w: w + 0.3, h: 6.0, rectRadius: 0.1,
      fill: { color: dark ? C.darkestBlue : C.paleBlue }, line: { type: "none" },
    });
    s.addShape(pres.ShapeType.ellipse, {
      x: x, y: 1.5, w: 0.42, h: 0.42,
      fill: { color: dark ? C.gold : C.uclaBlue }, line: { type: "none" },
    });
    s.addText(num, {
      x: x, y: 1.5, w: 0.42, h: 0.42, fontFace: "Cambria", fontSize: 15,
      bold: true, color: dark ? C.darkestBlue : C.white, margin: 0, align: "center", valign: "middle",
    });
    s.addText(title, {
      x: x + 0.52, y: 1.44, w: w - 0.52, h: 0.55, fontFace: "Cambria", fontSize: 14.5,
      bold: true, color: dark ? C.gold : C.darkestBlue, margin: 0, valign: "middle",
    });
    s.addText(desc, {
      x: x, y: 2.02, w: w, h: 0.45, fontFace: "Arial", fontSize: 10,
      color: dark ? C.lightBlue : C.ink, margin: 0,
    });
  }

  // --- Feature 1: Log Food (2 screens: camera + recognition) ---
  group(0.5, 4.55, false, "1", "Log Food",
    "Photo, then recognition, then nutrition breakdown, auto-logged");
  s.addImage({ path: "/home/claude/nomnom/NomNom02.png", x: 0.5, y: phY, w: phW, h: phH });
  s.addImage({ path: "/home/claude/nomnom/NomNom03.png", x: 0.5 + phW + 0.25, y: phY, w: phW, h: phH });

  // --- Feature 2: Recap (dark card) ---
  group(5.4, 4.55, true, "2", "Weekly / Monthly / 6M Recap",
    "Trends over time: what went well + areas to improve");
  s.addImage({ path: "/home/claude/nomnom/NomNom06.png", x: 5.4, y: phY, w: phW, h: phH });
  s.addImage({ path: "/home/claude/nomnom/NomNom07.png", x: 5.4 + phW + 0.25, y: phY, w: phW, h: phH });

  // --- Feature 3: Health Chatbot (light card) ---
  group(10.3, 2.45, false, "3", "Health Chatbot",
    "Ask anything: multi-specialist investigation, one answer");
  s.addImage({ path: "/home/claude/nomnom/NomNom08.png", x: 10.45, y: phY, w: phW, h: phH });

  s.addNotes(
    "SLIDE 7 - Three Key Features (~1.5 min).\n" +
    "- F1 Log Food: walk the two screens: camera ('feed me a photo'), then recognition with nutrition breakdown and the cat's commentary.\n" +
    "- F2 Recap: Insight tab: W/M/6M toggle, 'doing well' + 'areas to improve', and per-macro trend lines against targets.\n" +
    "- F3 Chatbot (flagship, dark card): the 'why do I feel sleepy after lunch' investigation lives here; one model failed at this, specialists together succeed.\n" +
    "- Bridge: 'Two more screens, then the patterns behind all of this.'"
  );
}

// ============================================================
// SLIDE 8 — Inside the App: Diary & Personalization
// [CONFIRMED: pending] — rev: shows NomNom04, 05, 09
// ============================================================
{
  const s = contentSlide("Section III \u00b7 Case Study: NomNom", "Inside the App");

  const phoneW = 2.5, phoneH = 5.41, py = 1.35;
  const shots = [
    ["NomNom04.png", 0.6,  "Food Diary: calendar view, one photo per logged day"],
    ["NomNom05.png", 3.95, "Daily view: calorie ring, macro targets, entry history"],
    ["NomNom09.png", 7.3,  "Health profile: goal, biometrics, allergies, medical conditions"],
  ];
  shots.forEach(([f, x, cap]) => {
    s.addImage({ path: "/home/claude/nomnom/" + f, x, y: py, w: phoneW, h: phoneH });
    s.addText(cap, {
      x: x - 0.25, y: py + phoneH + 0.08, w: 3.0, h: 0.55, fontFace: "Arial", fontSize: 10,
      color: C.ink, margin: 0, align: "center",
    });
  });

  s.addShape(pres.ShapeType.roundRect, {
    x: 10.3, y: 1.75, w: 2.53, h: 3.1, rectRadius: 0.08,
    fill: { color: C.paleBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Personalization layer", options: { fontSize: 12.5, bold: true, color: C.darkestBlue, breakLine: true } },
      { text: "Goal, age, height & weight, allergies, and medical conditions feed every rating, recommendation, and coach answer.", options: { fontSize: 10.5, color: C.ink, breakLine: true } },
      { text: "Same question, different user: different answer.", options: { fontSize: 10.5, bold: true, color: C.uclaBlue } },
    ],
    { x: 10.5, y: 1.75, w: 2.13, h: 3.1, fontFace: "Arial", margin: 0, valign: "middle", paraSpaceAfter: 6 }
  );
  s.addShape(pres.ShapeType.roundRect, {
    x: 10.3, y: 5.05, w: 2.53, h: 1.7, rectRadius: 0.08,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText("Every screen you just saw is powered by a different orchestration pattern.", {
    x: 10.5, y: 5.05, w: 2.13, h: 1.7, fontFace: "Arial", fontSize: 11,
    bold: true, color: C.darkestBlue, margin: 0, valign: "middle", align: "center",
  });

  s.addNotes(
    "SLIDE 8 - Inside the App (~1 min).\n" +
    "- Diary calendar: streaks visible at a glance; daily view: ring + macro bars vs targets, timestamped entries.\n" +
    "- Profile: goal, biometrics, allergies (peanuts, milk tea), medical conditions: this is what makes ratings and coaching personal.\n" +
    "- Bridge: 'Now, the engineering: what patterns power these features?'"
  );
}

// ============================================================
// SLIDE 9 — Orchestration Patterns & Subagents (3 features)
// [CONFIRMED: pending]
// ============================================================
{
  const s = contentSlide("Section III \u00b7 Case Study: NomNom", "One Toolkit, Three Orchestration Patterns");

  const cols = [
    [0.5, 2.15, "FEATURE"],
    [2.75, 2.9, "PATTERN"],
    [5.75, 7.08, "SUBAGENTS INVOLVED"],
  ];
  cols.forEach(([x, w, label]) => {
    s.addText(label, {
      x, y: 1.3, w, h: 0.3, fontFace: "Arial", fontSize: 11,
      bold: true, color: C.uclaBlue, charSpacing: 2, margin: 0,
    });
  });

  const rows = [
    ["1. Log Food", "Sequential Pipeline", "Recognition  >  Web Search  >  Nutrition"],
    ["2. Recap (weekly / monthly / 6M)", "Aggregation Pipeline", "History  >  Aggregation  >  Trend  >  Visualization"],
    ["3. Health Chatbot", "Routing w/ Specialists", "Classification  >  [ Specialists in parallel ]  >  Synthesizer"],
  ];
  let ry = 1.68;
  rows.forEach(([f, p, a], i) => {
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.5, y: ry, w: 12.33, h: 0.78, rectRadius: 0.05,
      fill: { color: i % 2 ? "F2F7FC" : C.paleBlue }, line: { type: "none" },
    });
    s.addText(f, { x: 0.7, y: ry, w: 2.0, h: 0.78, fontFace: "Arial", fontSize: 11.5, bold: true, color: C.darkestBlue, margin: 0, valign: "middle" });
    s.addText(p, { x: 2.75, y: ry, w: 2.85, h: 0.78, fontFace: "Arial", fontSize: 11.5, bold: true, color: C.uclaBlue, margin: 0, valign: "middle" });
    s.addText(a, { x: 5.75, y: ry, w: 6.95, h: 0.78, fontFace: "Courier New", fontSize: 10.5, color: C.ink, margin: 0, valign: "middle" });
    ry += 0.78 + 0.12;
  });

  // Shared subagent matrix + insight
  s.addText("SHARED SUBAGENTS (reused across features)", {
    x: 0.5, y: 4.55, w: 7.3, h: 0.3, fontFace: "Arial", fontSize: 11,
    bold: true, color: C.uclaBlue, charSpacing: 2, margin: 0,
  });
  const agents = [
    ["Food Recognition", [1, 0, 1]],
    ["Web Search",       [1, 0, 1]],
    ["History Search",   [0, 1, 1]],
    ["Profile",          [0, 0, 1]],
    ["Synthesizer",      [0, 0, 1]],
  ];
  ["F1", "F2", "F3"].forEach((h, j) => {
    s.addText(h, {
      x: 3.4 + j * 0.9, y: 4.9, w: 0.9, h: 0.3, fontFace: "Arial", fontSize: 10.5,
      bold: true, color: C.gray, margin: 0, align: "center",
    });
  });
  agents.forEach(([name, use], i) => {
    const ay = 5.25 + i * 0.36;
    s.addText(name, {
      x: 0.5, y: ay, w: 2.8, h: 0.3, fontFace: "Arial", fontSize: 10.5,
      color: C.ink, margin: 0, valign: "middle",
    });
    use.forEach((u, j) => {
      if (u) s.addShape(pres.ShapeType.ellipse, {
        x: 3.4 + j * 0.9 + 0.36, y: ay + 0.075, w: 0.16, h: 0.16,
        fill: { color: C.uclaBlue }, line: { type: "none" },
      });
    });
  });

  s.addShape(pres.ShapeType.roundRect, {
    x: 7.85, y: 4.95, w: 4.98, h: 2.1, rectRadius: 0.08,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Same toolkit, different orchestration.", options: { fontSize: 14.5, bold: true, breakLine: true } },
      { text: "5 reusable subagents, 3 patterns: the pattern choice, not the agents, is the design decision.", options: { fontSize: 11.5 } },
    ],
    { x: 8.05, y: 4.95, w: 4.58, h: 2.1, fontFace: "Arial",
      color: C.darkestBlue, margin: 0, valign: "middle", align: "center", paraSpaceAfter: 5 }
  );

  s.addNotes(
    "SLIDE 9 - Patterns & Subagents (~2 min).\n" +
    "- Walk the table top-down: each feature maps to a different orchestration pattern.\n" +
    "- Matrix: the SAME 5 subagents are reused; Recognition & Web Search serve both Log Food and Chatbot.\n" +
    "- Key insight: the design decision is the orchestration pattern, not the agents.\n" +
    "- Bridge: 'Words are abstract. Let me draw all three patterns.'"
  );
}

// ============================================================
// SLIDE 10 — The Three Patterns, Visualized (+ cross-cutting techniques)
// [CONFIRMED: pending]
// ============================================================
{
  const s = contentSlide("Section III \u00b7 Case Study: NomNom", "The Three Patterns, Visualized");

  function fbox(x, y, w, label, opts = {}) {
    s.addShape(pres.ShapeType.roundRect, {
      x, y, w, h: 0.42, rectRadius: 0.06,
      fill: { color: opts.fill || C.paleBlue },
      line: opts.gold ? { color: C.darkGold, width: 1.5 } : { color: C.uclaBlue, width: 0.75 },
    });
    s.addText(label, {
      x, y, w, h: 0.42, fontFace: "Arial", fontSize: opts.fs || 9,
      bold: true, color: opts.color || C.darkestBlue, margin: 0, align: "center", valign: "middle",
    });
  }
  function arrow(x1, y1, x2, y2) {
    s.addShape(pres.ShapeType.line, {
      x: Math.min(x1, x2), y: Math.min(y1, y2),
      w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
      flipV: ((x2 - x1) > 0 && (y2 - y1) < 0) || ((x2 - x1) < 0 && (y2 - y1) > 0),
      flipH: (x2 - x1) < 0,
      line: { color: C.uclaBlue, width: 1.5, endArrowType: "triangle" },
    });
  }
  function quadTitle(x, y, num, pattern, feature) {
    s.addText(
      [
        { text: num + "  " + pattern, options: { fontSize: 13, bold: true, color: C.darkestBlue } },
        { text: "   (" + feature + ")", options: { fontSize: 11, italic: true, color: C.gray } },
      ],
      { x, y, w: 5.9, h: 0.32, fontFace: "Arial", margin: 0 }
    );
  }

  [[0.5, 1.4], [6.95, 1.4], [0.5, 4.35]].forEach(([x, y]) => {
    s.addShape(pres.ShapeType.roundRect, {
      x, y, w: 5.9, h: 2.75, rectRadius: 0.08,
      fill: { color: "FAFCFE" }, line: { color: "D5E3F0", width: 1 },
    });
  });

  // --- Q1: Sequential Pipeline (Log Food) ---
  quadTitle(0.7, 1.55, "1", "Sequential Pipeline", "Log Food");
  {
    const y = 2.7;
    fbox(0.8, y, 1.45, "Recognition");
    arrow(2.25, y + 0.21, 2.65, y + 0.21);
    fbox(2.65, y, 1.45, "Web Search");
    arrow(4.1, y + 0.21, 4.5, y + 0.21);
    fbox(4.5, y, 1.45, "Nutrition");
    s.addText("Each step needs the previous step's output", {
      x: 0.7, y: 3.55, w: 5.5, h: 0.3, fontFace: "Arial", fontSize: 9.5, italic: true, color: C.gray, margin: 0, align: "center",
    });
  }

  // --- Q2: Aggregation Pipeline (Recap) ---
  quadTitle(7.15, 1.55, "2", "Aggregation Pipeline", "Weekly / Monthly / 6M Recap");
  {
    const y = 2.7;
    fbox(7.2, y, 1.25, "History");
    arrow(8.45, y + 0.21, 8.75, y + 0.21);
    fbox(8.75, y, 1.25, "Aggregation");
    arrow(10.0, y + 0.21, 10.3, y + 0.21);
    fbox(10.3, y, 1.15, "Trend");
    arrow(11.45, y + 0.21, 11.75, y + 0.21);
    fbox(11.75, y, 1.0, "Viz");
    s.addText("Many records in, one summary out", {
      x: 7.15, y: 3.55, w: 5.5, h: 0.3, fontFace: "Arial", fontSize: 9.5, italic: true, color: C.gray, margin: 0, align: "center",
    });
  }

  // --- Q3: Routing with Specialists (Health Chatbot) ---
  quadTitle(0.7, 4.5, "3", "Routing with Specialists", "Health Chatbot");
  {
    fbox(0.8, 5.55, 1.35, "Classification");
    const specs = ["Metabolic", "Sleep", "Nutrition", "Activity"];
    specs.forEach((sp, i) => {
      const sy = 4.95 + i * 0.52;
      fbox(2.6, sy, 1.25, sp, { fs: 8.5 });
      arrow(2.15, 5.76, 2.6, sy + 0.21);
      arrow(3.85, sy + 0.21, 4.3, 5.76);
    });
    fbox(4.3, 5.55, 1.55, "Synthesizer", { fill: C.darkestBlue, color: C.white });
    s.addText("specialists in parallel", {
      x: 0.7, y: 6.15, w: 1.55, h: 0.25, fontFace: "Arial", fontSize: 8, italic: true, color: C.uclaBlue, margin: 0, align: "center",
    });
  }

  // --- Q4: Cross-cutting techniques card ---
  s.addShape(pres.ShapeType.roundRect, {
    x: 6.95, y: 4.35, w: 5.9, h: 2.75, rectRadius: 0.08,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText("CROSS-CUTTING TECHNIQUES", {
    x: 7.2, y: 4.55, w: 5.4, h: 0.3, fontFace: "Arial", fontSize: 11,
    bold: true, color: C.gold, charSpacing: 2, margin: 0,
  });
  s.addText(
    [
      { text: "Caching:  ", options: { bold: true, color: C.gold } },
      { text: "recognition & nutrition results are computed once at log time, then reused everywhere (details in Section IV).", options: { color: C.white, breakLine: true } },
      { text: "Parallelism:  ", options: { bold: true, color: C.gold } },
      { text: "independent work (the specialists) runs concurrently: latency drops without quality loss.", options: { color: C.white, breakLine: true } },
      { text: "These apply inside every pattern, not just one.", options: { italic: true, color: C.lightBlue } },
    ],
    { x: 7.2, y: 4.95, w: 5.4, h: 2.0, fontFace: "Arial", fontSize: 11,
      margin: 0, valign: "top", paraSpaceAfter: 7 }
  );

  s.addNotes(
    "SLIDE 10 - Patterns Visualized (~2 min).\n" +
    "- Walk 1-3: sequential (each step needs previous output), aggregation (many records to one summary), routing (classify, fan out to specialists in parallel, synthesize).\n" +
    "- Pattern 3 is the flagship: the 'sleepy after lunch' investigation; the specialist fan-out IS the multi-factor problem: glucose, sleep, nutrition, activity as parallel experts.\n" +
    "- Cross-cutting card: caching and parallelism are techniques used INSIDE the patterns; details in Section IV.\n" +
    "- Bridge: 'That's WHAT NomNom does. Section IV: HOW to build it reliably.'"
  );
}

// ============================================================
// SLIDE 11 — DIVIDER: Section IV  [auto-generated signpost]
// ============================================================
{
  const s = roadmapSlide(3, "Section IV \u00b7 Technical Implementation", "Where We Are");
  s.addNotes(
    "SLIDE 11 - Divider (5-10 seconds).\n" +
    "- Signpost: 'Now we go deeper: how to actually build this reliably.' Then advance.\n" +
    "- This opens the longest section (13-16 min); the next slide gives its internal roadmap."
  );
}

// ============================================================
// SLIDE 12 — Section IV Roadmap  [CONFIRMED: pending]
// ============================================================
{
  const s = contentSlide("Section IV · Technical Implementation", "Building Reliable Multi-Agent Systems: The Roadmap", null);

  const parts = [
    ["A", "FOUNDATION", "2 min", [
      "What is an agent?",
      "Five limits of a single agent",
      "When to split: the decision rule",
    ]],
    ["B", "DESIGN SPACE", "4-5 min", [
      "Three orthogonal dimensions",
      "NomNom's architecture choices",
      "Orchestrator-Workers pattern",
    ]],
    ["C", "BUILDING BLOCKS", "2 min", [
      "5 message types: the communication contract",
      "Schema enforcement: why it matters",
    ]],
    ["D", "MAKING IT RELIABLE", "3-4 min", [
      "Failure modes: cascading, amplification, decay",
      "Safety bounds: tokens, calls, timeout, depth",
      "Observability: trace, attribution, replay",
    ]],
    ["E", "REAL IMPLEMENTATION", "2-2.5 min", [
      "System architecture: iOS > Backend > DB",
      "Dev workflow: CLAUDE.md, iterations, BUGLOG",
    ]],
  ];

  const colW = 2.33, gap = 0.17, top = 2.2, cardH = 4.3;
  const xs = parts.map((_, i) => 0.5 + i * (colW + gap));

  // Path spine: circles + arrows
  xs.forEach((x, i) => {
    if (i < parts.length - 1) {
      s.addShape(pres.ShapeType.line, {
        x: x + colW / 2 + 0.3, y: 1.72, w: colW + gap - 0.6, h: 0,
        line: { color: C.uclaBlue, width: 1.75, endArrowType: "triangle" },
      });
    }
  });
  xs.forEach((x, i) => {
    s.addShape(pres.ShapeType.ellipse, {
      x: x + colW / 2 - 0.28, y: 1.44, w: 0.56, h: 0.56,
      fill: { color: C.darkestBlue }, line: { color: C.gold, width: 1.5 },
    });
    s.addText(parts[i][0], {
      x: x + colW / 2 - 0.28, y: 1.44, w: 0.56, h: 0.56, fontFace: "Cambria",
      fontSize: 18, bold: true, color: C.gold, margin: 0, align: "center", valign: "middle",
    });
  });

  // Part cards
  parts.forEach(([letter, title, time, items], i) => {
    const x = xs[i];
    s.addShape(pres.ShapeType.roundRect, {
      x, y: top, w: colW, h: cardH, rectRadius: 0.08,
      fill: { color: i === 1 || i === 3 ? C.paleBlue : "F2F7FC" }, line: { type: "none" },
    });
    s.addText(title, {
      x: x + 0.14, y: top + 0.14, w: colW - 0.28, h: 0.55, fontFace: "Arial",
      fontSize: 12, bold: true, color: C.darkestBlue, margin: 0, valign: "middle",
    });
    // time chip
    s.addShape(pres.ShapeType.roundRect, {
      x: x + 0.14, y: top + 0.72, w: 0.95, h: 0.32, rectRadius: 0.16,
      fill: { color: C.darkestBlue }, line: { type: "none" },
    });
    s.addText(time, {
      x: x + 0.14, y: top + 0.72, w: 0.95, h: 0.32, fontFace: "Arial", fontSize: 9.5,
      bold: true, color: C.gold, margin: 0, align: "center", valign: "middle",
    });
    s.addText(
      items.map((it, j) => ({
        text: it, options: { bullet: { code: "2022" }, breakLine: j < items.length - 1 },
      })),
      { x: x + 0.14, y: top + 1.2, w: colW - 0.28, h: cardH - 1.4, fontFace: "Arial",
        fontSize: 10, color: C.ink, margin: 0, paraSpaceAfter: 5, valign: "top" }
    );
  });

  s.addText("16 slides ahead  ·  13-17 min  ·  then production reality, takeaways & Q&A", {
    x: 0.5, y: 6.75, w: 12.33, h: 0.35, fontFace: "Arial", fontSize: 11.5,
    italic: true, color: C.gray, margin: 0, align: "center",
  });

  s.addNotes(
    "SLIDE 12 - Section IV Roadmap (~1 min).\n" +
    "- Five parts, A to E: foundation, design space, building blocks, reliability, real implementation.\n" +
    "- Point at the time chips: B (design space) and D (reliability) are the meat; A/C/E are fast.\n" +
    "- Set expectations: this is the how-to core of the talk; concepts land on NomNom every time.\n" +
    "- Bridge: 'Part A. First: what exactly is an agent?'"
  );
}

// ============================================================
// SLIDE 13 — What is an Agent?  [CONFIRMED: pending]
// ============================================================
{
  const s = contentSlide("Section IV · Part A: Foundation", "What is an Agent?", 0);

  function arrow13(x1, y1, x2, y2) {
    s.addShape(pres.ShapeType.line, {
      x: Math.min(x1, x2), y: Math.min(y1, y2),
      w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
      flipV: ((x2 - x1) > 0 && (y2 - y1) < 0) || ((x2 - x1) < 0 && (y2 - y1) > 0),
      flipH: (x2 - x1) < 0,
      line: { color: C.uclaBlue, width: 1.75, endArrowType: "triangle" },
    });
  }

  // ---------- Left: LLM = stateless function ----------
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 1.45, w: 5.35, h: 5.25, rectRadius: 0.1,
    fill: { color: "F2F7FC" }, line: { type: "none" },
  });
  s.addText("LLM: a stateless function", {
    x: 0.75, y: 1.62, w: 4.9, h: 0.4, fontFace: "Cambria", fontSize: 17,
    bold: true, color: C.darkestBlue, margin: 0,
  });
  // text in -> [LLM] -> text out
  const ly = 2.45;
  s.addShape(pres.ShapeType.roundRect, { x: 0.85, y: ly, w: 1.25, h: 0.5, rectRadius: 0.06, fill: { color: C.white }, line: { color: C.uclaBlue, width: 1 } });
  s.addText("text in", { x: 0.85, y: ly, w: 1.25, h: 0.5, fontFace: "Arial", fontSize: 10.5, color: C.ink, margin: 0, align: "center", valign: "middle" });
  arrow13(2.1, ly + 0.25, 2.55, ly + 0.25);
  s.addShape(pres.ShapeType.roundRect, { x: 2.55, y: ly, w: 1.3, h: 0.5, rectRadius: 0.06, fill: { color: C.darkestBlue }, line: { type: "none" } });
  s.addText("LLM", { x: 2.55, y: ly, w: 1.3, h: 0.5, fontFace: "Arial", fontSize: 12, bold: true, color: C.gold, margin: 0, align: "center", valign: "middle" });
  arrow13(3.85, ly + 0.25, 4.3, ly + 0.25);
  s.addShape(pres.ShapeType.roundRect, { x: 4.3, y: ly, w: 1.25, h: 0.5, rectRadius: 0.06, fill: { color: C.white }, line: { color: C.uclaBlue, width: 1 } });
  s.addText("text out", { x: 4.3, y: ly, w: 1.25, h: 0.5, fontFace: "Arial", fontSize: 10.5, color: C.ink, margin: 0, align: "center", valign: "middle" });

  s.addText(
    [
      { text: "No memory between calls", options: { bullet: { code: "2022" }, breakLine: true } },
      { text: "Each invocation starts completely fresh", options: { bullet: { code: "2022" }, breakLine: true } },
      { text: "By call 2, it has forgotten call 1", options: { bullet: { code: "2022" } } },
    ],
    { x: 0.85, y: 3.35, w: 4.7, h: 1.5, fontFace: "Arial", fontSize: 12,
      color: C.ink, margin: 0, paraSpaceAfter: 6 }
  );
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.85, y: 5.15, w: 4.65, h: 0.55, rectRadius: 0.06,
    fill: { color: "E8EEF5" }, line: { type: "none" },
  });
  s.addText("claude.messages.create(...)", {
    x: 1.0, y: 5.15, w: 4.4, h: 0.55, fontFace: "Courier New", fontSize: 11.5,
    color: C.darkestBlue, margin: 0, valign: "middle",
  });
  s.addText("one call = one function evaluation, nothing more", {
    x: 0.85, y: 5.95, w: 4.7, h: 0.35, fontFace: "Arial", fontSize: 10.5,
    italic: true, color: C.gray, margin: 0,
  });

  // ---------- Right: AGENT = LLM + harness (the loop) ----------
  s.addShape(pres.ShapeType.roundRect, {
    x: 6.15, y: 1.45, w: 6.68, h: 5.25, rectRadius: 0.1,
    fill: { color: C.paleBlue }, line: { type: "none" },
  });
  s.addText("AGENT: LLM + harness (loop + memory + tools)", {
    x: 6.4, y: 1.62, w: 6.2, h: 0.4, fontFace: "Cambria", fontSize: 17,
    bold: true, color: C.darkestBlue, margin: 0,
  });

  // Loop nodes
  s.addShape(pres.ShapeType.roundRect, { x: 7.9, y: 2.35, w: 1.7, h: 0.55, rectRadius: 0.06, fill: { color: C.darkestBlue }, line: { type: "none" } });
  s.addText("Call LLM", { x: 7.9, y: 2.35, w: 1.7, h: 0.55, fontFace: "Arial", fontSize: 11.5, bold: true, color: C.gold, margin: 0, align: "center", valign: "middle" });

  s.addShape(pres.ShapeType.roundRect, { x: 10.0, y: 4.05, w: 1.9, h: 0.55, rectRadius: 0.06, fill: { color: C.white }, line: { color: C.uclaBlue, width: 1 } });
  s.addText("Execute tool call", { x: 10.0, y: 4.05, w: 1.9, h: 0.55, fontFace: "Arial", fontSize: 10.5, bold: true, color: C.darkestBlue, margin: 0, align: "center", valign: "middle" });

  s.addShape(pres.ShapeType.roundRect, { x: 6.55, y: 4.05, w: 2.0, h: 0.55, rectRadius: 0.06, fill: { color: C.white }, line: { color: C.uclaBlue, width: 1 } });
  s.addText("Append to memory", { x: 6.55, y: 4.05, w: 2.0, h: 0.55, fontFace: "Arial", fontSize: 10.5, bold: true, color: C.darkestBlue, margin: 0, align: "center", valign: "middle" });

  // Loop arrows: CallLLM -> Execute -> Append -> CallLLM
  arrow13(9.35, 2.9, 10.6, 4.05);
  arrow13(10.0, 4.33, 8.55, 4.33);
  arrow13(7.35, 4.05, 8.2, 2.9);
  s.addText("repeat until the model stops asking for tools", {
    x: 7.7, y: 3.45, w: 3.2, h: 0.3, fontFace: "Arial", fontSize: 9,
    italic: true, color: C.uclaBlue, margin: 0, align: "center",
  });

  // Exit to final answer
  arrow13(9.6, 2.62, 11.15, 2.62);
  s.addShape(pres.ShapeType.roundRect, { x: 11.15, y: 2.35, w: 1.45, h: 0.55, rectRadius: 0.06, fill: { color: C.gold }, line: { type: "none" } });
  s.addText("final answer", { x: 11.15, y: 2.35, w: 1.45, h: 0.55, fontFace: "Arial", fontSize: 10.5, bold: true, color: C.darkestBlue, margin: 0, align: "center", valign: "middle" });

  // Memory + tools annotations
  s.addText(
    [
      { text: "MEMORY  ", options: { bold: true, color: C.uclaBlue } },
      { text: "the growing context list: every turn appends", options: { color: C.ink, breakLine: true } },
      { text: "TOOLS  ", options: { bold: true, color: C.uclaBlue } },
      { text: "executable actions: search, database, code", options: { color: C.ink } },
    ],
    { x: 6.55, y: 5.05, w: 5.9, h: 0.85, fontFace: "Arial", fontSize: 11,
      margin: 0, paraSpaceAfter: 4 }
  );
  s.addText("the harness is ordinary code; the LLM is the only intelligent part", {
    x: 6.55, y: 6.05, w: 5.9, h: 0.35, fontFace: "Arial", fontSize: 10.5,
    italic: true, color: C.gray, margin: 0,
  });

  // Bottom example strip
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.9, w: 12.33, h: 0.45, rectRadius: 0.06,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText("A metabolic specialist running 10 turns = ONE agent (one context, one loop) making 10 LLM calls. Not 10 agents.", {
    x: 0.7, y: 6.9, w: 11.9, h: 0.45, fontFace: "Arial", fontSize: 11.5,
    bold: true, color: C.darkestBlue, margin: 0, valign: "middle", align: "center",
  });

  s.addNotes(
    "SLIDE 13 - What is an Agent? (~45s).\n" +
    "- Left: LLM is a stateless function: text in, text out, forgets call 1 by call 2.\n" +
    "- Right: agent = LLM wrapped in a harness. Walk the loop: call LLM, execute the tool it requests, append the result to memory, repeat; when it stops asking for tools, that's the final answer.\n" +
    "- Emphasize: the harness is ordinary code; the LLM is the only intelligent part.\n" +
    "- Gold strip: 10 turns = one agent x 10 calls, not 10 agents. This definition matters for everything that follows.\n" +
    "- Bridge: 'So why not just one big agent? Five reasons.'"
  );
}

// ============================================================
// SLIDE 14 — Five Limits of a Single Agent  [CONFIRMED: pending]
// ============================================================
{
  const s = contentSlide("Section IV · Part A: Foundation", "Why Not One Big Agent? Five Limits", 0);

  const limits = [
    ["1", "Bounded memory",
      "The context window fills up",
      "6 months of glucose + sleep + meal logs won't fit: truncate (lose data) or split calls (lose money & time)"],
    ["2", "Attention dilution",
      "Jack of all trades, master of none",
      "One model doing glucose + sleep + nutrition + activity is mediocre at all four; a specialist is excellent at one"],
    ["3", "Latency",
      "Sequential work is slow",
      "Glucose 20s + sleep 15s + nutrition 20s = 55s in a row; run in parallel and you wait only for the slowest (~20s)"],
    ["4", "Single identity",
      "One instance can't parallelize",
      "One context can't analyze glucose AND sleep at the same time; parallel work needs separate agents"],
    ["5", "Privilege coupling",
      "All-or-nothing access",
      "One agent holding health + payment + history data means one compromise loses everything; give each agent only what it needs"],
  ];

  let y = 1.35;
  const rowH = 1.0, rowGap = 0.1;
  limits.forEach(([num, name, problem, example]) => {
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.5, y, w: 12.33, h: rowH, rectRadius: 0.07,
      fill: { color: "F2F7FC" }, line: { type: "none" },
    });
    s.addShape(pres.ShapeType.ellipse, {
      x: 0.72, y: y + rowH / 2 - 0.26, w: 0.52, h: 0.52,
      fill: { color: C.uclaBlue }, line: { type: "none" },
    });
    s.addText(num, {
      x: 0.72, y: y + rowH / 2 - 0.26, w: 0.52, h: 0.52, fontFace: "Cambria", fontSize: 16,
      bold: true, color: C.white, margin: 0, align: "center", valign: "middle",
    });
    s.addText(
      [
        { text: name, options: { fontSize: 13.5, bold: true, color: C.darkestBlue, breakLine: true } },
        { text: problem, options: { fontSize: 10.5, italic: true, color: C.uclaBlue } },
      ],
      { x: 1.45, y, w: 3.05, h: rowH, fontFace: "Arial", margin: 0, valign: "middle", paraSpaceAfter: 2 }
    );
    s.addText(example, {
      x: 4.7, y, w: 7.95, h: rowH, fontFace: "Arial", fontSize: 11,
      color: C.ink, margin: 0, valign: "middle",
    });
    y += rowH + rowGap;
  });

  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.95, w: 12.33, h: 0.42, rectRadius: 0.06,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText("Every limit points the same direction: split the work. But splitting has a cost. When is it worth it?", {
    x: 0.7, y: 6.95, w: 11.9, h: 0.42, fontFace: "Arial", fontSize: 11.5,
    bold: true, color: C.darkestBlue, margin: 0, valign: "middle", align: "center",
  });

  s.addNotes(
    "SLIDE 14 - Five Limits (~1 min).\n" +
    "- Walk rows 1-5, each with its NomNom example: context overflow on 6 months of data; mediocre generalist vs excellent specialist; 55s sequential vs ~20s parallel; one context can't fork; one compromised agent shouldn't lose everything.\n" +
    "- Rows 3+4 are related: latency is WHY you want parallel, single identity is WHY parallel needs multiple agents.\n" +
    "- Gold strip sets up the next slide: splitting helps, but it isn't free.\n" +
    "- Bridge: 'So when do you split? There's a one-line decision rule.'"
  );
}

// ============================================================
// SLIDE 15 — The Decision Rule: When to Split  [CONFIRMED: pending]
// ============================================================
{
  const s = contentSlide("Section IV · Part A: Foundation", "The Decision Rule: When to Split", 0);

  // Formula banner
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 1.5, w: 12.33, h: 1.15, rectRadius: 0.1,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Split when   ", options: { fontSize: 20, color: C.white } },
      { text: "( benefit of parallelism )", options: { fontSize: 20, bold: true, color: C.white } },
      { text: "  >>  ", options: { fontSize: 26, bold: true, color: C.gold } },
      { text: "( communication cost )", options: { fontSize: 20, bold: true, color: C.white } },
    ],
    { x: 0.7, y: 1.5, w: 11.9, h: 1.15, fontFace: "Cambria", margin: 0, valign: "middle", align: "center" }
  );

  // helper: labeled duration bar (scale: 60s -> 3.5in)
  function bar(x, y, label, secs, color) {
    const w = (secs / 60) * 3.5;
    s.addText(label, {
      x, y: y - 0.02, w: 1.55, h: 0.34, fontFace: "Arial", fontSize: 10.5, color: C.ink, margin: 0, valign: "middle",
    });
    s.addShape(pres.ShapeType.roundRect, {
      x: x + 1.6, y, w, h: 0.3, rectRadius: 0.05, fill: { color }, line: { type: "none" },
    });
    s.addText(secs + "s", {
      x: x + 1.6 + w + 0.08, y: y - 0.02, w: 0.7, h: 0.34, fontFace: "Arial", fontSize: 10.5,
      bold: true, color: C.darkestBlue, margin: 0, valign: "middle",
    });
  }

  // --- Case 1: NomNom -> SPLIT ---
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 3.0, w: 5.9, h: 3.35, rectRadius: 0.1,
    fill: { color: C.paleBlue }, line: { type: "none" },
  });
  s.addText("NomNom: 4 specialists on one investigation", {
    x: 0.75, y: 3.15, w: 5.4, h: 0.35, fontFace: "Arial", fontSize: 13.5,
    bold: true, color: C.darkestBlue, margin: 0,
  });
  bar(0.75, 3.7, "Sequential", 60, "B8CDE0");
  bar(0.75, 4.15, "Parallel", 30, C.uclaBlue);
  s.addText(
    [
      { text: "Benefit:  ", options: { bold: true, color: C.darkestBlue } },
      { text: "2x speedup (save 30s on every question)", options: { color: C.ink, breakLine: true } },
      { text: "Cost:  ", options: { bold: true, color: C.darkestBlue } },
      { text: "light orchestration overhead", options: { color: C.ink } },
    ],
    { x: 0.75, y: 4.65, w: 5.4, h: 0.8, fontFace: "Arial", fontSize: 11.5, margin: 0, paraSpaceAfter: 4 }
  );
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.75, y: 5.6, w: 5.4, h: 0.55, rectRadius: 0.08,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText("VERDICT: SPLIT. Clear win.", {
    x: 0.75, y: 5.6, w: 5.4, h: 0.55, fontFace: "Arial", fontSize: 13,
    bold: true, color: C.darkestBlue, margin: 0, align: "center", valign: "middle",
  });

  // --- Case 2: small task -> DON'T SPLIT ---
  s.addShape(pres.ShapeType.roundRect, {
    x: 6.95, y: 3.0, w: 5.9, h: 3.35, rectRadius: 0.1,
    fill: { color: "F2F7FC" }, line: { type: "none" },
  });
  s.addText("Small task: 2 agents on a homework problem", {
    x: 7.2, y: 3.15, w: 5.4, h: 0.35, fontFace: "Arial", fontSize: 13.5,
    bold: true, color: C.darkestBlue, margin: 0,
  });
  bar(7.2, 3.7, "Sequential", 32, "B8CDE0");
  bar(7.2, 4.15, "Parallel", 30, C.uclaBlue);
  s.addText(
    [
      { text: "Benefit:  ", options: { bold: true, color: C.darkestBlue } },
      { text: "1.07x speedup (save 2 seconds)", options: { color: C.ink, breakLine: true } },
      { text: "Cost:  ", options: { bold: true, color: C.darkestBlue } },
      { text: "real coordination complexity", options: { color: C.ink } },
    ],
    { x: 7.2, y: 4.65, w: 5.4, h: 0.8, fontFace: "Arial", fontSize: 11.5, margin: 0, paraSpaceAfter: 4 }
  );
  s.addShape(pres.ShapeType.roundRect, {
    x: 7.2, y: 5.6, w: 5.4, h: 0.55, rectRadius: 0.08,
    fill: { color: "D8DDE3" }, line: { type: "none" },
  });
  s.addText("VERDICT: DON'T SPLIT. Not worth it.", {
    x: 7.2, y: 5.6, w: 5.4, h: 0.55, fontFace: "Arial", fontSize: 13,
    bold: true, color: C.darkestBlue, margin: 0, align: "center", valign: "middle",
  });

  s.addText("Don't split just because you can. Split when the math says so. Next: the design choices this rule unlocks.", {
    x: 0.5, y: 6.75, w: 12.33, h: 0.35, fontFace: "Arial", fontSize: 12,
    bold: true, color: C.uclaBlue, margin: 0, align: "center",
  });

  s.addNotes(
    "SLIDE 15 - Decision Rule (~45s).\n" +
    "- One-line rule: split when benefit of parallelism far exceeds communication cost.\n" +
    "- Left: NomNom saves 30s per question for trivial overhead: split.\n" +
    "- Right: 2-second gain for real coordination complexity: don't. The bars make the ratio visible: near-equal bars = don't split.\n" +
    "- Anti-hype note: multi-agent is not automatically better; the rule cuts both ways.\n" +
    "- Bridge: 'You've decided to split. Now: HOW? Three design dimensions.'"
  );
}

// ============================================================
// SLIDE 16 — Design Space: Three Orthogonal Dimensions  [CONFIRMED: pending]
// ============================================================
{
  const s = contentSlide("Section IV · Part B: Design Space", "The Design Space: Three Orthogonal Dimensions", 1);

  // Framing strip
  s.addText("Three independent axes. Every multi-agent system is a point in this space: you mix and match, and every choice is a tradeoff.", {
    x: 0.5, y: 1.25, w: 12.33, h: 0.35, fontFace: "Arial", fontSize: 12.5,
    italic: true, color: C.ink, margin: 0, align: "center",
  });

  const dims = [
    ["DIMENSION 1: CONTROL", "How work gets decided", [
      ["Centralized", "One coordinator decides everything: simple, auditable; bottleneck at scale", true],
      ["Hierarchical", "Team leads under a top coordinator: scales further, more complex", false],
      ["Decentralized", "Peers negotiate directly: flexible, but hard to debug", false],
    ]],
    ["DIMENSION 2: COMMUNICATION", "How agents talk", [
      ["Star", "Hub-and-spoke: n links, linear scaling; all traffic through the hub", true],
      ["Tree", "Layered: messages flow through levels", false],
      ["Mesh", "Fully connected: max parallelism, n\u00b2 links to manage", false],
    ]],
    ["DIMENSION 3: AGENT PROPERTIES", "What each agent is", [
      ["Ephemeral vs. Persistent", "Fresh start each run vs. memory across runs", "Ephemeral"],
      ["Specialized vs. Generalist", "Expert at one thing vs. jack-of-all-trades", "Specialized"],
      ["Stateless vs. Stateful", "No internal state between messages vs. accumulating state", "Stateless"],
    ]],
  ];

  const colW = 3.95, gap = 0.17;

  // mini topology glyphs (nodes + edges) drawn inside option cards
  function node(cx, cy, r, hub) {
    s.addShape(pres.ShapeType.ellipse, {
      x: cx - r, y: cy - r, w: 2 * r, h: 2 * r,
      fill: { color: hub ? C.darkestBlue : C.uclaBlue },
      line: hub ? { color: C.gold, width: 1.25 } : { type: "none" },
    });
  }
  function edge(x1, y1, x2, y2) {
    s.addShape(pres.ShapeType.line, {
      x: Math.min(x1, x2), y: Math.min(y1, y2),
      w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
      flipV: ((x2 - x1) > 0 && (y2 - y1) < 0) || ((x2 - x1) < 0 && (y2 - y1) > 0),
      line: { color: "8BB8E8", width: 1 },
    });
  }
  function glyph(name, gx, gy) {
    const P = (fx, fy) => [gx + fx, gy + fy];
    if (name === "Centralized") {
      const hub = P(0.5, 0.12), kids = [P(0.13, 0.72), P(0.5, 0.72), P(0.87, 0.72)];
      kids.forEach(k => edge(hub[0], hub[1], k[0], k[1]));
      node(hub[0], hub[1], 0.09, true); kids.forEach(k => node(k[0], k[1], 0.06));
    } else if (name === "Hierarchical") {
      const r = P(0.5, 0.08), m = [P(0.22, 0.44), P(0.78, 0.44)];
      const l = [P(0.08, 0.8), P(0.36, 0.8), P(0.64, 0.8), P(0.92, 0.8)];
      m.forEach(mm => edge(r[0], r[1], mm[0], mm[1]));
      edge(m[0][0], m[0][1], l[0][0], l[0][1]); edge(m[0][0], m[0][1], l[1][0], l[1][1]);
      edge(m[1][0], m[1][1], l[2][0], l[2][1]); edge(m[1][0], m[1][1], l[3][0], l[3][1]);
      node(r[0], r[1], 0.08, true); m.forEach(mm => node(mm[0], mm[1], 0.06));
      l.forEach(ll => node(ll[0], ll[1], 0.05));
    } else if (name === "Decentralized") {
      const a = P(0.5, 0.1), b = P(0.12, 0.78), c = P(0.88, 0.78);
      edge(a[0], a[1], b[0], b[1]); edge(b[0], b[1], c[0], c[1]); edge(a[0], a[1], c[0], c[1]);
      [a, b, c].forEach(n => node(n[0], n[1], 0.07));
    } else if (name === "Star") {
      const hub = P(0.5, 0.44);
      const sp = [P(0.5, 0.06), P(0.94, 0.44), P(0.5, 0.82), P(0.06, 0.44)];
      sp.forEach(k => edge(hub[0], hub[1], k[0], k[1]));
      node(hub[0], hub[1], 0.09, true); sp.forEach(k => node(k[0], k[1], 0.06));
    } else if (name === "Tree") {
      const r = P(0.5, 0.08), m = [P(0.22, 0.44), P(0.78, 0.44)];
      const l = [P(0.08, 0.8), P(0.36, 0.8), P(0.64, 0.8), P(0.92, 0.8)];
      m.forEach(mm => edge(r[0], r[1], mm[0], mm[1]));
      edge(m[0][0], m[0][1], l[0][0], l[0][1]); edge(m[0][0], m[0][1], l[1][0], l[1][1]);
      edge(m[1][0], m[1][1], l[2][0], l[2][1]); edge(m[1][0], m[1][1], l[3][0], l[3][1]);
      [r, ...m].forEach(n => node(n[0], n[1], 0.06)); l.forEach(ll => node(ll[0], ll[1], 0.05));
    } else if (name === "Mesh") {
      const n4 = [P(0.16, 0.14), P(0.84, 0.14), P(0.16, 0.78), P(0.84, 0.78)];
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++)
        edge(n4[i][0], n4[i][1], n4[j][0], n4[j][1]);
      n4.forEach(n => node(n[0], n[1], 0.07));
    }
  }

  dims.forEach(([title, sub, options], d) => {
    const x = 0.5 + d * (colW + gap);
    s.addText(title, {
      x, y: 1.8, w: colW, h: 0.32, fontFace: "Arial", fontSize: 12.5,
      bold: true, color: C.uclaBlue, charSpacing: 1, margin: 0,
    });
    s.addText(sub, {
      x, y: 2.12, w: colW, h: 0.3, fontFace: "Arial", fontSize: 10.5,
      italic: true, color: C.gray, margin: 0,
    });
    let y = 2.55;
    options.forEach(([name, desc, pick]) => {
      const isPick = pick === true;
      const pickLabel = typeof pick === "string" ? pick : null;
      const hasGlyph = d < 2;
      s.addShape(pres.ShapeType.roundRect, {
        x, y, w: colW, h: 1.28, rectRadius: 0.08,
        fill: { color: isPick ? C.paleBlue : "F2F7FC" },
        line: isPick ? { color: C.darkGold, width: 2 } : { type: "none" },
      });
      s.addText(name, {
        x: x + 0.16, y: y + 0.1, w: colW - 0.32, h: 0.3, fontFace: "Arial",
        fontSize: 12.5, bold: true, color: C.darkestBlue, margin: 0,
      });
      s.addText(desc, {
        x: x + 0.16, y: y + 0.42, w: hasGlyph ? colW - 1.45 : colW - 0.32, h: 0.75, fontFace: "Arial",
        fontSize: 10, color: C.ink, margin: 0,
      });
      if (hasGlyph) glyph(name, x + colW - 1.18, y + 0.2);
      if (isPick) {
        s.addShape(pres.ShapeType.roundRect, {
          x: x + 0.16, y: y + 0.95, w: 1.5, h: 0.26, rectRadius: 0.13,
          fill: { color: C.darkGold }, line: { type: "none" },
        });
        s.addText("NomNom's pick", {
          x: x + 0.16, y: y + 0.95, w: 1.5, h: 0.26, fontFace: "Arial", fontSize: 8.5,
          bold: true, color: C.darkestBlue, margin: 0, align: "center", valign: "middle",
        });
      }
      if (pickLabel) {
        s.addShape(pres.ShapeType.roundRect, {
          x: x + 0.16, y: y + 0.95, w: 1.95, h: 0.26, rectRadius: 0.13,
          fill: { color: C.darkGold }, line: { type: "none" },
        });
        s.addText("NomNom: " + pickLabel, {
          x: x + 0.16, y: y + 0.95, w: 1.95, h: 0.26, fontFace: "Arial", fontSize: 8.5,
          bold: true, color: C.darkestBlue, margin: 0, align: "center", valign: "middle",
        });
      }
      y += 1.28 + 0.13;
    });
  });

  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.9, w: 12.33, h: 0.45, rectRadius: 0.06,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "NomNom = Centralized + Star + Ephemeral / Specialized / Stateless.  ", options: { bold: true, color: C.white } },
      { text: "The next slides justify each choice.", options: { italic: true, color: C.lightBlue } },
    ],
    { x: 0.7, y: 6.9, w: 11.9, h: 0.45, fontFace: "Arial", fontSize: 11.5,
      margin: 0, valign: "middle", align: "center" }
  );

  s.addNotes(
    "SLIDE 16 - Design Space (~1 min).\n" +
    "- Three INDEPENDENT dimensions: control (who decides), communication (who talks to whom), properties (what each agent is). Mix and match.\n" +
    "- Every option is a tradeoff, not a wrong answer: centralized bottlenecks at scale but is simple and auditable; mesh maximizes parallelism but costs n-squared links.\n" +
    "- Gold-bordered cards = NomNom's position in the space. Don't justify yet: that's the next slides.\n" +
    "- Bridge: 'Axis 1 first: why centralized?'"
  );
}

// ============================================================
// SLIDE 17 — Axis 1 (Control): Why Centralized?  [CONFIRMED: pending]
// (merged from source slides 17+18 per 2026-08-18 decision)
// ============================================================
{
  const s = contentSlide("Section IV · Part B: Design Space", "Axis 1 (Control): Why Centralized?", 1);

  // local glyph helpers (bigger than slide 16 versions)
  function node17(cx, cy, r, hub) {
    s.addShape(pres.ShapeType.ellipse, {
      x: cx - r, y: cy - r, w: 2 * r, h: 2 * r,
      fill: { color: hub ? C.darkestBlue : C.uclaBlue },
      line: hub ? { color: C.gold, width: 1.25 } : { type: "none" },
    });
  }
  function edge17(x1, y1, x2, y2) {
    s.addShape(pres.ShapeType.line, {
      x: Math.min(x1, x2), y: Math.min(y1, y2),
      w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
      flipV: ((x2 - x1) > 0 && (y2 - y1) < 0) || ((x2 - x1) < 0 && (y2 - y1) > 0),
      line: { color: "8BB8E8", width: 1 },
    });
  }
  function glyph17(kind, gx, gy) {
    const P = (fx, fy) => [gx + fx, gy + fy];
    if (kind === 0) {
      const hub = P(0.55, 0.1), kids = [P(0.1, 0.72), P(0.4, 0.72), P(0.7, 0.72), P(1.0, 0.72)];
      kids.forEach(k => edge17(hub[0], hub[1], k[0], k[1]));
      node17(hub[0], hub[1], 0.1, true); kids.forEach(k => node17(k[0], k[1], 0.065));
    } else if (kind === 1) {
      const r = P(0.55, 0.06), m = [P(0.25, 0.4), P(0.85, 0.4)];
      const l = [P(0.08, 0.75), P(0.42, 0.75), P(0.68, 0.75), P(1.02, 0.75)];
      m.forEach(mm => edge17(r[0], r[1], mm[0], mm[1]));
      edge17(m[0][0], m[0][1], l[0][0], l[0][1]); edge17(m[0][0], m[0][1], l[1][0], l[1][1]);
      edge17(m[1][0], m[1][1], l[2][0], l[2][1]); edge17(m[1][0], m[1][1], l[3][0], l[3][1]);
      node17(r[0], r[1], 0.09, true); m.forEach(mm => node17(mm[0], mm[1], 0.07, true));
      l.forEach(ll => node17(ll[0], ll[1], 0.055));
    } else {
      const n4 = [P(0.2, 0.12), P(0.9, 0.12), P(0.2, 0.72), P(0.9, 0.72)];
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++)
        edge17(n4[i][0], n4[i][1], n4[j][0], n4[j][1]);
      n4.forEach(n => node17(n[0], n[1], 0.075));
    }
  }

  // ---- Tradeoff table ----
  const headers = [
    [0.5, 2.5, ""],
    [3.0, 3.0, "SCALING LIMIT"],
    [6.1, 3.0, "DEBUGGABILITY"],
    [9.2, 3.63, "FAILURE BEHAVIOR"],
  ];
  headers.forEach(([x, w, label]) => {
    if (label) s.addText(label, {
      x, y: 1.3, w, h: 0.3, fontFace: "Arial", fontSize: 10.5,
      bold: true, color: C.uclaBlue, charSpacing: 1.5, margin: 0,
    });
  });

  const rows = [
    ["Centralized", "one coordinator",
      "Bottlenecks around ~50 agents; fine far beyond NomNom's 4-5",
      "Every decision flows through one auditable point",
      "No deadlock possible; one place to fail, one place to fix",
      true],
    ["Hierarchical", "team leads",
      "Scales past 50+ by adding layers",
      "Harder: decisions split across levels",
      "Coordination failures between layers",
      false],
    ["Decentralized", "peer-to-peer",
      "n\u00b2 links; coordination cost explodes",
      "Hardest: no single vantage point",
      "Deadlock and circular waiting become possible",
      false],
  ];
  let y = 1.7;
  const rowH = 1.22, rowGap = 0.12;
  rows.forEach(([name, sub, scale, debug, fail, pick], i) => {
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.5, y, w: 12.33, h: rowH, rectRadius: 0.07,
      fill: { color: pick ? C.paleBlue : "F2F7FC" },
      line: pick ? { color: C.darkGold, width: 2 } : { type: "none" },
    });
    glyph17(i, 0.7, y + 0.18);
    s.addText(
      [
        { text: name, options: { fontSize: 12, bold: true, color: C.darkestBlue, breakLine: true } },
        { text: sub, options: { fontSize: 9, italic: true, color: C.gray } },
      ],
      { x: 1.9, y, w: 1.35, h: rowH, fontFace: "Arial", margin: 0, valign: "middle", paraSpaceAfter: 2 }
    );
    s.addText(scale, { x: 3.0, y, w: 2.9, h: rowH, fontFace: "Arial", fontSize: 10.5, color: C.ink, margin: 0, valign: "middle" });
    s.addText(debug, { x: 6.1, y, w: 2.9, h: rowH, fontFace: "Arial", fontSize: 10.5, color: C.ink, margin: 0, valign: "middle" });
    s.addText(fail, { x: 9.2, y, w: 3.43, h: rowH, fontFace: "Arial", fontSize: 10.5, color: C.ink, margin: 0, valign: "middle" });
    y += rowH + rowGap;
  });

  // ---- Verdict panel (absorbs old slide 18) ----
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 5.85, w: 8.6, h: 1.5, rectRadius: 0.08,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "NomNom's choice: Centralized.  ", options: { fontSize: 13.5, bold: true, color: C.gold } },
      { text: "One Orchestrator decides everything; all decisions flow through one point.", options: { fontSize: 11.5, color: C.white, breakLine: true } },
      { text: "With 4-5 specialists we are nowhere near the bottleneck, and V1 priorities are simplicity, auditability, and no hidden failures.", options: { fontSize: 11.5, color: C.lightBlue } },
    ],
    { x: 0.75, y: 5.85, w: 8.1, h: 1.5, fontFace: "Arial", margin: 0, valign: "middle", paraSpaceAfter: 5 }
  );
  s.addShape(pres.ShapeType.roundRect, {
    x: 9.3, y: 5.85, w: 3.53, h: 1.5, rectRadius: 0.08,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "When to switch?", options: { fontSize: 12, bold: true, breakLine: true } },
      { text: "At ~50+ agents, move to Hierarchical. Architecture is a decision you revisit, not a tattoo.", options: { fontSize: 10.5 } },
    ],
    { x: 9.5, y: 5.85, w: 3.13, h: 1.5, fontFace: "Arial",
      color: C.darkestBlue, margin: 0, valign: "middle", align: "center", paraSpaceAfter: 4 }
  );

  s.addNotes(
    "SLIDE 17 - Axis 1: Why Centralized (~1.5 min; merged tradeoffs + decision).\n" +
    "- Walk the table left to right per row: scaling limit, debuggability, failure behavior.\n" +
    "- Centralized: bottleneck exists but at ~50 agents; NomNom has 4-5. Every decision auditable at one point; no deadlock.\n" +
    "- Hierarchical: the future option, not the V1 option. Decentralized: n-squared links, deadlock risk: overkill here.\n" +
    "- Gold card: revisit at ~50+ agents. Architecture is a decision you revisit, not a tattoo.\n" +
    "- Bridge: 'Axis 2: who talks to whom? Why star?'"
  );
}

// ============================================================
// SLIDE 18 — Axis 2 (Communication): Why Star?  [CONFIRMED: pending]
// (same merged tradeoff-table shape as slide 17)
// ============================================================
{
  const s = contentSlide("Section IV · Part B: Design Space", "Axis 2 (Communication): Why Star?", 1);

  function node18(cx, cy, r, hub) {
    s.addShape(pres.ShapeType.ellipse, {
      x: cx - r, y: cy - r, w: 2 * r, h: 2 * r,
      fill: { color: hub ? C.darkestBlue : C.uclaBlue },
      line: hub ? { color: C.gold, width: 1.25 } : { type: "none" },
    });
  }
  function edge18(x1, y1, x2, y2) {
    s.addShape(pres.ShapeType.line, {
      x: Math.min(x1, x2), y: Math.min(y1, y2),
      w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
      flipV: ((x2 - x1) > 0 && (y2 - y1) < 0) || ((x2 - x1) < 0 && (y2 - y1) > 0),
      line: { color: "8BB8E8", width: 1 },
    });
  }
  function glyph18(kind, gx, gy) {
    const P = (fx, fy) => [gx + fx, gy + fy];
    if (kind === 0) { // star
      const hub = P(0.55, 0.42);
      const sp = [P(0.55, 0.04), P(1.05, 0.42), P(0.55, 0.8), P(0.05, 0.42)];
      sp.forEach(k => edge18(hub[0], hub[1], k[0], k[1]));
      node18(hub[0], hub[1], 0.1, true); sp.forEach(k => node18(k[0], k[1], 0.065));
    } else if (kind === 1) { // tree
      const r = P(0.55, 0.06), m = [P(0.25, 0.4), P(0.85, 0.4)];
      const l = [P(0.08, 0.75), P(0.42, 0.75), P(0.68, 0.75), P(1.02, 0.75)];
      m.forEach(mm => edge18(r[0], r[1], mm[0], mm[1]));
      edge18(m[0][0], m[0][1], l[0][0], l[0][1]); edge18(m[0][0], m[0][1], l[1][0], l[1][1]);
      edge18(m[1][0], m[1][1], l[2][0], l[2][1]); edge18(m[1][0], m[1][1], l[3][0], l[3][1]);
      node18(r[0], r[1], 0.09, true); m.forEach(mm => node18(mm[0], mm[1], 0.065));
      l.forEach(ll => node18(ll[0], ll[1], 0.055));
    } else { // mesh
      const n5 = [P(0.55, 0.06), P(1.05, 0.4), P(0.85, 0.8), P(0.25, 0.8), P(0.05, 0.4)];
      for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++)
        edge18(n5[i][0], n5[i][1], n5[j][0], n5[j][1]);
      n5.forEach(n => node18(n[0], n[1], 0.065));
    }
  }

  const headers = [
    [3.0, 3.0, "LINKS & SCALING"],
    [6.1, 3.0, "LOGGING & AUDIT"],
    [9.2, 3.63, "PARALLELISM & HUB LOAD"],
  ];
  headers.forEach(([x, w, label]) => {
    s.addText(label, {
      x, y: 1.3, w, h: 0.3, fontFace: "Arial", fontSize: 10.5,
      bold: true, color: C.uclaBlue, charSpacing: 1.5, margin: 0,
    });
  });

  const rows = [
    ["Star", "hub-and-spoke",
      "n-1 paths: linear scaling (5 agents = 4 links)",
      "Every message passes the hub: one complete audit log",
      "Workers run in parallel; the hub serializes coordination (its load grows with n)",
      true],
    ["Tree", "layered",
      "n-1 links arranged in levels",
      "Logs split across levels: multi-hop tracing",
      "Parallel within a branch; cross-branch messages hop through layers",
      false],
    ["Mesh", "fully connected",
      "n(n-1)/2 links: quadratic growth (10 agents = 45 links)",
      "No central log: reconstruct events from n vantage points",
      "Maximum parallelism and direct peer talk, at the cost of chaos",
      false],
  ];
  let y = 1.7;
  const rowH = 1.22, rowGap = 0.12;
  rows.forEach(([name, sub, links, logging, par, pick], i) => {
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.5, y, w: 12.33, h: rowH, rectRadius: 0.07,
      fill: { color: pick ? C.paleBlue : "F2F7FC" },
      line: pick ? { color: C.darkGold, width: 2 } : { type: "none" },
    });
    glyph18(i, 0.7, y + 0.18);
    s.addText(
      [
        { text: name, options: { fontSize: 12, bold: true, color: C.darkestBlue, breakLine: true } },
        { text: sub, options: { fontSize: 9, italic: true, color: C.gray } },
      ],
      { x: 1.9, y, w: 1.35, h: rowH, fontFace: "Arial", margin: 0, valign: "middle", paraSpaceAfter: 2 }
    );
    s.addText(links, { x: 3.0, y, w: 2.9, h: rowH, fontFace: "Arial", fontSize: 10.5, color: C.ink, margin: 0, valign: "middle" });
    s.addText(logging, { x: 6.1, y, w: 2.9, h: rowH, fontFace: "Arial", fontSize: 10.5, color: C.ink, margin: 0, valign: "middle" });
    s.addText(par, { x: 9.2, y, w: 3.43, h: rowH, fontFace: "Arial", fontSize: 10.5, color: C.ink, margin: 0, valign: "middle" });
    y += rowH + rowGap;
  });

  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 5.85, w: 8.6, h: 1.5, rectRadius: 0.08,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "NomNom's choice: Star.  ", options: { fontSize: 13.5, bold: true, color: C.gold } },
      { text: "All messages flow through the Orchestrator: 4 links to reason about, and every exchange lands in one audit log.", options: { fontSize: 11.5, color: C.white, breakLine: true } },
      { text: "This is the natural consequence of Centralized control: the decider is also the switchboard.", options: { fontSize: 11.5, color: C.lightBlue } },
    ],
    { x: 0.75, y: 5.85, w: 8.1, h: 1.5, fontFace: "Arial", margin: 0, valign: "middle", paraSpaceAfter: 5 }
  );
  s.addShape(pres.ShapeType.roundRect, {
    x: 9.3, y: 5.85, w: 3.53, h: 1.5, rectRadius: 0.08,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Communication follows control", options: { fontSize: 12, bold: true, breakLine: true } },
      { text: "Move to Hierarchical control later and Star naturally becomes Tree. Mesh only when peers must talk directly.", options: { fontSize: 10.5 } },
    ],
    { x: 9.5, y: 5.85, w: 3.13, h: 1.5, fontFace: "Arial",
      color: C.darkestBlue, margin: 0, valign: "middle", align: "center", paraSpaceAfter: 4 }
  );

  s.addNotes(
    "SLIDE 18 - Axis 2: Why Star (~1 min; same table shape as axis 1).\n" +
    "- Walk rows: links & scaling (n-1 vs n(n-1)/2: give the numbers, 5 agents = 4 links vs 10 agents = 45), logging (one hub log vs reconstructing from n vantage points), parallelism & hub load.\n" +
    "- Verdict: star is the natural consequence of centralized control: the decider is also the switchboard.\n" +
    "- Gold card: communication follows control; hierarchical control would make this a tree.\n" +
    "- Bridge: 'Axis 3: what is each agent? Ephemeral, specialized, stateless: why.'"
  );
}

// ============================================================
// SLIDE 19 — Axis 3 (Agent Properties)  [CONFIRMED: pending]
// (pair-rows: picked side gold-bordered, alternative explained)
// ============================================================
{
  const s = contentSlide("Section IV · Part B: Design Space", "Axis 3 (Agent Properties): Ephemeral, Specialized, Stateless", 1);

  const pairs = [
    ["Ephemeral", "why: V1 simplicity",
      [
        "Fresh specialists spun up per investigation; they return results and disappear",
        "No memory management to build, debug, or invalidate",
      ],
      "Persistent",
      "Agents that remember across runs: learning and personal adaptation. Requires memory management and staleness handling: a V2 feature, not a V1 requirement.",
    ],
    ["Specialized", "why: quality",
      [
        "Each agent owns one domain: Metabolic only knows glucose, Sleep only knows sleep",
        "Deep prompts and focused tools instead of broad mediocrity",
      ],
      "Generalist",
      "One prompt covers everything: flexible, but mediocre at each domain. This is attention dilution (limit #2) by choice.",
    ],
    ["Stateless", "why: predictability + reproducibility",
      [
        "No internal state between investigations: every run starts from the same point",
        "Same inputs, same behavior: debugging and evaluation stay clean",
      ],
      "Stateful",
      "Accumulated internal state: powerful, but every run depends on hidden history. Bugs stop being reproducible.",
    ],
  ];

  let y = 1.4;
  const rowH = 1.62, rowGap = 0.14;
  pairs.forEach(([pickName, why, pickBullets, altName, altDesc]) => {
    // picked half
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.5, y, w: 6.55, h: rowH, rectRadius: 0.08,
      fill: { color: C.paleBlue }, line: { color: C.darkGold, width: 2 },
    });
    s.addText(
      [
        { text: pickName + "   ", options: { fontSize: 14.5, bold: true, color: C.darkestBlue } },
        { text: why, options: { fontSize: 10, italic: true, color: C.uclaBlue } },
      ],
      { x: 0.75, y: y + 0.1, w: 6.1, h: 0.35, fontFace: "Arial", margin: 0 }
    );
    s.addText(
      pickBullets.map((b, i) => ({
        text: b, options: { bullet: { code: "2022" }, breakLine: i < pickBullets.length - 1 },
      })),
      { x: 0.75, y: y + 0.5, w: 6.05, h: rowH - 0.65, fontFace: "Arial", fontSize: 10.5,
        color: C.ink, margin: 0, paraSpaceAfter: 4, valign: "top" }
    );
    // vs badge
    s.addShape(pres.ShapeType.ellipse, {
      x: 7.13, y: y + rowH / 2 - 0.21, w: 0.42, h: 0.42,
      fill: { color: C.darkestBlue }, line: { type: "none" },
    });
    s.addText("vs", {
      x: 7.13, y: y + rowH / 2 - 0.21, w: 0.42, h: 0.42, fontFace: "Arial", fontSize: 10.5,
      bold: true, color: C.gold, margin: 0, align: "center", valign: "middle",
    });
    // alternative half
    s.addShape(pres.ShapeType.roundRect, {
      x: 7.65, y, w: 5.18, h: rowH, rectRadius: 0.08,
      fill: { color: "F2F7FC" }, line: { type: "none" },
    });
    s.addText(altName, {
      x: 7.9, y: y + 0.1, w: 4.7, h: 0.32, fontFace: "Arial", fontSize: 13,
      bold: true, color: C.gray, margin: 0,
    });
    s.addText(altDesc, {
      x: 7.9, y: y + 0.46, w: 4.7, h: rowH - 0.6, fontFace: "Arial", fontSize: 10.5,
      color: C.ink, margin: 0, valign: "top",
    });
    y += rowH + rowGap;
  });

  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.85, w: 12.33, h: 0.5, rectRadius: 0.06,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Ephemeral + Specialized + Stateless = agents you can reason about: fresh, expert, reproducible.  ", options: { bold: true, color: C.white } },
      { text: "Persistence and learning are V2 features, not V1 requirements.", options: { italic: true, color: C.lightBlue } },
    ],
    { x: 0.7, y: 6.85, w: 11.9, h: 0.5, fontFace: "Arial", fontSize: 11.5,
      margin: 0, valign: "middle", align: "center" }
  );

  s.addNotes(
    "SLIDE 19 - Axis 3: Agent Properties (~1 min).\n" +
    "- Three pairs, left side = NomNom's pick each time.\n" +
    "- Ephemeral: fresh agents per investigation, no memory management: V1 simplicity.\n" +
    "- Specialized: Metabolic only knows glucose: quality; choosing generalist is choosing attention dilution.\n" +
    "- Stateless: same inputs, same behavior. For this audience: it's the same instinct as fixing your random seed: reproducibility.\n" +
    "- Dark strip: persistence/learning are V2 features, not V1 requirements. Ship simple first.\n" +
    "- Bridge: 'Put the three axes together and you get named patterns you'll see in the wild.'"
  );
}

// ============================================================
// SLIDE 20 — Named Patterns: Your System in Design Space  [CONFIRMED: pending]
// ============================================================
{
  const s = contentSlide("Section IV · Part B: Design Space", "Named Patterns: Where the Axes Lead", 1);

  function box20(x, y, w, h, label, opts = {}) {
    s.addShape(pres.ShapeType.roundRect, {
      x, y, w, h, rectRadius: 0.05,
      fill: { color: opts.fill || C.paleBlue },
      line: { color: opts.lineColor || C.uclaBlue, width: 0.75 },
    });
    s.addText(label, {
      x, y, w, h, fontFace: "Arial", fontSize: opts.fs || 9,
      bold: true, color: opts.color || C.darkestBlue, margin: 0, align: "center", valign: "middle",
    });
  }
  function arr20(x1, y1, x2, y2) {
    s.addShape(pres.ShapeType.line, {
      x: Math.min(x1, x2), y: Math.min(y1, y2),
      w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
      flipH: (x2 - x1) < 0,
      flipV: (y2 - y1) < 0,
      line: { color: C.uclaBlue, width: 1.25, endArrowType: "triangle" },
    });
  }

  // --- Derivation strip: axes => pattern ---
  const chips = ["Centralized", "+  Star", "+  Ephemeral / Specialized / Stateless"];
  let cx = 0.5;
  chips.forEach(label => {
    const w = 0.28 + label.length * 0.082;
    s.addShape(pres.ShapeType.roundRect, {
      x: cx, y: 1.32, w, h: 0.44, rectRadius: 0.22,
      fill: { color: "F2F7FC" }, line: { color: C.uclaBlue, width: 1 },
    });
    s.addText(label, {
      x: cx, y: 1.32, w, h: 0.44, fontFace: "Arial", fontSize: 11,
      bold: true, color: C.darkestBlue, margin: 0, align: "center", valign: "middle",
    });
    cx += w + 0.12;
  });
  arr20(cx + 0.05, 1.54, cx + 0.6, 1.54);
  s.addShape(pres.ShapeType.roundRect, {
    x: cx + 0.7, y: 1.26, w: 3.4, h: 0.56, rectRadius: 0.28,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText("ORCHESTRATOR-WORKERS", {
    x: cx + 0.7, y: 1.26, w: 3.4, h: 0.56, fontFace: "Arial", fontSize: 13,
    bold: true, color: C.darkestBlue, margin: 0, align: "center", valign: "middle",
  });

  // --- Left: Orchestrator-Workers diagram ---
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 2.1, w: 6.0, h: 4.55, rectRadius: 0.1,
    fill: { color: C.paleBlue }, line: { color: C.darkGold, width: 2 },
  });
  s.addText("Orchestrator-Workers  (NomNom's investigation engine)", {
    x: 0.75, y: 2.25, w: 5.6, h: 0.35, fontFace: "Arial", fontSize: 13.5,
    bold: true, color: C.darkestBlue, margin: 0,
  });
  box20(2.7, 2.75, 1.6, 0.5, "Orchestrator", { fill: C.darkestBlue, color: C.gold, fs: 11 });
  const wx = [0.85, 2.2, 3.55, 4.9];
  wx.forEach(x => {
    arr20(3.5, 3.25, x + 0.55, 3.85);
    box20(x, 3.85, 1.1, 0.45, ["Metabolic", "Sleep", "Nutrition", "Activity"][wx.indexOf(x)], { fs: 8.5 });
    arr20(x + 0.55, 4.3, 3.5, 4.9);
  });
  box20(2.45, 4.9, 2.1, 0.5, "Gather & synthesize", { fill: C.darkestBlue, color: C.white, fs: 10 });
  s.addText(
    [
      { text: "1  ", options: { bold: true, color: C.uclaBlue } },
      { text: "fan out independent tasks    ", options: { color: C.ink } },
      { text: "2  ", options: { bold: true, color: C.uclaBlue } },
      { text: "workers run in parallel    ", options: { color: C.ink } },
      { text: "3  ", options: { bold: true, color: C.uclaBlue } },
      { text: "gather results", options: { color: C.ink } },
    ],
    { x: 0.75, y: 5.6, w: 5.6, h: 0.35, fontFace: "Arial", fontSize: 10.5, margin: 0, align: "center" }
  );
  s.addText("The chatbot's deep investigations run THIS pattern; the router (right) is only its front door.", {
    x: 0.75, y: 6.05, w: 5.6, h: 0.45, fontFace: "Arial", fontSize: 11,
    italic: true, color: C.uclaBlue, margin: 0, align: "center",
  });

  // --- Right: four other named patterns (2x2 mini cards) ---
  const minis = [
    ["Generator-Critic", "Iterate when uncertain: generate, critique, revise, repeat", "useful for recommendations", (x, y) => {
      box20(x + 0.35, y, 0.95, 0.4, "Generator", { fs: 8 });
      box20(x + 1.75, y, 0.85, 0.4, "Critic", { fs: 8 });
      arr20(x + 1.3, y + 0.12, x + 1.75, y + 0.12);
      arr20(x + 1.75, y + 0.3, x + 1.3, y + 0.3);
    }],
    ["Pipeline", "Sequential stages, each feeding the next", "NomNom: Log Food", (x, y) => {
      box20(x + 0.15, y, 0.75, 0.4, "A", { fs: 8 });
      arr20(x + 0.9, y + 0.2, x + 1.15, y + 0.2);
      box20(x + 1.15, y, 0.75, 0.4, "B", { fs: 8 });
      arr20(x + 1.9, y + 0.2, x + 2.15, y + 0.2);
      box20(x + 2.15, y, 0.75, 0.4, "C", { fs: 8 });
    }],
    ["Router", "Classify first; simple queries go to one specialist", "NomNom: chatbot triage", (x, y) => {
      box20(x + 0.15, y + 0.1, 0.9, 0.4, "Classify", { fs: 8 });
      [0, 0.3, 0.6].forEach((dy, i) => {
        arr20(x + 1.05, y + 0.3, x + 1.5, y + dy + 0.08);
        box20(x + 1.5, y + dy - 0.05, 0.95, 0.28, "Spec " + (i + 1), { fs: 7.5 });
      });
    }],
    ["Debate", "Multiple perspectives argue; a judge adjudicates", "useful at scale", (x, y) => {
      box20(x + 0.15, y - 0.05, 0.8, 0.35, "View A", { fs: 8 });
      box20(x + 0.15, y + 0.4, 0.8, 0.35, "View B", { fs: 8 });
      arr20(x + 0.95, y + 0.12, x + 1.7, y + 0.32);
      arr20(x + 0.95, y + 0.57, x + 1.7, y + 0.42);
      box20(x + 1.7, y + 0.2, 0.85, 0.4, "Judge", { fs: 8 });
    }],
  ];
  const mx = [6.8, 9.9], my = [2.1, 4.45];
  minis.forEach(([name, desc, tag, draw], i) => {
    const x = mx[i % 2], y = my[Math.floor(i / 2)];
    s.addShape(pres.ShapeType.roundRect, {
      x, y, w: 2.93, h: 2.2, rectRadius: 0.08,
      fill: { color: "F2F7FC" }, line: { type: "none" },
    });
    s.addText(name, {
      x: x + 0.15, y: y + 0.08, w: 2.65, h: 0.3, fontFace: "Arial", fontSize: 12,
      bold: true, color: C.darkestBlue, margin: 0,
    });
    draw(x + 0.15, y + 0.5);
    s.addText(desc, {
      x: x + 0.15, y: y + 1.35, w: 2.65, h: 0.5, fontFace: "Arial", fontSize: 9.5,
      color: C.ink, margin: 0,
    });
    s.addShape(pres.ShapeType.roundRect, {
      x: x + 0.15, y: y + 1.86, w: 2.1, h: 0.24, rectRadius: 0.12,
      fill: { color: tag.startsWith("NomNom") ? C.darkGold : "D8DDE3" }, line: { type: "none" },
    });
    s.addText(tag, {
      x: x + 0.15, y: y + 1.86, w: 2.1, h: 0.24, fontFace: "Arial", fontSize: 8,
      bold: true, color: C.darkestBlue, margin: 0, align: "center", valign: "middle",
    });
  });

  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.9, w: 12.33, h: 0.45, rectRadius: 0.06,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText("Patterns are not vocabulary to memorize. They are points in the design space you now know how to navigate.", {
    x: 0.7, y: 6.9, w: 11.9, h: 0.45, fontFace: "Arial", fontSize: 11.5,
    bold: true, color: C.white, margin: 0, valign: "middle", align: "center",
  });

  s.addNotes(
    "SLIDE 20 - Named Patterns (~1 min).\n" +
    "- Derivation strip: your three axis choices ARE Orchestrator-Workers; you derived it, not memorized it.\n" +
    "- Walk the left diagram: fan out, parallel, gather: this is the investigation engine.\n" +
    "- Right cards: Pipeline ran Log Food (Section III). Router is the CHATBOT'S FRONT DOOR: simple queries get classified and sent to one specialist; deep investigations escalate to the left diagram, Orchestrator-Workers. If asked: Section III's 'routing with specialists' = router triage + orchestrator-workers fan-out, described at feature level. Generator-Critic: iterate when uncertain. Debate: at scale.\n" +
    "- Bottom strip: patterns = points in a navigable space.\n" +
    "- Bridge: 'Let's zoom into OUR pattern: the full Orchestrator-Workers flow for one real investigation.'"
  );
}

// ============================================================
// SLIDE 21 — Orchestrator-Workers: One Real Investigation  [CONFIRMED: pending]
// ============================================================
{
  const s = contentSlide("Section IV · Part B: Design Space", "Orchestrator-Workers: One Real Investigation", 1);

  function arr21(x1, y1, x2, y2) {
    s.addShape(pres.ShapeType.line, {
      x: Math.min(x1, x2), y: Math.min(y1, y2),
      w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
      flipH: (x2 - x1) < 0, flipV: (y2 - y1) < 0,
      line: { color: C.uclaBlue, width: 1.5, endArrowType: "triangle" },
    });
  }
  function stepDot(x, y, n) {
    s.addShape(pres.ShapeType.ellipse, {
      x, y, w: 0.34, h: 0.34, fill: { color: C.gold }, line: { type: "none" },
    });
    s.addText(String(n), {
      x, y, w: 0.34, h: 0.34, fontFace: "Cambria", fontSize: 12, bold: true,
      color: C.darkestBlue, margin: 0, align: "center", valign: "middle",
    });
  }

  // --- Step 1: user question ---
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 1.35, w: 4.3, h: 0.8, rectRadius: 0.1,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  stepDot(0.68, 1.58, 1);
  s.addText(
    [
      { text: "User asks:  ", options: { color: C.lightBlue, fontSize: 11 } },
      { text: "\"Why am I sleepy after lunch?\"", options: { color: C.gold, bold: true, fontSize: 13 } },
    ],
    { x: 1.15, y: 1.35, w: 3.55, h: 0.8, fontFace: "Arial", margin: 0, valign: "middle" }
  );
  arr21(4.8, 1.75, 5.25, 1.75);

  // --- Step 2: orchestrator parses & plans ---
  s.addShape(pres.ShapeType.roundRect, {
    x: 5.3, y: 1.35, w: 7.53, h: 0.8, rectRadius: 0.1,
    fill: { color: C.paleBlue }, line: { color: C.uclaBlue, width: 1 },
  });
  stepDot(5.48, 1.58, 2);
  s.addText(
    [
      { text: "Orchestrator parses & plans:  ", options: { bold: true, color: C.darkestBlue, fontSize: 11.5 } },
      { text: "\"I need glucose, sleep, nutrition, and activity analysis\"", options: { italic: true, color: C.ink, fontSize: 11.5 } },
    ],
    { x: 5.95, y: 1.35, w: 6.75, h: 0.8, fontFace: "Arial", margin: 0, valign: "middle" }
  );

  // --- Step 3: four specialists in parallel, with real findings ---
  const specs = [
    ["Metabolic", "\"Glucose spikes to 140 mg/dL on high-carb days\""],
    ["Sleep", "\"Sleep quality dips ~2 hours post-lunch\""],
    ["Nutrition", "\"Recent meals are carb-heavy\""],
    ["Activity", "\"Only light exercise pre-lunch\""],
  ];
  const sx = [0.5, 3.63, 6.76, 9.89], sw = 2.94, sy = 2.75, sh = 1.55;
  specs.forEach(([name, finding], i) => {
    arr21(9.0 - (3 - i) * 1.2, 2.15, sx[i] + sw / 2, 2.75);
    s.addShape(pres.ShapeType.roundRect, {
      x: sx[i], y: sy, w: sw, h: sh, rectRadius: 0.08,
      fill: { color: "F2F7FC" }, line: { type: "none" },
    });
    s.addShape(pres.ShapeType.roundRect, {
      x: sx[i], y: sy, w: sw, h: 0.4, rectRadius: 0.08,
      fill: { color: C.uclaBlue }, line: { type: "none" },
    });
    s.addText(name + " specialist", {
      x: sx[i] + 0.15, y: sy, w: sw - 0.3, h: 0.4, fontFace: "Arial", fontSize: 11,
      bold: true, color: C.white, margin: 0, valign: "middle",
    });
    s.addText(finding, {
      x: sx[i] + 0.15, y: sy + 0.5, w: sw - 0.3, h: sh - 0.6, fontFace: "Arial",
      fontSize: 10.5, italic: true, color: C.ink, margin: 0, valign: "top",
    });
  });
  stepDot(0.5, 2.42, 3);
  s.addText("spawned in parallel", {
    x: 0.95, y: 2.44, w: 1.85, h: 0.3, fontFace: "Arial", fontSize: 10,
    italic: true, color: C.uclaBlue, margin: 0,
  });

  // --- Step 4: gather + synthesize (+ optional critic loop) ---
  specs.forEach((_, i) => arr21(sx[i] + sw / 2, sy + sh, 5.6 + i * 0.4, 4.85));
  s.addShape(pres.ShapeType.roundRect, {
    x: 4.4, y: 4.85, w: 3.4, h: 0.6, rectRadius: 0.08,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  stepDot(4.55, 4.98, 4);
  s.addText("Gather & synthesize", {
    x: 5.0, y: 4.85, w: 2.7, h: 0.6, fontFace: "Arial", fontSize: 12,
    bold: true, color: C.white, margin: 0, valign: "middle",
  });
  s.addShape(pres.ShapeType.roundRect, {
    x: 8.05, y: 4.85, w: 4.05, h: 0.6, rectRadius: 0.3,
    fill: { color: C.white }, line: { color: C.darkGold, width: 1.5, dashType: "dash" },
  });
  s.addText("optional: Generator-Critic loop if uncertain", {
    x: 8.2, y: 4.85, w: 3.75, h: 0.6, fontFace: "Arial", fontSize: 10,
    italic: true, color: C.darkestBlue, margin: 0, valign: "middle", align: "center",
  });

  // --- Step 5: answer + timing ---
  arr21(6.1, 5.45, 6.1, 5.85);
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 5.9, w: 9.35, h: 1.15, rectRadius: 0.1,
    fill: { color: C.paleBlue }, line: { color: C.uclaBlue, width: 1 },
  });
  stepDot(0.68, 6.3, 5);
  s.addText(
    [
      { text: "Answer:  ", options: { bold: true, color: C.darkestBlue, breakLine: false } },
      { text: "\"You're sleepy because meal digestion overlaps your natural circadian dip.  ", options: { color: C.ink, breakLine: false } },
      { text: "Try eating 30 minutes earlier, or have your coffee with lunch instead of after.\"", options: { color: C.ink } },
    ],
    { x: 1.15, y: 5.9, w: 8.5, h: 1.15, fontFace: "Arial", fontSize: 12, margin: 0, valign: "middle" }
  );
  s.addShape(pres.ShapeType.roundRect, {
    x: 10.05, y: 5.9, w: 2.78, h: 1.15, rectRadius: 0.1,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "30s", options: { fontSize: 20, bold: true, breakLine: true } },
      { text: "parallel (vs. 60s sequential)", options: { fontSize: 10 } },
    ],
    { x: 10.2, y: 5.9, w: 2.48, h: 1.15, fontFace: "Arial",
      color: C.darkestBlue, margin: 0, valign: "middle", align: "center", paraSpaceAfter: 2 }
  );

  s.addNotes(
    "SLIDE 21 - One Real Investigation (~1.5 min; the payoff slide of Part B).\n" +
    "- Walk steps 1-5 slowly; READ the four findings aloud: glucose spikes 140 on high-carb days; sleep dips ~2h post-lunch; meals carb-heavy; light pre-lunch exercise.\n" +
    "- Note the findings are per-domain and independent: that's why parallel works.\n" +
    "- Optional critic loop: if the synthesis is uncertain, generate-critique-revise before answering.\n" +
    "- Answer combines all four domains: no single specialist could have written it.\n" +
    "- Timing chip: 30s vs 60s: the decision-rule math from slide 15, realized.\n" +
    "- Bridge: 'For this to work, agents must talk in a contract. Part C: the message types.'"
  );
}

// ============================================================
// SLIDE 22 — The Communication Contract: 5 Message Types  [CONFIRMED: pending]
// (Part C; includes Anthropic wire diagram, source-attributed)
// ============================================================
{
  const s = contentSlide("Section IV · Part C: Building Blocks", "The Communication Contract: 5 Message Types", 2);

  const types = [
    ["TASK", "Orch > Spec", "\"Analyze glucose for the last 7 days, post-lunch patterns. Budget: 8k tokens.\"", C.uclaBlue, C.white],
    ["RESULT", "Spec > Orch", "\"Glucose peaks at 140 mg/dL, 30-60 min after high-carb lunches.\"", C.darkestBlue, C.gold],
    ["QUESTION", "Spec > Orch", "\"Can I access meal logs, filtered to lunch only?\"", "5B8DB8", C.white],
    ["STATUS", "Spec > Orch", "\"Turn 3 of 5. Tokens used: 4,521. ETA ~5s.\"", "8098A8", C.white],
    ["ERROR", "Spec > Orch", "\"Failed: glucose data covers only 3 of 7 days (gap 06-18 to 06-20).\"", C.darkGold, C.darkestBlue],
  ];
  let y = 1.35;
  const rowH = 0.85, rowGap = 0.12;
  types.forEach(([name, dir, example, chipFill, chipColor], i) => {
    const isError = name === "ERROR";
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.5, y, w: 6.35, h: rowH, rectRadius: 0.07,
      fill: { color: "F2F7FC" },
      line: isError ? { color: C.darkGold, width: 1.75 } : { type: "none" },
    });
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.65, y: y + 0.12, w: 1.35, h: 0.38, rectRadius: 0.08,
      fill: { color: chipFill }, line: { type: "none" },
    });
    s.addText(name, {
      x: 0.65, y: y + 0.12, w: 1.35, h: 0.38, fontFace: "Arial", fontSize: 11,
      bold: true, color: chipColor, margin: 0, align: "center", valign: "middle",
    });
    s.addText(dir, {
      x: 0.65, y: y + 0.53, w: 1.35, h: 0.24, fontFace: "Courier New", fontSize: 8.5,
      color: C.gray, margin: 0, align: "center",
    });
    s.addText(example, {
      x: 2.2, y, w: 4.5, h: rowH, fontFace: "Arial", fontSize: 10.5,
      italic: true, color: C.ink, margin: 0, valign: "middle",
    });
    y += rowH + rowGap;
  });

  // Segue strip under the rows
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.3, w: 6.35, h: 0.95, rectRadius: 0.08,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Type 5 is the one that saves you.", options: { fontSize: 12, bold: true, breakLine: true } },
      { text: "Most multi-agent failures are silent unless you force explicit status.", options: { fontSize: 10.5 } },
    ],
    { x: 0.7, y: 6.3, w: 5.95, h: 0.95, fontFace: "Arial",
      color: C.darkestBlue, margin: 0, valign: "middle", align: "center", paraSpaceAfter: 3 }
  );

  // --- Right: schema enforcement in code (replaces Anthropic wire diagram, 2026-08-19) ---
  s.addText("SCHEMA ENFORCEMENT, IN CODE", {
    x: 7.05, y: 1.32, w: 5.78, h: 0.3, fontFace: "Arial", fontSize: 10.5,
    bold: true, color: C.uclaBlue, charSpacing: 1.5, margin: 0,
  });
  s.addShape(pres.ShapeType.roundRect, {
    x: 7.05, y: 1.66, w: 5.78, h: 4.15, rectRadius: 0.08,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  const green = "9FD0A8";
  const codeLines = [
    ["# 1. Define the Result message type as a \"tool\"", green, false],
    ["tools = [{", C.white, false],
    ["  \"name\": \"submit_result\",", C.white, false],
    ["  \"description\": \"Submit your final analysis result\",", C.white, false],
    ["  \"input_schema\": { \"type\": \"object\",", C.white, false],
    ["    \"properties\": {", C.white, false],
    ["      \"finding\":       {\"type\": \"string\"},", C.lightBlue, false],
    ["      \"confidence\":    {\"type\": \"number\", \"minimum\": 0, \"maximum\": 1},", C.lightBlue, false],
    ["      \"tokens_used\":   {\"type\": \"integer\"},", C.lightBlue, false],
    ["      \"data_coverage\": {\"type\": \"string\"} },", C.lightBlue, false],
    ["    \"required\": [\"finding\", \"confidence\"] } }]", C.white, false],
    ["", C.white, false],
    ["# 2. Force the model to call it (the key move)", green, false],
    ["response = client.messages.create(", C.white, false],
    ["  model=\"claude-sonnet-4-6\", tools=tools,", C.white, false],
    ["  tool_choice={\"type\": \"tool\", \"name\": \"submit_result\"},  # <- forced", C.gold, true],
    ["  messages=[...])", C.white, false],
    ["", C.white, false],
    ["# 3. Extract structured data from the tool call", green, false],
    ["result = response.content[0].input", C.white, false],
    ["# already valid JSON, guaranteed to match the schema", green, false],
  ];
  s.addText(
    codeLines.map(([txt, color, bold], i) => ({
      text: txt === "" ? " " : txt,
      options: { color, bold, breakLine: i < codeLines.length - 1 },
    })),
    { x: 7.25, y: 1.8, w: 5.42, h: 3.9, fontFace: "Courier New", fontSize: 8.5,
      margin: 0, paraSpaceAfter: 1.5, valign: "top" }
  );

  s.addShape(pres.ShapeType.roundRect, {
    x: 7.05, y: 5.95, w: 5.78, h: 1.3, rectRadius: 0.08,
    fill: { color: C.paleBlue }, line: { color: C.uclaBlue, width: 1 },
  });
  s.addText(
    [
      { text: "The model has no other option.  ", options: { fontSize: 11.5, bold: true, color: C.darkestBlue } },
      { text: "tool_choice forces the Result schema: no \"here are my findings\" five different ways, no silent failures, and the harness routes on the type field.", options: { fontSize: 10.5, color: C.ink } },
    ],
    { x: 7.3, y: 5.95, w: 5.3, h: 1.3, fontFace: "Arial", margin: 0, valign: "middle" }
  );

  s.addNotes(
    "SLIDE 22 - Communication Contract (~1.5 min; opens Part C).\n" +
    "- Walk the 5 types with the real examples; note direction (only TASK flows down).\n" +
    "- ERROR row is gold-bordered on purpose: the segue. Most failures are silent unless you force explicit status: sets up Part D.\n" +
    "- Code walkthrough, three beats: (1) the Result type is literally defined as a tool with a JSON schema; (2) tool_choice with a specific tool name FORCES the model to call it: the gold line is the key move: it has no other option; (3) response.content[0].input is already schema-valid JSON: no parsing, no prayer.\n" +
    "- Note required vs optional fields: finding + confidence required; tokens_used and data_coverage (the ERROR example's field) optional.\n" +
    "- Bridge: 'So what actually goes wrong? Part D: failure modes.'"
  );
}

// ============================================================
// SLIDE 23 — What Can Go Wrong? Three Failure Modes  [CONFIRMED: pending]
// (opens Part D)
// ============================================================
{
  const s = contentSlide("Section IV · Part D: Making It Reliable", "What Can Go Wrong? Three Failure Modes", 3);

  const modes = [
    ["1", "CASCADING FAILURE", "a silent failure propagates as fact",
      [
        ["Metabolic times out, returns:", false],
        ["{status:\"complete\", glucose:\"unavailable\"}", true],
        ["Sleep trusts it: \"no correlation with glucose\"", false],
        ["Synthesizer concludes: \"glucose isn't a factor\"", false],
        ["Reality: the network failed; the data exists", false],
      ],
      "PREVENT: require an explicit status field; downstream checks status BEFORE trusting content"],
    ["2", "ERROR AMPLIFICATION", "each summary layer is lossy; losses compound",
      [
        ["Raw:  [95, 110, 140, 135, 108, 140, 98]", true],
        ["Layer 1: \"Average 110. Range 95-140.\"", false],
        ["Layer 2: \"Glucose normal.\"", false],
        ["Layer 3: \"Glucose not a concern.\"", false],
        ["Lost: the 140 peaks: which were the whole story", false],
      ],
      "PREVENT: require citations: numbers, dates, and patterns travel with every claim"],
    ["3", "SPECIFICATION DECAY", "the task drifts as it passes down",
      [
        ["User: \"Why am I sleepy after lunch?\"", false],
        ["Orch > Metabolic: \"glucose vs. afternoon sleep\"", false],
        ["Metabolic > sub-agent: \"check glucose levels\"", false],
        ["Sub-agent > leaf: \"extract readings\"", false],
        ["Leaf grabs ALL readings: nights included; lunch context is gone", false],
      ],
      "PREVENT: pass the ORIGINAL question down with every delegation"],
  ];

  const colW = 3.95, gap = 0.17;
  modes.forEach(([num, name, sub, steps, prevent], i) => {
    const x = 0.5 + i * (colW + gap);
    s.addShape(pres.ShapeType.roundRect, {
      x, y: 1.3, w: colW, h: 4.55, rectRadius: 0.1,
      fill: { color: "F2F7FC" }, line: { type: "none" },
    });
    s.addShape(pres.ShapeType.ellipse, {
      x: x + 0.18, y: 1.48, w: 0.46, h: 0.46,
      fill: { color: C.darkestBlue }, line: { color: C.gold, width: 1.25 },
    });
    s.addText(num, {
      x: x + 0.18, y: 1.48, w: 0.46, h: 0.46, fontFace: "Cambria", fontSize: 15,
      bold: true, color: C.gold, margin: 0, align: "center", valign: "middle",
    });
    s.addText(
      [
        { text: name, options: { fontSize: 12.5, bold: true, color: C.darkestBlue, breakLine: true } },
        { text: sub, options: { fontSize: 9.5, italic: true, color: C.uclaBlue } },
      ],
      { x: x + 0.75, y: 1.42, w: colW - 0.9, h: 0.62, fontFace: "Arial", margin: 0, valign: "middle", paraSpaceAfter: 1 }
    );
    // step chain
    let sy = 2.2;
    steps.forEach(([txt, mono]) => {
      s.addText(txt, {
        x: x + 0.2, y: sy, w: colW - 0.4, h: 0.52,
        fontFace: mono ? "Courier New" : "Arial", fontSize: mono ? 8.5 : 9.5,
        color: mono ? C.darkestBlue : C.ink, margin: 0, valign: "top",
      });
      sy += 0.52;
    });
    // arrow accents between steps (thin vertical ticks)
    s.addShape(pres.ShapeType.line, {
      x: x + 0.09, y: 2.28, w: 0, h: 2.35,
      line: { color: "B8CDE0", width: 1.5, dashType: "dash" },
    });
    // prevention footer
    s.addShape(pres.ShapeType.roundRect, {
      x: x + 0.12, y: 4.85, w: colW - 0.24, h: 0.88, rectRadius: 0.08,
      fill: { color: C.paleBlue }, line: { color: C.uclaBlue, width: 1 },
    });
    s.addText(prevent, {
      x: x + 0.24, y: 4.85, w: colW - 0.48, h: 0.88, fontFace: "Arial", fontSize: 9.5,
      bold: true, color: C.darkestBlue, margin: 0, valign: "middle",
    });
  });

  // Common-theme strip
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.1, w: 12.33, h: 1.1, rectRadius: 0.08,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Common theme:  information loss + silence = disaster.", options: { fontSize: 14, bold: true, color: C.gold, breakLine: true } },
      { text: "In code, a failure throws an exception you catch. In agents, failures are silent: a failed query reads exactly like \"we checked, there's no data.\"", options: { fontSize: 11.5, color: C.white } },
    ],
    { x: 0.75, y: 6.1, w: 11.85, h: 1.1, fontFace: "Arial", margin: 0, valign: "middle", align: "center", paraSpaceAfter: 4 }
  );

  s.addNotes(
    "SLIDE 23 - Failure Modes (~2.5 min; the heart of Part D).\n" +
    "- Cascading (90s): walk the chain: timeout returns status complete + glucose unavailable; Sleep trusts; Synthesizer concludes glucose isn't a factor. Reality: network failed, data exists. Punchline: in code failures throw; in agents they're silent.\n" +
    "- Amplification (60s): read the layers: raw series -> average 110 -> normal -> not a concern. The 140 peaks WERE the story. Citations force numbers to travel with claims.\n" +
    "- Decay (45s): the question degrades to 'extract readings'; leaf grabs nights too. Pass the ORIGINAL question down.\n" +
    "- Dark strip: silence is the enemy: connects back to the ERROR message type (slide 22) and forward to bounds (next).\n" +
    "- Bridge: 'Failures you can name, you can contain. Next: the safety brakes.'"
  );
}

// ============================================================
// SLIDE 24 — Safety Brakes: Bounds & Control  [CONFIRMED: pending]
// ============================================================
{
  const s = contentSlide("Section IV · Part D: Making It Reliable", "Safety Brakes: Four Hard Bounds", 3);

  s.addText("Once you can name the failures, set limits that stop them. Every bound violation halts the agent and emits an explicit ERROR (Type 5): loud, never silent.", {
    x: 0.5, y: 1.25, w: 12.33, h: 0.4, fontFace: "Arial", fontSize: 12,
    italic: true, color: C.ink, margin: 0, align: "center",
  });

  const bounds = [
    ["100k", "tokens", "TOKEN BUDGET",
      "Stops: runaway cost",
      "Usage is unpredictable: a specialist might spend 5k or 25k. Cap ~20k per specialist, 100k per investigation."],
    ["10", "turns", "CALL COUNT LIMIT",
      "Stops: infinite loops",
      "A specialist can loop on a hard question. NomNom needs 5-8 turns; 10 gives margin and caps the loop."],
    ["60", "seconds", "WALL-CLOCK TIMEOUT",
      "Stops: hung investigations",
      "Whatever the tokens or turns say, past 60s we interrupt. That's user tolerance, and plenty for this complexity."],
    ["1", "level deep", "RECURSION DEPTH",
      "Stops: delegation explosions",
      "Only the Orchestrator spawns agents. No Orch > Metabolic > sub-agent > sub-sub-agent chains. Ever."],
  ];

  const cw = 2.97, gap = 0.15;
  bounds.forEach(([big, unit, name, stops, why], i) => {
    const x = 0.5 + i * (cw + gap);
    s.addShape(pres.ShapeType.roundRect, {
      x, y: 1.85, w: cw, h: 4.35, rectRadius: 0.1,
      fill: { color: "F2F7FC" }, line: { type: "none" },
    });
    // limit band
    s.addShape(pres.ShapeType.roundRect, {
      x, y: 1.85, w: cw, h: 1.35, rectRadius: 0.1,
      fill: { color: C.darkestBlue }, line: { type: "none" },
    });
    s.addText(
      [
        { text: big, options: { fontSize: 34, bold: true, color: C.gold, breakLine: true } },
        { text: unit, options: { fontSize: 11, color: C.lightBlue } },
      ],
      { x, y: 1.85, w: cw, h: 1.35, fontFace: "Cambria", margin: 0,
        align: "center", valign: "middle", paraSpaceAfter: 0 }
    );
    s.addText(name, {
      x: x + 0.15, y: 3.35, w: cw - 0.3, h: 0.35, fontFace: "Arial", fontSize: 12.5,
      bold: true, color: C.darkestBlue, margin: 0, align: "center",
    });
    s.addShape(pres.ShapeType.roundRect, {
      x: x + 0.35, y: 3.75, w: cw - 0.7, h: 0.34, rectRadius: 0.17,
      fill: { color: C.darkGold }, line: { type: "none" },
    });
    s.addText(stops, {
      x: x + 0.35, y: 3.75, w: cw - 0.7, h: 0.34, fontFace: "Arial", fontSize: 9.5,
      bold: true, color: C.darkestBlue, margin: 0, align: "center", valign: "middle",
    });
    s.addText(why, {
      x: x + 0.2, y: 4.25, w: cw - 0.4, h: 1.85, fontFace: "Arial", fontSize: 10.5,
      color: C.ink, margin: 0, valign: "top",
    });
  });

  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.5, w: 12.33, h: 0.75, rectRadius: 0.08,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Bounds turn slide-23 disasters into clean failures.  ", options: { bold: true, color: C.gold } },
      { text: "Over budget, over time, too deep: the agent stops and says so. Bounded failure is recoverable; unbounded failure is a bill.", options: { color: C.white } },
    ],
    { x: 0.75, y: 6.5, w: 11.85, h: 0.75, fontFace: "Arial", fontSize: 11.5,
      margin: 0, valign: "middle", align: "center" }
  );

  s.addNotes(
    "SLIDE 24 - Safety Brakes (~2 min).\n" +
    "- Framing line first: bound violations emit explicit Type-5 ERRORs: loud, never silent (contract callback).\n" +
    "- Token budget (45s): usage unpredictable (5k vs 25k); ~20k/specialist, 100k/investigation.\n" +
    "- Call count (30s): NomNom needs 5-8 turns; 10 = margin + loop cap.\n" +
    "- Timeout (30s): 60s = user tolerance; interrupt regardless of other counters.\n" +
    "- Depth (30s): only the Orchestrator spawns; depth 1 kills delegation explosions before they exist.\n" +
    "- Bottom strip: bounded failure is recoverable; unbounded failure is a bill.\n" +
    "- Bridge: 'Brakes stop the crash. To FIX the bug, you need to see inside: observability.'"
  );
}

// ============================================================
// SLIDE 25 — How to Debug: Observability  [CONFIRMED: pending]
// ============================================================
{
  const s = contentSlide("Section IV · Part D: Making It Reliable", "How to Debug: Observability", 3);

  s.addText("Bounds prevent disasters. Observability is how you debug the ones that still get through.", {
    x: 0.5, y: 1.25, w: 12.33, h: 0.35, fontFace: "Arial", fontSize: 12,
    italic: true, color: C.ink, margin: 0, align: "center",
  });

  // --- Card 1: TRACE ID (with log excerpt) ---
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 1.75, w: 5.0, h: 4.6, rectRadius: 0.1,
    fill: { color: "F2F7FC" }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "1  TRACE ID", options: { fontSize: 13.5, bold: true, color: C.darkestBlue, breakLine: true } },
      { text: "one investigation_id on every log line", options: { fontSize: 10, italic: true, color: C.uclaBlue } },
    ],
    { x: 0.72, y: 1.9, w: 4.6, h: 0.6, fontFace: "Arial", margin: 0, paraSpaceAfter: 1 }
  );
  // terminal-style log excerpt
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.72, y: 2.6, w: 4.56, h: 2.5, rectRadius: 0.06,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "> logs[inv_001]", options: { color: C.gold, breakLine: true } },
      { text: "10:23:45 Orch:      start", options: { color: "9FD0A8", breakLine: true } },
      { text: "10:23:45 Metabolic: turn 1, tokens 1203", options: { color: "9FD0A8", breakLine: true } },
      { text: "10:23:47 Metabolic: FAILED (timeout)", options: { color: "F0A8A0", breakLine: true } },
      { text: "10:23:47 Orch:      detected partial", options: { color: "9FD0A8", breakLine: true } },
      { text: "", options: { breakLine: true } },
      { text: "one query -> the full timeline", options: { color: C.lightBlue, italic: true } },
    ],
    { x: 0.9, y: 2.72, w: 4.25, h: 2.3, fontFace: "Courier New", fontSize: 9.5,
      margin: 0, paraSpaceAfter: 3, valign: "top" }
  );
  s.addText("\"Ah: Metabolic timed out.\" Found in seconds, not hours.", {
    x: 0.72, y: 5.3, w: 4.56, h: 0.9, fontFace: "Arial", fontSize: 10.5,
    color: C.ink, margin: 0, valign: "top",
  });

  // --- Card 2: ATTRIBUTION (blame chain) ---
  s.addShape(pres.ShapeType.roundRect, {
    x: 5.7, y: 1.75, w: 3.85, h: 4.6, rectRadius: 0.1,
    fill: { color: "F2F7FC" }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "2  ATTRIBUTION", options: { fontSize: 13.5, bold: true, color: C.darkestBlue, breakLine: true } },
      { text: "walk the trust chain backwards", options: { fontSize: 10, italic: true, color: C.uclaBlue } },
    ],
    { x: 5.92, y: 1.9, w: 3.45, h: 0.6, fontFace: "Arial", margin: 0, paraSpaceAfter: 1 }
  );
  const chain = ["Wrong recommendation", "Synthesizer trusted Sleep", "Sleep trusted Metabolic", "Metabolic data was partial"];
  let cy = 2.65;
  chain.forEach((step, i) => {
    const last = i === chain.length - 1;
    s.addShape(pres.ShapeType.roundRect, {
      x: 5.92, y: cy, w: 3.4, h: 0.46, rectRadius: 0.07,
      fill: { color: last ? C.darkGold : C.white },
      line: { color: last ? C.darkGold : C.uclaBlue, width: 1 },
    });
    s.addText(step, {
      x: 5.92, y: cy, w: 3.4, h: 0.46, fontFace: "Arial", fontSize: 9.5,
      bold: last, color: C.darkestBlue, margin: 0, align: "center", valign: "middle",
    });
    if (!last) {
      s.addShape(pres.ShapeType.line, {
        x: 7.62, y: cy + 0.46, w: 0, h: 0.16, flipV: false,
        line: { color: C.uclaBlue, width: 1.5, endArrowType: "triangle" },
      });
    }
    cy += 0.62;
  });
  s.addText(
    [
      { text: "Root cause: the INPUT, not the specialist.  ", options: { bold: true, color: C.darkestBlue } },
      { text: "So the fix is upstream: improve the data, don't retune the agent.", options: { color: C.ink } },
    ],
    { x: 5.92, y: 5.25, w: 3.45, h: 1.0, fontFace: "Arial", fontSize: 10.5, margin: 0, valign: "top" }
  );

  // --- Card 3: REPRODUCIBILITY ---
  s.addShape(pres.ShapeType.roundRect, {
    x: 9.75, y: 1.75, w: 3.08, h: 4.6, rectRadius: 0.1,
    fill: { color: "F2F7FC" }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "3  REPRODUCIBILITY", options: { fontSize: 13.5, bold: true, color: C.darkestBlue, breakLine: true } },
      { text: "save state, replay offline", options: { fontSize: 10, italic: true, color: C.uclaBlue } },
    ],
    { x: 9.97, y: 1.9, w: 2.7, h: 0.6, fontFace: "Arial", margin: 0, paraSpaceAfter: 1 }
  );
  const repro = ["Save inputs, outputs, decisions", "Replay the investigation locally", "Debug offline, fix", "Verify with the same replay"];
  let ry2 = 2.7;
  repro.forEach((step, i) => {
    s.addShape(pres.ShapeType.ellipse, {
      x: 9.97, y: ry2 + 0.03, w: 0.3, h: 0.3,
      fill: { color: C.uclaBlue }, line: { type: "none" },
    });
    s.addText(String(i + 1), {
      x: 9.97, y: ry2 + 0.03, w: 0.3, h: 0.3, fontFace: "Arial", fontSize: 9.5,
      bold: true, color: C.white, margin: 0, align: "center", valign: "middle",
    });
    s.addText(step, {
      x: 10.37, y: ry2, w: 2.35, h: 0.6, fontFace: "Arial", fontSize: 10,
      color: C.ink, margin: 0, valign: "top",
    });
    ry2 += 0.68;
  });
  s.addText("Stateless agents (slide 19) are what make replay possible at all.", {
    x: 9.97, y: 5.5, w: 2.7, h: 0.75, fontFace: "Arial", fontSize: 9.5,
    italic: true, color: C.uclaBlue, margin: 0, valign: "top",
  });

  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.55, w: 12.33, h: 0.6, rectRadius: 0.08,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Trace it, blame it, replay it.  ", options: { bold: true, color: C.gold } },
      { text: "That's the whole debugging loop for a system whose components are non-deterministic.", options: { color: C.white } },
    ],
    { x: 0.7, y: 6.55, w: 11.9, h: 0.6, fontFace: "Arial", fontSize: 11.5,
      margin: 0, valign: "middle", align: "center" }
  );

  s.addNotes(
    "SLIDE 25 - Observability (~1.5-2 min; closes Part D).\n" +
    "- Trace ID (60s): read the terminal excerpt: one query, full timeline, 'Ah: Metabolic timed out.' Seconds, not hours.\n" +
    "- Attribution (45s): walk the chain top-down; gold box = root cause. Punchline: the INPUT was bad, so fix upstream data, not the specialist.\n" +
    "- Reproducibility (30s): save state, replay locally, debug offline, verify. Tie back: stateless agents (slide 19) are why replay works.\n" +
    "- Bottom strip: trace it, blame it, replay it.\n" +
    "- Bridge: 'That's the reliability toolkit. Part E: what the real system looks like.'"
  );
}

// ============================================================
// SLIDE 26 — System Architecture: Three Layers + Semantic Tools  [CONFIRMED: pending]
// (opens Part E)
// ============================================================
{
  const s = contentSlide("Section IV · Part E: Real Implementation", "System Architecture: Three Layers", 4);

  function arr26(x, y1, y2, label) {
    s.addShape(pres.ShapeType.line, {
      x, y: y1, w: 0, h: y2 - y1,
      line: { color: C.uclaBlue, width: 1.75, endArrowType: "triangle" },
    });
    s.addText(label, {
      x: x + 0.12, y: (y1 + y2) / 2 - 0.14, w: 1.6, h: 0.28, fontFace: "Courier New",
      fontSize: 9, color: C.gray, margin: 0, valign: "middle",
    });
  }

  // --- Layer 1: iOS ---
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 1.35, w: 8.1, h: 1.0, rectRadius: 0.08,
    fill: { color: "F2F7FC" }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "iOS APP  ", options: { fontSize: 13.5, bold: true, color: C.darkestBlue } },
      { text: "(SwiftUI)", options: { fontSize: 10.5, color: C.gray, breakLine: true } },
      { text: "User interface: camera, diary, recap, chatbot. Good at UX; does zero reasoning.", options: { fontSize: 10.5, color: C.ink } },
    ],
    { x: 0.75, y: 1.35, w: 7.6, h: 1.0, fontFace: "Arial", margin: 0, valign: "middle", paraSpaceAfter: 3 }
  );
  arr26(4.55, 2.35, 2.7, "HTTP");

  // --- Layer 2: Backend (hero) ---
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 2.72, w: 8.1, h: 2.05, rectRadius: 0.08,
    fill: { color: C.paleBlue }, line: { color: C.darkGold, width: 2 },
  });
  s.addText(
    [
      { text: "BACKEND  ", options: { fontSize: 13.5, bold: true, color: C.darkestBlue } },
      { text: "(FastAPI)", options: { fontSize: 10.5, color: C.gray, breakLine: true } },
      { text: "Main Orchestrator: coordinates all agents. Everything in Section IV lives in this box.", options: { fontSize: 10.5, color: C.ink } },
    ],
    { x: 0.75, y: 2.82, w: 7.6, h: 0.75, fontFace: "Arial", margin: 0, valign: "top", paraSpaceAfter: 3 }
  );
  const tools = [
    ["Claude LLM", "reasoning & analysis"],
    ["Semantic Cache", "reuse past results"],
    ["MiniLM Embeddings", "similarity search"],
  ];
  tools.forEach(([name, desc], i) => {
    const x = 0.75 + i * 2.58;
    s.addShape(pres.ShapeType.roundRect, {
      x, y: 3.75, w: 2.43, h: 0.82, rectRadius: 0.08,
      fill: { color: C.white }, line: { color: C.uclaBlue, width: 1 },
    });
    s.addText(
      [
        { text: name, options: { fontSize: 10.5, bold: true, color: C.darkestBlue, breakLine: true } },
        { text: desc, options: { fontSize: 9, italic: true, color: C.uclaBlue } },
      ],
      { x: x + 0.1, y: 3.75, w: 2.23, h: 0.82, fontFace: "Arial", margin: 0, valign: "middle", align: "center", paraSpaceAfter: 1 }
    );
  });
  s.addText("SEMANTIC TOOLS", {
    x: 8.65 - 1.6, y: 3.4, w: 1.5, h: 0.25, fontFace: "Arial", fontSize: 8,
    bold: true, color: C.uclaBlue, charSpacing: 1.5, margin: 0, align: "right",
  });
  arr26(4.55, 4.77, 5.12, "read/write");

  // --- Layer 3: Database ---
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 5.15, w: 8.1, h: 1.6, rectRadius: 0.08,
    fill: { color: "F2F7FC" }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "DATABASE  ", options: { fontSize: 13.5, bold: true, color: C.darkestBlue } },
      { text: "(PostgreSQL + pgvector)", options: { fontSize: 10.5, color: C.gray } },
    ],
    { x: 0.75, y: 5.25, w: 7.6, h: 0.35, fontFace: "Arial", margin: 0 }
  );
  const stores = [
    ["Health profile", "goals, restrictions"],
    ["Food history", "meals, macros, times"],
    ["Chat history", "conversations"],
    ["Vector embeddings", "pgvector, for RAG"],
  ];
  stores.forEach(([name, desc], i) => {
    const x = 0.75 + i * 1.93;
    s.addShape(pres.ShapeType.roundRect, {
      x, y: 5.72, w: 1.8, h: 0.85, rectRadius: 0.08,
      fill: { color: C.white }, line: { color: "B8CDE0", width: 1 },
    });
    s.addText(
      [
        { text: name, options: { fontSize: 9.5, bold: true, color: C.darkestBlue, breakLine: true } },
        { text: desc, options: { fontSize: 8.5, italic: true, color: C.gray } },
      ],
      { x: x + 0.08, y: 5.72, w: 1.64, h: 0.85, fontFace: "Arial", margin: 0, valign: "middle", align: "center", paraSpaceAfter: 1 }
    );
  });

  // --- Right rail: why this design + security note ---
  s.addText("WHY THIS DESIGN", {
    x: 8.9, y: 1.35, w: 3.93, h: 0.3, fontFace: "Arial", fontSize: 11,
    bold: true, color: C.uclaBlue, charSpacing: 2, margin: 0,
  });
  s.addShape(pres.ShapeType.roundRect, {
    x: 8.9, y: 1.75, w: 3.93, h: 2.9, rectRadius: 0.08,
    fill: { color: "F2F7FC" }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Separation of concerns", options: { bullet: { code: "2022" }, bold: true, breakLine: true } },
      { text: "each layer has exactly one job", options: { bullet: false, color: C.ink, breakLine: true } },
      { text: "Independent optimization", options: { bullet: { code: "2022" }, bold: true, breakLine: true } },
      { text: "tune UX, reasoning, and queries separately", options: { color: C.ink, breakLine: true } },
      { text: "Scales horizontally", options: { bullet: { code: "2022" }, bold: true, breakLine: true } },
      { text: "replicate any layer on its own", options: { color: C.ink } },
    ],
    { x: 9.1, y: 1.85, w: 3.55, h: 2.7, fontFace: "Arial", fontSize: 10.5,
      color: C.darkestBlue, margin: 0, paraSpaceAfter: 4, valign: "top" }
  );
  s.addShape(pres.ShapeType.roundRect, {
    x: 8.9, y: 4.85, w: 3.93, h: 1.9, rectRadius: 0.08,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Security by structure", options: { fontSize: 12, bold: true, breakLine: true } },
      { text: "The iOS app never calls Claude directly: no API keys ship in the app. All model access lives behind the backend.", options: { fontSize: 10.5 } },
    ],
    { x: 9.1, y: 4.85, w: 3.55, h: 1.9, fontFace: "Arial",
      color: C.darkestBlue, margin: 0, valign: "middle", align: "center", paraSpaceAfter: 4 }
  );

  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.95, w: 12.33, h: 0.42, rectRadius: 0.06,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText("Everything from Parts A-D: agents, contract, bounds, observability: is one box on this diagram: the Backend.", {
    x: 0.7, y: 6.95, w: 11.9, h: 0.42, fontFace: "Arial", fontSize: 11.5,
    bold: true, color: C.white, margin: 0, valign: "middle", align: "center",
  });

  s.addNotes(
    "SLIDE 26 - System Architecture (~1 min; opens Part E).\n" +
    "- Walk top-down: iOS = UX only, zero reasoning; Backend = the Orchestrator + semantic tools (Claude for reasoning, cache for speed, MiniLM for similarity); Database = profile, food, chat, pgvector.\n" +
    "- Gold border on Backend on purpose: everything from Parts A-D lives inside that one box.\n" +
    "- Security note: no API keys in the app; model access only behind the backend.\n" +
    "- pgvector: embeddings live IN the database: no separate vector store to operate.\n" +
    "- Bridge: 'How was this actually built? The workflow that kept a months-long AI-assisted build coherent.'"
  );
}

// ============================================================
// SLIDE 27 — Development Workflow: Context + Continuity  [CONFIRMED: pending]
// ============================================================
{
  const s = contentSlide("Section IV · Part E: Real Implementation", "Development Workflow: Keeping Context Alive", 4);

  // --- Left: repo tree (terminal style) ---
  s.addText("THE REPO STRUCTURE", {
    x: 0.5, y: 1.3, w: 6.2, h: 0.3, fontFace: "Arial", fontSize: 11,
    bold: true, color: C.uclaBlue, charSpacing: 2, margin: 0,
  });
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 1.7, w: 6.2, h: 3.9, rectRadius: 0.08,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "CLAUDE.md            <- single source of truth", options: { color: C.gold, bold: true, breakLine: true } },
      { text: "rules/               <- dev standards, conventions", options: { color: "9FD0A8", breakLine: true } },
      { text: "iterations/          <- one folder per feature", options: { color: "9FD0A8", breakLine: true } },
      { text: "  iteration-1/         Log Food", options: { color: C.lightBlue, breakLine: true } },
      { text: "  iteration-2/         Recap", options: { color: C.lightBlue, breakLine: true } },
      { text: "  ...", options: { color: C.lightBlue, breakLine: true } },
      { text: "  iteration-20/", options: { color: C.lightBlue, breakLine: true } },
      { text: "    PLAN.md            what + done criteria", options: { color: "9FD0A8", breakLine: true } },
      { text: "    PHASES.md          detailed steps + code", options: { color: "9FD0A8", breakLine: true } },
      { text: "    BUGLOG.md          THE LIFELINE", options: { color: C.gold, bold: true, breakLine: true } },
      { text: "    SUMMARY.md         retrospective", options: { color: "9FD0A8" } },
    ],
    { x: 0.75, y: 1.9, w: 5.8, h: 3.55, fontFace: "Courier New", fontSize: 10.5,
      margin: 0, paraSpaceAfter: 4, valign: "top" }
  );
  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 5.8, w: 6.2, h: 0.95, rectRadius: 0.08,
    fill: { color: C.paleBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "CLAUDE.md loads at every session start.  ", options: { bold: true, color: C.darkestBlue } },
      { text: "The AI never has to ask \"what were we working on?\": project status, architecture, and current phase are already in context.", options: { color: C.ink } },
    ],
    { x: 0.7, y: 5.8, w: 5.8, h: 0.95, fontFace: "Arial", fontSize: 10.5, margin: 0, valign: "middle" }
  );

  // --- Right: BUGLOG spotlight ---
  s.addText("THE LIFELINE: BUGLOG.md", {
    x: 7.0, y: 1.3, w: 5.83, h: 0.3, fontFace: "Arial", fontSize: 11,
    bold: true, color: C.uclaBlue, charSpacing: 2, margin: 0,
  });
  // entry 1
  s.addShape(pres.ShapeType.roundRect, {
    x: 7.0, y: 1.7, w: 5.83, h: 1.45, rectRadius: 0.08,
    fill: { color: "FFF7D6" }, line: { color: C.darkGold, width: 1 },
  });
  s.addText(
    [
      { text: "06-14  Food logging:  ", options: { bold: true, color: C.darkestBlue } },
      { text: "dates broke during daylight savings. Pacific user logs a meal at 1:30 AM, stored as 12:30 AM. Fix: UTC normalization + a regression test.", options: { color: C.ink } },
    ],
    { x: 7.2, y: 1.7, w: 5.45, h: 1.45, fontFace: "Arial", fontSize: 10.5, margin: 0, valign: "middle" }
  );
  // entry 2
  s.addShape(pres.ShapeType.roundRect, {
    x: 7.0, y: 3.3, w: 5.83, h: 1.45, rectRadius: 0.08,
    fill: { color: "FFF7D6" }, line: { color: C.darkGold, width: 1 },
  });
  s.addText(
    [
      { text: "06-21  Image recognition:  ", options: { bold: true, color: C.darkestBlue } },
      { text: "vision misidentifies backlit photos ~15% of the time. Fallback added: if confidence < 70%, ask the user to confirm.", options: { color: C.ink } },
    ],
    { x: 7.2, y: 3.3, w: 5.45, h: 1.45, fontFace: "Arial", fontSize: 10.5, margin: 0, valign: "middle" }
  );
  // why card
  s.addShape(pres.ShapeType.roundRect, {
    x: 7.0, y: 4.95, w: 5.83, h: 1.8, rectRadius: 0.08,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Why it's the lifeline", options: { fontSize: 12, bold: true, color: C.gold, breakLine: true } },
      { text: "With AI pair-building, conversations get long and context dies. BUGLOG preserves decisions and prevents re-discovering the same bug. Stop for a week, read the last entries, resume in minutes.", options: { fontSize: 10.5, color: C.white } },
    ],
    { x: 7.25, y: 4.95, w: 5.35, h: 1.8, fontFace: "Arial", margin: 0, valign: "middle", paraSpaceAfter: 4 }
  );

  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.95, w: 12.33, h: 0.42, rectRadius: 0.06,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText("This is not project management. It is context preservation: for the AI and for you.", {
    x: 0.7, y: 6.95, w: 11.9, h: 0.42, fontFace: "Arial", fontSize: 11.5,
    bold: true, color: C.darkestBlue, margin: 0, valign: "middle", align: "center",
  });

  s.addNotes(
    "SLIDE 27 - Dev Workflow (~1-1.5 min).\n" +
    "- Left tree: CLAUDE.md = single source of truth, auto-loaded each session; rules/ = shared conventions; iterations/ = one folder per feature with PLAN, PHASES, BUGLOG, SUMMARY.\n" +
    "- Right: read one BUGLOG entry aloud (the daylight-savings one lands well); second entry shows the confidence-fallback decision.\n" +
    "- Why: conversations get long, context dies; BUGLOG is continuity. Stop a week, resume in minutes.\n" +
    "- Gold strip: not project management: context preservation.\n" +
    "- Bridge (closes Section IV): 'That's the machine, end to end. Section V: what it took to actually run it: and what's still hard.'"
  );
}

// ============================================================
// SLIDE 28 — DIVIDER: Section V  [auto-generated signpost]
// ============================================================
{
  const s = roadmapSlide(4, "Section V \u00b7 Production Reality", "Where We Are");
  s.addNotes(
    "SLIDE 28 - Divider (5-10 seconds).\n" +
    "- Signpost: 'From building to shipping: production reality.' Then advance."
  );
}

// ============================================================
// SLIDE 29 — Three Core Challenges & Solutions (What We Achieved)
// [CONFIRMED: pending] — moved from Section III; opens Section V
// ============================================================
{
  const s = contentSlide("Section V · Production Reality", "Three Core Challenges: What We Achieved");

  const cols = [
    ["RELIABILITY",
      "33% failure rate: transient errors, parsing failures",
      ["LLM harness (retry + fallback)", "Structured outputs", "Output validation"],
      "Crashes -> near zero", "across 10,000+ calls"],
    ["QUALITY",
      "Valid JSON is not correct: \"grapes\" vs. \"cherries\"",
      ["150-meal eval set + rubrics", "Independent eval agent", "Quality judge (Opus)"],
      "81% success rate", "high-quality recommendations"],
    ["COST & LATENCY",
      "Sonnet-only too expensive; 60s answers",
      ["Task routing (Haiku / Sonnet)", "Prompt + semantic caching, RAG", "Parallelization"],
      "4x cheaper, 60s -> 18s", "3.3x faster: feasible daily use"],
  ];

  const colW = 3.95, gap = 0.17;
  cols.forEach(([name, problem, fixes, result, resultSub], i) => {
    const x = 0.5 + i * (colW + gap);
    s.addShape(pres.ShapeType.roundRect, {
      x, y: 1.35, w: colW, h: 5.0, rectRadius: 0.1,
      fill: { color: "F2F7FC" }, line: { type: "none" },
    });
    s.addText(name, {
      x: x + 0.18, y: 1.5, w: colW - 0.36, h: 0.35, fontFace: "Arial", fontSize: 13.5,
      bold: true, color: C.darkestBlue, margin: 0,
    });
    // problem
    s.addText("PROBLEM", {
      x: x + 0.18, y: 1.95, w: colW - 0.36, h: 0.25, fontFace: "Arial", fontSize: 9,
      bold: true, color: C.gray, charSpacing: 1.5, margin: 0,
    });
    s.addText(problem, {
      x: x + 0.18, y: 2.2, w: colW - 0.36, h: 0.75, fontFace: "Arial", fontSize: 10.5,
      color: C.ink, margin: 0, valign: "top",
    });
    // solution
    s.addText("SOLUTION", {
      x: x + 0.18, y: 3.0, w: colW - 0.36, h: 0.25, fontFace: "Arial", fontSize: 9,
      bold: true, color: C.gray, charSpacing: 1.5, margin: 0,
    });
    s.addText(
      fixes.map((f, j) => ({
        text: f, options: { bullet: { code: "2022" }, breakLine: j < fixes.length - 1 },
      })),
      { x: x + 0.18, y: 3.27, w: colW - 0.36, h: 1.35, fontFace: "Arial", fontSize: 10.5,
        color: C.ink, margin: 0, paraSpaceAfter: 4, valign: "top" }
    );
    // result band
    s.addShape(pres.ShapeType.roundRect, {
      x: x + 0.14, y: 4.85, w: colW - 0.28, h: 1.3, rectRadius: 0.08,
      fill: { color: C.darkestBlue }, line: { type: "none" },
    });
    s.addText(
      [
        { text: "RESULT", options: { fontSize: 8.5, bold: true, color: C.lightBlue, breakLine: true } },
        { text: result, options: { fontSize: 15, bold: true, color: C.gold, breakLine: true } },
        { text: resultSub, options: { fontSize: 9.5, color: C.white } },
      ],
      { x: x + 0.3, y: 4.85, w: colW - 0.6, h: 1.3, fontFace: "Arial",
        margin: 0, valign: "middle", align: "center", paraSpaceAfter: 3 }
    );
  });

  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.6, w: 12.33, h: 0.55, rectRadius: 0.08,
    fill: { color: C.gold }, line: { type: "none" },
  });
  s.addText("Three different problems, three different architecture levers. No single fix: the system is the solution.", {
    x: 0.7, y: 6.6, w: 11.9, h: 0.55, fontFace: "Arial", fontSize: 12,
    bold: true, color: C.darkestBlue, margin: 0, valign: "middle", align: "center",
  });

  s.addNotes(
    "SLIDE 29 - Three Core Challenges (~1.5 min; opens Section V with the wins).\n" +
    "- Walk the columns: problem, solution, result. Read the result numbers with weight: near-zero crashes over 10,000+ calls; 81% on a 150-meal eval with an independent judge; 4x cheaper and 60s -> 18s.\n" +
    "- Eval detail if asked: rubrics + independent eval agent + Opus as quality judge: not self-grading.\n" +
    "- Gold strip: each challenge solved by a DIFFERENT architecture lever.\n" +
    "- Bridge: 'Those are the wins. Now the honest part: what's still hard.'"
  );
}

// ============================================================
// SLIDE 30 — Open Challenges & Future Considerations (single slide, ~20s)
// [CONFIRMED: pending] — condensed from former slides 31-35 per 2026-08-18 decision
// ============================================================
{
  const s = contentSlide("Section V · Production Reality", "Still Hard: Future Considerations");

  s.addText("Not today's focus: a 20-second honesty list of what production at scale would still demand.", {
    x: 0.5, y: 1.25, w: 12.33, h: 0.35, fontFace: "Arial", fontSize: 12,
    italic: true, color: C.ink, margin: 0, align: "center",
  });

  const items = [
    ["Scalability",
      "100 concurrent users = 400 concurrent agents. Needs message queuing + rate limiting; server costs balloon."],
    ["Quality at stakes",
      "~75-80% end-to-end accuracy is good for multi-agent, not perfect. Health domain: human-in-the-loop + confidence thresholds are mandatory."],
    ["Vision robustness",
      "Blurry photos, mixed dishes, portion bias (+/- 30%). Will test and iterate in beta."],
    ["Cost at scale",
      "~$0.60 per investigation; 1,000/day = $600/day. Routing, caching, and off-peak batching keep it sane."],
    ["Privacy & compliance",
      "Glucose data is HIPAA territory: encryption, audit trails, retention, consent. Non-trivial."],
    ["Hallucination & explainability",
      "LLMs sometimes confidently wrong: human review layer stays. Upside: agent traces make WHY explainable: better than a black box."],
  ];

  const colW = 6.0, rowH = 1.55, gapX = 0.33, gapY = 0.18;
  items.forEach(([name, desc], i) => {
    const x = 0.5 + (i % 2) * (colW + gapX);
    const y = 1.75 + Math.floor(i / 2) * (rowH + gapY);
    s.addShape(pres.ShapeType.roundRect, {
      x, y, w: colW, h: rowH, rectRadius: 0.08,
      fill: { color: "F2F7FC" }, line: { type: "none" },
    });
    s.addShape(pres.ShapeType.roundRect, {
      x, y, w: 0.09, h: rowH, rectRadius: 0.04,
      fill: { color: C.uclaBlue }, line: { type: "none" },
    });
    s.addText(
      [
        { text: name, options: { fontSize: 12.5, bold: true, color: C.darkestBlue, breakLine: true } },
        { text: desc, options: { fontSize: 10.5, color: C.ink } },
      ],
      { x: x + 0.28, y: y + 0.1, w: colW - 0.5, h: rowH - 0.2, fontFace: "Arial",
        margin: 0, valign: "top", paraSpaceAfter: 3 }
    );
  });

  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 7.0, w: 12.33, h: 0.42, rectRadius: 0.06,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText("V1 proves the architecture. Each of these is an engineering problem with known levers, not a research mystery.", {
    x: 0.7, y: 7.0, w: 11.9, h: 0.42, fontFace: "Arial", fontSize: 11.5,
    bold: true, color: C.white, margin: 0, valign: "middle", align: "center",
  });

  s.addNotes(
    "SLIDE 30 - Future Considerations (~20 seconds, deliberately fast).\n" +
    "- One sweeping gesture over the grid: 'scale, stakes, vision robustness, cost, privacy, hallucination.'\n" +
    "- Optionally land on one: privacy (HIPAA) or the explainability upside (agent traces beat black boxes).\n" +
    "- Bottom strip is the message: engineering problems with known levers, not research mysteries.\n" +
    "- Q&A backup (from dropped photo-pipeline slide): portion estimates +/- 20-30% (fine for research w/ uncertainty carried; not for dosing); CGM framing: meal log = exposure variable, misidentification biases the correlation, timestamp = the join key.\n" +
    "- Bridge: 'Let me leave you with the takeaways.'"
  );
}

// ============================================================
// SLIDE 31 — DIVIDER: Section VI  [auto-generated signpost]
// ============================================================
{
  const s = roadmapSlide(5, "Section VI \u00b7 Key Takeaways", "Where We Are");
  s.addNotes(
    "SLIDE 31 - Divider (5 seconds).\n" +
    "- Signpost: 'Let me recap.' Then advance."
  );
}

// ============================================================
// SLIDE 32 — Key Takeaways (structured by section)  [rev 2026-08-19]
// ============================================================
{
  const s = contentSlide("Section VI · Key Takeaways", "Key Takeaways: The Talk in Ten Points");

  function group(x, w, tint, secLabel, secTitle, startNum, items) {
    s.addShape(pres.ShapeType.roundRect, {
      x, y: 1.35, w, h: 5.1, rectRadius: 0.1,
      fill: { color: tint }, line: { type: "none" },
    });
    s.addText(
      [
        { text: secLabel, options: { fontSize: 10, bold: true, color: C.uclaBlue, charSpacing: 2, breakLine: true } },
        { text: secTitle, options: { fontSize: 13, bold: true, color: C.darkestBlue } },
      ],
      { x: x + 0.2, y: 1.5, w: w - 0.4, h: 0.75, fontFace: "Arial", margin: 0, paraSpaceAfter: 2 }
    );
    let y = 2.4;
    items.forEach(([head, sub], i) => {
      s.addShape(pres.ShapeType.ellipse, {
        x: x + 0.2, y: y + 0.02, w: 0.34, h: 0.34,
        fill: { color: C.darkestBlue }, line: { color: C.gold, width: 1 },
      });
      s.addText(String(startNum + i), {
        x: x + 0.2, y: y + 0.02, w: 0.34, h: 0.34, fontFace: "Cambria", fontSize: 11,
        bold: true, color: C.gold, margin: 0, align: "center", valign: "middle",
      });
      s.addText(
        sub
          ? [
              { text: head, options: { fontSize: 10.5, bold: true, color: C.darkestBlue, breakLine: true } },
              { text: sub, options: { fontSize: 9, color: C.ink } },
            ]
          : [{ text: head, options: { fontSize: 10.5, bold: true, color: C.darkestBlue } }],
        { x: x + 0.66, y: y - 0.03, w: w - 0.9, h: 0.85, fontFace: "Arial", margin: 0, valign: "top", paraSpaceAfter: 1 }
      );
      y += items.length > 4 ? 0.79 : 0.92;
    });
  }

  group(0.5, 3.55, "F2F7FC", "SECTION II", "Why harnessing matters", 1, [
    ["\"AI as a tool for me\" vs. \"AI as a system for users\"", "that gap is the opportunity"],
    ["AI-skill demand nearly doubled in 12 months", "3.2% \u2192 6.3% of US postings"],
    ["The certificate is not the purpose", "systematic learning of LLM harnessing is"],
  ]);

  group(4.2, 4.85, C.paleBlue, "SECTIONS III-IV", "Building NomNom: the how", 4, [
    ["Agent = LLM + harness", "the harness is ordinary code; the LLM is the only intelligent part"],
    ["Split when (parallel benefit) >> (communication cost)", "don't split just because you can"],
    ["The pattern choice, not the agents, is the design decision", "same toolkit, different orchestration"],
    ["Agent failures are silent: force them to be loud", "explicit status, hard bounds, observability"],
    ["Stateless agents = reproducibility", "the same instinct as fixing your random seed"],
  ]);

  group(9.2, 3.63, "F2F7FC", "SECTION V", "Production reality", 9, [
    ["The results", "near-zero crashes over 10,000+ calls; 81% on an independent eval; 4x cheaper, 60s \u2192 18s"],
    ["Evaluation is non-negotiable; health responsibility is day-1 work", "and agent traces make decisions explainable"],
  ]);

  s.addShape(pres.ShapeType.roundRect, {
    x: 0.5, y: 6.65, w: 12.33, h: 0.75, rectRadius: 0.08,
    fill: { color: C.darkestBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "One stateless function, wrapped in the right architecture, became a health assistant.  ", options: { bold: true, color: C.gold } },
      { text: "That wrapping: the harness: is the skill. And it's learnable.", options: { color: C.white } },
    ],
    { x: 0.75, y: 6.65, w: 11.85, h: 0.75, fontFace: "Arial", fontSize: 12.5,
      margin: 0, valign: "middle", align: "center" }
  );

  s.addNotes(
    "SLIDE 32 - Key Takeaways, structured by section (~1-1.5 min).\n" +
    "- Walk the columns in talk order. Section II: the gap, the market, learn systematically.\n" +
    "- Sections III-IV (the core, center column): harness; the decision rule; pattern > agents; silent failures forced loud; stateless = reproducibility.\n" +
    "- Section V: the results read with weight; evaluation non-negotiable; health responsibility day-1.\n" +
    "- Close on the dark strip: the harness is the skill, and it's learnable: full-circle to Learning Sources.\n" +
    "- Bridge: 'Now I want to hear from you.'"
  );
}

// ============================================================
// SLIDE 33 — DIVIDER: Section VII  [auto-generated signpost]
// ============================================================
{
  const s = roadmapSlide(6, "Section VII \u00b7 Q&A", "Where We Are");
  s.addNotes(
    "SLIDE 33 - Divider (5 seconds).\n" +
    "- Signpost: 'Now I want to hear from you.' Then advance."
  );
}

// ============================================================
// SLIDE 34 — Q&A  [CONFIRMED: pending]
// ============================================================
{
  const s = contentSlide("Section VII · Q&A", "Questions & Discussion");

  // Clean centered Q&A (prompt cards removed 2026-08-19)
  s.addImage({ path: "/home/claude/nomnom/NomNom-icon.png", x: 5.79, y: 2.0, w: 1.75, h: 1.75 });
  s.addText("Questions?", {
    x: 0.5, y: 4.0, w: 12.33, h: 0.85, fontFace: "Cambria", fontSize: 44,
    bold: true, color: C.darkestBlue, margin: 0, align: "center",
  });
  s.addText(
    [
      { text: "Thank you.   ", options: { bold: true, color: C.darkestBlue, fontSize: 15 } },
      { text: "Slides, learning resources, and the NomNom architecture: happy to share after the talk.", options: { color: C.gray, fontSize: 12, italic: true } },
    ],
    { x: 0.5, y: 5.15, w: 12.33, h: 0.45, fontFace: "Arial", margin: 0, align: "center" }
  );

  // Contact card
  s.addShape(pres.ShapeType.roundRect, {
    x: 3.9, y: 5.85, w: 5.53, h: 1.15, rectRadius: 0.1,
    fill: { color: C.paleBlue }, line: { type: "none" },
  });
  s.addText(
    [
      { text: "Yiyao Hu", options: { fontSize: 13, bold: true, color: C.darkestBlue, breakLine: true } },
      { text: "Email:  ", options: { fontSize: 11, bold: true, color: C.darkestBlue } },
      { text: "ionahu08@gmail.com", options: {
          fontSize: 11, color: C.uclaBlue,
          hyperlink: { url: "mailto:ionahu08@gmail.com" }, breakLine: true } },
      { text: "LinkedIn:  ", options: { fontSize: 11, bold: true, color: C.darkestBlue } },
      { text: "linkedin.com/in/yiyao-hu", options: {
          fontSize: 11, color: C.uclaBlue,
          hyperlink: { url: "https://www.linkedin.com/in/yiyao-hu/" } } },
    ],
    { x: 4.15, y: 5.85, w: 5.03, h: 1.15, fontFace: "Arial", margin: 0,
      valign: "middle", align: "center", paraSpaceAfter: 3 }
  );

  s.addNotes(
    "SLIDE 34 - Q&A (2-3 min).\n" +
    "- Open the floor. If the room is quiet, verbal prompts (cards removed from slide): architecture (scaling? more domains? why not one big model?), harnessing (specialist fails? hallucinations? cascades?), food images & CGM (photo-to-CGM join? image quality?), career (skills outside health? what to learn next?).\n" +
    "- Q&A backup numbers live in slide 30's notes (accuracy, cost, latency, portions/CGM).\n" +
    "- Close with thanks; offer to share slides + learning resources."
  );
}

pres.writeFile({ fileName: "/home/claude/nomnom/NomNom_UCLA_Biostat.pptx" }).then(() => {
  console.log("Deck written.");
});
