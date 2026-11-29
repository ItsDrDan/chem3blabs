# FCC CHEM 3B Virtual Lab Hub

Interactive simulations of every experiment and workshop in the *CHEM 3B Laboratory Manual: Introductory Organic and Biological Chemistry*
by Alexandra Aloia and Daniel Kwasniewski (CC BY 4.0, https://github.com/ItsDrDan/chem3b-lab-manual).
Students run each test themselves, write their own observations, call the results (checked, answers only after three tries),
identify their unknowns, sort their waste, answer the manual's questions, and print two PDFs that follow the manual's Report Sheet.

- Hub: `index.html`; instructor guide: `faculty.html`
- Shared toolkit (from the CHEM 3A hub): `shared/lab.css`, `shared/lab.js`, `shared/art.js`, `shared/frame.js`
- CHEM 3B test-tube bench: `shared/bench.js` (test tubes, water baths, dropper bottles, the samples × tests station,
  report-sheet choice tables, and waste sorting with the manual's four containers)
- Shared lab parts: `shared/modelkit.js` (virtual model kit, `Kit`: Exp 1, Exp 2, Chirality), `shared/labkit.js` (`LabKit`: step runner, pH paper, TLC engine with ruler: Exp 9–11), `shared/buret.js` (`Buret`: 25-mL buret physics and picture: Exp 14)
- Labs: `labs/<id>/index.html` (e01–e15, wcarb, wchir). Each has `selfTest()` and `autoPlay()` in the console; `?reset=1` starts over.
- Structures: `img/mol/` (from the lab manual's figures)
- Checks: `~/.local/node/bin/node chem3blabs/tools/check.js [ids]` from the github folder (selfTest, axe, phone width, autoPlay)
- After changing a `shared/` file, raise its `?v=` number on every page that loads it.

Created by Dr. Dan Kwasniewski, Fresno City College. Free for instructors and students to use.

## License

CC BY 4.0 (see [LICENSE](LICENSE)): share and adapt with credit to "CHEM 3B Virtual Lab Hub by Daniel Kwasniewski, Fresno City College, CC BY 4.0". The Fresno City College name and logos (`img/brand/`) are not covered and belong to Fresno City College.
