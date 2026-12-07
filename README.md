# GradeTrack

GradeTrack is a browser-based academic workbook for tracking weighted course grades and quarter and cumulative GPAs. It replaces spreadsheet formulas with a single record that updates as you enter grades, plan quarters, and record official results.

[Open GradeTrack](https://seanl024.github.io/final-project/) · [Illustrated guide](https://seanl024.github.io/final-project/docs/) · [Source repository](https://github.com/SeanL024/final-project)

The Pages links are the intended publication URLs.

## Run locally

From the repository root, serve the static files with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). No build or dependencies are needed. The local server serves files only. GradeTrack runs in the browser.

## Usage

1. Select **Load demo data** on an empty workbook to explore fictional records, or choose **+ Add quarter** to start your own.
2. Select a quarter and choose **+ Add course**. Expand the course card to edit units, status, and grades. For a historical course, select **Completed** and enter its **Official letter grade**. Expand **Detailed grade calculator (optional)** if you also want to keep its category scores or thresholds.
3. Add grading categories with aggregate earned points, maximum points, and weights totaling 100%. Try entering 100/100 at 30%, 70/70 at 30%, 26/31 at 20%, and 86.25/100 at 20%. The calculator displays **94.02%** before extra credit.
4. Leave earned points blank for pending categories. With the first three scores above, the current grade is **95.97%**, earned weighted points are **76.77**, and the maximum achievable grade is **96.77%**. Enter zero only for a scored zero.
5. Use **Letter grade thresholds** to match a course policy. For an **In progress** course, enter a **Projected letter grade** or let the calculator supply one once all categories have scores and a valid configuration.
6. For a **Planned** course, enter a hypothetical **Planned letter grade**. Open **Cumulative** to compare your graded, projected, and planned GPAs. In **Settings**, customize the GPA scale, export or import JSON backups, reload the demo, or reset records.

## Screenshots

All screenshots use GradeTrack’s fictional demo records.

**Cumulative overview in light mode**

![Graded GPA of 3.663, projected GPA of 3.727, and planned GPA of 3.722, with units shown for each](docs/images/cumulative.png)

**Fall 2025 quarter in dark mode**

![Fall 2025 quarter showing two-decimal GPAs, 11 total units, and three course cards](docs/images/quarter.png)

**Detailed course calculator in light mode**

![Intro to Data Analysis with a final grade of 94.02% and four weighted categories](docs/images/course-calculator.png)

## How calculations work

GPA is the sum of units multiplied by grade points divided by grade-bearing units. A 4-unit A and a 1-unit F yield a cumulative GPA of 3.200 over five graded units. Graded GPA uses completed courses with an eligible letter grade. Projected GPA adds in-progress courses with an explicit projection or a valid calculated final letter. Planned GPA adds planned courses with an explicitly entered hypothetical letter. Each summary reports the units used in its calculation. Cumulative GPA displays truncate to three decimal places. Quarterly GPAs display two decimal places. GPA calculations use full precision. Quarter total units describe tracked coursework. See [Grading Policies and References](docs/index.html#grading-policies-and-references) for UC San Diego sources and scope.

Current grade divides the weighted points earned by the graded weights. The achievable grade adds full credit for pending categories and any extra credit. Extra credit is entered in percentage points and may take the result above 100%. Letters use the underlying percentage before display rounding.

## Data and privacy

GradeTrack saves academic records and the GPA scale in browser localStorage. Storage is specific to the browser profile and site origin. Export JSON before clearing site data or moving to a different browser or host. Keep backups with personal academic records out of version control.

## Tests

Use Node.js 22 or newer.

```sh
node --test
```

## GitHub Pages and submission

The application is at the repository root and the guide is under `docs/`. The `.nojekyll` file makes Pages serve the files directly. After approving publication, push the commits to the public repository and configure **Settings → Pages → Deploy from a branch → main → / (root)**. Verify the app and guide links above before submitting [submission.txt](submission.txt) on Gradescope. Keep the published app available until final grades are submitted.
