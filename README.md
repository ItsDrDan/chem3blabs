# FCC CHEM 3B Virtual Lab Hub

Interactive simulations of the experiments and workshops in the *CHEM 3B Laboratory Manual: Introductory Organic and Biological Chemistry*
by Alexandra Aloia and Daniel Kwasniewski (CC BY 4.0, https://github.com/ItsDrDan/chem3b-lab-manual).
Students run each test themselves, write their own observations, call the results (checked, answers only after three tries),
identify their unknowns, sort their waste, answer the manual's questions, and print two PDFs that follow the manual's Report Sheet.

- Hub: `index.html`; instructor guide: `faculty.html`
- Shared toolkit (from the CHEM 3A hub): `shared/lab.css`, `shared/lab.js`, `shared/art.js`, `shared/frame.js`
- CHEM 3B test-tube bench: `shared/bench.js` (test tubes, water baths, dropper bottles, the samples × tests station,
  report-sheet choice tables, and waste sorting with the manual's four containers)
- Shared lab parts: `shared/modelkit.js` (virtual model kit, `Kit`: e01, e02, wchir), `shared/labkit.js` (`LabKit`: step runner, pH paper, TLC engine with ruler: e09, e10, e11), `shared/buret.js` (`Buret`: 25-mL buret physics and picture: e14)
- Labs: `labs/<id>/index.html` (e01–e15; draft extra labs soap, digest, urine; workshops wcarb, wchir). Folder ids never change, because Canvas and the textbook link to them. They are **not** the experiment numbers: the current manual renumbered the labs (table in `faculty.html`, "Lab numbers and labels"). The number a student sees is `code:` in `Lab.start`.
- Stations titled "Extra: …" are not in the current manual. Written questions (`QW`) are saved by position, so a changed question gets a new position. Each has `selfTest()` and `autoPlay()` in the console; `?reset=1` starts over.
- Structures: `img/mol/` (from the lab manual's figures)
- Instructor handouts: `handouts/<id>.md` (CC BY 4.0), built into `handouts/index.html` by `node tools/build-handouts.js`.
- Accessibility statement: `accessibility.html`.
- Checks: `~/.local/node/bin/node chem3blabs/tools/check.js [ids]` from the github folder (selfTest, axe, phone width, autoPlay). `autoPlay()` runs only on localhost (127.0.0.1); a report it fills says so.
- After changing a `shared/` file, raise its `?v=` number on every page that loads it.

Created by Dr. Dan Kwasniewski, Fresno City College. Free for instructors and students to use. Virtual labs are make-ups and practice; they do not replace the hands-on experiments the course outline requires.

## License

Text, questions, feedback and pictures: CC BY 4.0. Code: MIT. See [LICENSE](LICENSE) and [credits.html](credits.html).
Credit it as "CHEM 3B Virtual Lab Hub" by Daniel Kwasniewski (Dr. Dan), Fresno City College, CC BY 4.0, and say what you changed.
The Fresno City College name, ram logo and colors (`img/brand/`, `shared/fcc.css`) are not covered and belong to Fresno City College.
Written with AI assistance; reviewed by the authors.

## Adapting this hub (other colleges)

1. Fork or download the repository. It is plain HTML, CSS and JavaScript with no build step.
2. Remove the Fresno City College marks: `img/brand/`, the FCC strip in `shared/lab.js` `chrome()`, `index.html`, `faculty.html`, `credits.html`, and the colors in `shared/fcc.css`.
3. Make-up lock: set `MAKEUP_REQUIRED = false` in `shared/lab.js` (reports open for everyone), or put your own public key in `MAKEUP_PUB` and sign links with your own private key. Dr. Dan's private key is never in this repository.
4. Report collection: deploy `tools/collect-reports.gs` as a Google Apps Script web app with your school account, and put its `/exec` URL in `TO_ALLOW` in `shared/lab.js`. Links with `?to=<that URL>` then show "Send a copy to my instructor".
5. Stats: `shared/track.js` sends only from `itsdrdan.github.io`, so your copy sends nothing. To collect your own, change `HOME_HOST` and `ENDPOINT` there.
6. Keep the CC BY credit for the hub and for the CHEM 3B Laboratory Manual, and say what you changed.
