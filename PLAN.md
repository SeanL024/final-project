# GradeTrack implementation plan

1. Establish the static app shell and workbook navigation.
2. Add editable quarters, ordering, and course records.
3. Calculate weighted grades and incomplete-course metrics.
4. Add unit-weighted quarter and cumulative summaries.
5. Add grading policies, status rules, and manual grades.
6. Persist records, validate backups, and add fictional demo data.
7. Refine responsive layout, accessibility, and themes.
8. Add automated tests, illustrated usage, and GitHub Pages configuration.

Verify each milestone before committing it. Keep deployment local until approved.

## Interpretation

- Total quarter units count all listed courses. GPA denominators count eligible graded courses only.
- A complete, valid calculator result can supply a projected letter. Incomplete coursework needs an explicit projected letter to contribute to GPA.
- Current grade normalizes graded contributions without extra credit. Extra credit is added to final grades and maximum achievable grades.
- Weights must total 100% (within floating-point tolerance) for overall metrics. A blank earned score is pending and a numeric zero is graded.
- An empty GPA displays as unavailable. The default A+ is 4.0 and settings permit deliberate scale changes.
- The intended Pages URLs follow the existing origin. Deployment and public-repository verification require authorization.
