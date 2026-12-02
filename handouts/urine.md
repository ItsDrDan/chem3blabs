# Urinalysis (simulated urine): instructor handout

Virtual lab: `labs/urine/` · Draft lab from the CHEM 3B Laboratory Manual · Not yet run in a teaching lab

## 1. Purpose
Students read a urine test strip at each pad's own read time. They confirm the strip with tests they already know: Benedict's, sulfosalicylic acid, silver nitrate and specific gravity. Then they match four samples to four fictional patients. All "urine" is simulated urine made by the stockroom. The page says so on the first screen.

## 2. What the student does (stations)
1. **Before you start.** Three safety and waste checks: simulated urine only, AgNO₃/HNO₃ handling and waste, used strips.
2. **A. Test strips (A.1–A.6).** For each sample (W, X, Y, Z) the student:
   - takes a strip;
   - holds a button to dip it (the hold time is the dip time);
   - blots it;
   - starts a live timer with a seconds dial (one fixed speed, 4 times real time: 1 minute in 15 s; the pads' 30–60 s read windows need a slower clock than the other labs' waits);
   - taps **Read** for each of 7 pads when they choose, then picks the closest block on the bottle chart.
   A.2 asks for each pad's read time from the chart.
3. **B.1–B.3 Confirmations.** There are 15 tubes: 5 rows (W, X, Y, Z, water) × 3 tests (Benedict's, sulfosalicylic acid with a line card, silver nitrate). For each tube the student does the bench steps, writes an observation and calls the result.
4. **B.4–B.5 Specific gravity.** The student weighs 10.00 mL of water and each sample on an analytical balance (Tare (zero), doors, Record). They calculate specific gravity, then compare it with the strip value (difference of 0.003 or more).
5. **C. The patients.** C.1: match each sample to a patient and explain the result, plus a written evidence answer. C.2: interpret Patient 5 from the provided readings (labeled "not real measurements").
6. **Metabolism (COR objective 5).** Five choice items: ketogenesis, the renal threshold, insulin with glycolysis and gluconeogenesis, the urea cycle, and heme → urobilinogen.
7. **Clean-up.** Eight waste items.
8. **Questions.** Q.1–Q.7 written or choice; Q.8 (Rosa) is optional and does not block progress.
9. **Lab detective.** Shows what each letter really was, careful results compared with the student's, and the slips recorded.
10. **Report.** Two PDFs.

## 3. Skills practiced and how each is judged
- **Reading a strip at the right time.** The block the student picks must match what *their* pad showed at the moment they tapped Read. Early and late reads are not flagged on screen. They appear in the report notes and in Lab detective.
- **Strip handling.** Covers using a new strip each time, closing the bottle, a 1-second dip and holding the strip level. Mistakes change the pad colors and go into the notes.
- **Tube tests.** The written observation is checked only for what to look at. The call must match the student's own tube, using the 3-try rule.
- **Weighing.** The recorded mass must match the balance display. A missed tare or a filling error stays in the data. The specific gravity is checked against the student's own masses.
- **Interpretation.** Patient matching, the metabolism items and the questions use the 3-try rule. A shown answer is marked "(shown)".

## 4. Data the sim produces
**There is no class data yet.** Every value below is modeled from the draft's NOTES.
- **Strip (careful):**

  | Patient | Glucose | Ketones | pH | Specific gravity | Protein |
  |---|---|---|---|---|---|
  | 1 | negative | negative | 6.0 | 1.010 | negative |
  | 2 | 1000 mg/dL | negative | 6.0 | 1.010 | negative |
  | 3 | ≥ 2000 mg/dL | Large (80) | 5.5 | 1.020 | negative |
  | 4 | negative | negative | 6.5 | 1.010 | 300 mg/dL |

  Blood is negative and urobilinogen reads 0.2 for every sample.
- **Benedict's after 5 min:** Patient 1 and Patient 4 stay clear blue; Patient 2 turns yellow; Patient 3 turns brick red.
- **Sulfosalicylic acid at 2 min:** Patient 4 reads 3+ to 4+; all others read 0.
- **Silver nitrate:** every sample gives a white cloud; the water tube stays clear.
- **Mass of 10.00 mL:**

  | Liquid | Mass (g) | Specific gravity |
  |---|---|---|
  | Water | about 9.978 | 1.000 |
  | Patient 1 | about 10.070 | about 1.009 |
  | Patient 2 | about 10.120 | about 1.014 |
  | Patient 3 | about 10.260 | about 1.028 |
  | Patient 4 | about 10.084 | about 1.011 |

  The two glucose samples sit above their strip values (B.5): Patient 2 by about +0.004 (1% glucose) and Patient 3 by about +0.008 (2% glucose); glucose adds about 0.004 per 1% to the measured value but nothing to the strip, which reads ions only. Patients 1 and 4 agree with the strip within 0.002.
- **Sloppy technique:**
  - Reading early gives low blocks; for example, glucose read at 8 s shows about 1000 instead of ≥ 2000.
  - Reading much later than read time + 30 s drifts high; a negative glucose pad reads 100 by about 2 min.
  - A dip over 3 s raises the protein reading. A strip held upright lowers pH by one block. A reused strip keeps the old colors.
  - Benedict's heated 2 min gives orange instead of brick red. An unmixed Benedict's tube reads one color lower. An unmixed sulfosalicylic acid tube, or one read early, reads 1+ to 2+.
  - Skipping HNO₃ gives a cream-white cloud.
  - Filling the pipette by eye from above shifts specific gravity by about 0.002–0.004. Skipping the tare puts the beaker's mass into every reading.

## 5. Questions and answers (method, not a fixed key)
- **Pads and tubes:** the right answer is whatever the student's own pad or tube showed.
- **Specific gravity:** sample mass ÷ water mass from the student's own numbers, reported to 3 decimal places (±0.0005).
- **B.5:** measured − strip, rounded to 0.001, compared with 0.003.
- **C.1:** the letter key is random for each student; Lab detective shows it.
- **Written answers:** students see sample answers only after writing their own (25+ words or all the ideas named). The report marks it if they viewed one.

## 6. How to use it as a make-up
Send the student a signed make-up link, `labs/urine/#makeup=…`, made with your private link maker. Without a link, every station opens for practice, but the report PDFs stay locked. Students upload both PDFs (Data; Questions) to Canvas.

## 7. Time
About 75–100 minutes:
- Part A: about 5–10 min.
- Part B: about 25 min.
- B.4: about 15 min.
- Part C, metabolism and questions: about 30 min.

## 8. Known limits
- Strip colors, read times and chart blocks are typical Multistix-type values, not one brand's exact chart.
- Urobilinogen is taught only from the provided Patient 5 data, as in the draft.
- Only weighing is offered for B.4 (no refractometer).
- The bilirubin, nitrite and leukocyte pads are drawn but not read.
- Modeled values are not class data.

## 9. License
CHEM 3B Virtual Lab Hub © 2026 Daniel Kwasniewski, Fresno City College · procedures from the CHEM 3B Laboratory Manual by Alexandra Aloia and Daniel Kwasniewski · CC BY 4.0
