# Brief: build CHEM 3B virtual labs

You are building interactive virtual-lab simulations for Dr. Dan Kwasniewski's CHEM 3B course (Fresno City College; intro organic and
biochemistry, mostly health-science majors). Repo: `/Users/dan/Desktop/Study Games/github/chem3blabs` (local git, not pushed).

## Read first
1. **The pilot lab** `labs/e03/index.html` (Exp 3 Hydrocarbons). Copy its structure exactly: header comment with the physical models,
   `Lab.start({...})` config, stations, `Bench.grid` for sample × test tables, `Bench.choiceTable` for report-sheet tables, `Bench.waste`
   for clean-up, `Lab.discHTML` written questions, report `data()`/`calc()`, `window.selfTest`, `window.autoPlay`.
2. `shared/bench.js` (test tubes, baths, bottles, scene `extra`, grid, choiceTable, waste) and `shared/lab.js` (calc boxes with the
   3-try rule incl. choice boxes, balance, readScale for burets/cylinders/thermometers, fillMark, hold, report station).
3. Your experiment's source in `../chem3b-lab-manual/source/src/` (`expNN.js`, `workshop_*.js`): Goals, Introduction, Hazards,
   Waste, Procedure steps, Pre-Lab, Report Sheet tables and Questions. The PDFs are in `../chem3b-lab-manual/pdf/experiments/`.
   Figures: `../chem3b-lab-manual/source/fig/*.png` and `fig/mol/*.svg`; structure SVGs already copied to `img/mol/`.
   Need a new structure? `cd ../textbook && ~/.local/node/bin/node tools/draw.js struct "<SMILES>" skeletal` prints an SVG;
   save it as `img/mol/<name>.svg` (do not edit existing shared images other labs use).
4. For a quantitative lab, also look at a CHEM 3A lab that uses the same instrument, e.g. `../chem3alabs/labs/12b/` (buret titration),
   `../chem3alabs/labs/5a/` (balance, heating), `../chem3alabs/labs/6a/` (model kit).

## Rules (Dr. Dan's standing preferences)
- Follow the manual: same parts (A, B, …), step numbers, report-sheet tables and Questions and Problems. Station titles use the part letters.
- **The student's own data**: they run each test, watch the tube, write the observation in their own words (checked only for what to look at,
  never for exact words), and call the result from what *their* tube shows. Model the realistic mistakes the manual warns about
  (not shaking, too little heating time, wrong order, dry litmus, …) so that the tube responds to how it was done; `want()` follows what they did.
- Every checked answer uses the 3-try rule (Show answer opens after 3 tries, marked SA in the report). Hints (💡) everywhere, and feedback
  for right answers too (`why` in grids: why the result means what it means). Wrong choices get a specific reason where you can.
- Few buttons on screen; short directions. Phones: controls near the picture; nothing wider than 375 px except scrollable tables.
- Safety and waste exactly as the manual. Waste uses Dr. Dan's four containers (Bench.waste explains them): **halogenated** = organic halides
  and Br₂/I₂ solutions only; **non-halogenated organic** = any tube with organic compounds (even with acid or metal ions); **aqueous** =
  dissolved chemicals in water with no organics (soluble metals included); **solid**; plus trash for paper/litmus. Odors: breath of fresh air
  first, then waft. Instructor checks are "instructor check" (simulate them as a shown confirmation).
- Numbers: regular notation unless sig figs need scientific or the value is ≥10⁵ or <10⁻³. Use the manual's own numbers (concentrations,
  drops, temperatures, times).
- Branding: `source: 'CHEM 3B Laboratory Manual'`, `code: 'Exp N'` (workshops: `code: 'Workshop'`), `key: 'chem3b.<id>.v1'`,
  sources text credits "CHEM 3B Laboratory Manual by Alexandra Aloia and Daniel Kwasniewski (CC BY 4.0)". No other names.
- Link the toolkit exactly like the pilot (`lab.css?v=1`, `art.js?v=2`, `lab.js?v=1`, `bench.js?v=1`, the tour script tag).
- **Do not edit anything in `shared/`, `index.html`, `faculty.html`, or other labs' folders.** Another builder is working in parallel.
  If you need a shared feature, write it inside your lab and mention it in your final report as a candidate for `shared/`.
- Never copy text from outside sources; write it from the manual and your own chemistry. Check the chemistry carefully
  (colors, products, which tests are positive). If the manual looks wrong, follow it but list the issue in your report.
- Pre-lab safety: start each lab with a short "Before you start" safety/waste check (3 choice items from the manual's hazards and pre-lab).
- No git commits, no pushing. Do not open files in Word.

## Done means
- `labs/<id>/index.html` exists for each of your labs, with `selfTest()` returning `'OK'` (test the pure physics/chemistry functions and
  that every choice box's `want()` is among its choices) and `autoPlay()` that completes every station through the page's own controls.
- From `/Users/dan/Desktop/Study Games/github`: `~/.local/node/bin/node chem3blabs/tools/check.js <ids>` prints ✓ for each of your labs
  (selfTest, no console errors, axe WCAG AA clean, no 375 px overflow, autoPlay finishes, report not empty).
- Look at your own pictures: render a few scenes to PNG with Playwright (`page.screenshot`) and view them with the Read tool; fix anything
  that looks wrong or empty (colorless liquids still need to be visible; labels must not overlap).
- Final report (short): what each lab covers (stations), what physics/mistakes are modeled, anything in the manual you could not
  simulate and how you handled it, manual issues found, shared-toolkit suggestions.
