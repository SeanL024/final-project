Final Project
=============

**Due**: Wednesday, December 9 (Late Deadline: Thursday, December 10)

We have spent this quarter learning the most-used "tools of the trade" in data
science: things like the *shell*, *git*, *DVC*, etc. Sometimes, however, the
most *useful* tools are the ones you make for yourself.

In this final project, you will build a tool that solves a problem in your life
(as a data scientist, student, or otherwise). The hope is that you will find
the tool useful beyond this project, and will continue to use and improve it in
the future. For that reason, the project is fairly open-ended, and will only
need to meet the requirements below.

To build the tool, it's recommended that you use your AI coding agent of
choice. In fact, one of the strongest applications of AI is in building the
simple-but-niche tools that previously would have gone unbuilt due to lack of
time.

The Three Options
-----------------

Your tool can be any one of the following:

1. **A Python command-line app.**
2. **A web app.**
3. **An agentic development environment (ADE).**
    - This one is a bit more challenging than the other two.

See Lecture 18 for more on each option.

Example Ideas
-------------

Here are some ideas to give you a sense for the kind of tools you could build
for this project. While you *can* take one of the ideas below for your own
project, I recommend that you be creative and come up with a project idea that
solves specific problem you have in your own life. If you do use one of the
ideas below, you should go beyond the idea and customize it to your own needs.

**Command-line apps:**

- **new-quarter**: archives the directories for last quarter's classes and
  creates new ones for this quarter.
- **hw-status**: scans your homework folders for TODO files and summarizes what
  is left to do for each assignment.

**Web apps:**

- **quarter-planner**: drag courses into quarters until graduation, checking
  prerequisites and major requirements as you go.
- **grade-what-if**: sliders for your remaining assignments and exams that show
  your final course grade as you move them.

**Agentic development environments:**

- A terminal-based environment that runs several coding agents side by side,
  each in its own git worktree, and shows what each one is doing.

Requirements
------------

### For every project

To get full credit, your project should:

- Solve a non-trivial problem. No idea is too big or too small -- as long as
  it's something you find useful. However, the problem shouldn't be *trivial*.
  For example, your tool can't simply print the current time and still earn
  full credit. As long as you are attempting to create a genuinely useful tool,
  you should be in good shape. If you are unsure whether your idea is
  sufficiently non-trivial, feel free to ask on Campuswire or during office
  hours.
- Have its source code in a public GitHub repository. Your repository should
  have an organic commit history (it should not just be a single commit with
  the final code).
    - It's OK to have an agent write your code, and for it to make the commits.
      We just want to see an organic commit history to ensure that you're using
      version control appropriately.
- Have a GitHub Pages page that describes what you built. The page should say:
    - what the tool is, and what problem it solves;
    - how to use it, with examples (and screenshots, if your tool has a
      graphical interface);
    - a link to the GitHub repository (and, for a web app, a link to the app).

  The page can live in the same repository as your code (for example, built
  from a `docs/` folder). A README rendered by GitHub Pages is fine, as long as
  it covers the points above.

### Option 1: Command-line apps

A command-line app should also:

- Be written as a Python command-line tool.
- Be managed with `uv`, and should be installable with `uv add
  "git+https://github.com/<your-username>/<your-repo>.git"`
- Be documented with a `README.md` of the following format, with the sections
  surrounded by `< >` replaced with your content.

```
# <Project Name>

<A short description of the tool and what problem it solves. Two or three
sentences should be enough.>

## Usage

<Instructions for how to use the tool. Give example commands, and explain what
they do.>

```

### Option 2: Web apps

A web app should also:

- Be deployed somewhere I can reach it whenever I go to grade it. It must stay
  up until final grades are submitted. A web app that runs entirely in the
  browser can be hosted on GitHub Pages itself.
- If your app requires logging in, you must give me a username and password
  that works (see [What to Submit](#what-to-submit)).

Your web app can be written in any language and use any framework.

### Option 3: Agentic development environments

An agentic development environment doesn't need to be deployed or installable
by me -- it probably only runs on your machine, and that's fine. Instead, your
GitHub Pages page is what I'll grade, so it should describe in detail what you
built: what the environment looks like, what tools it brings together, how you
work in it, and how the agents fit in. Include screenshots.

Your ADE can be written in any language.

### Tools

While you may of course use any of the tools we discussed in class (e.g.,
pytest and mypy), they are not *required* for this project. You can also use
any tool *not* discussed in class.

What to Submit
--------------

You will submit a single plain-text file named `submission.txt` on Gradescope.
It should look like this, with each `< >` replaced:

```
option: <cli, web, or ade>
repo: https://github.com/<your-username>/<your-repo>
page: <the URL of your GitHub Pages page>
```

If you built a web app, add a line with its URL:

```
app: <the URL of your web app>
```

If your web app requires logging in, also add:

```
username: <a username I can log in with>
password: <its password>
```

For example, here is the `submission.txt` for a web app that requires logging
in:

```
option: web
repo: https://github.com/tritonstudent/grade-what-if
page: https://tritonstudent.github.io/grade-what-if
app: https://grade-what-if.onrender.com
username: grader
password: correct-horse-battery-staple
```

Grading
-------

Your project will be both manually and automatically graded. The autograder will
check that your submission is formatted correctly, that your GitHub repository
is public, and that your GitHub Pages page (and, for a web app, the app) can be
reached. For a command-line app, it will also try to install the tool with `uv`.
The manual grading will check that the tool meets the above requirements and
that it solves a non-trivial problem.
