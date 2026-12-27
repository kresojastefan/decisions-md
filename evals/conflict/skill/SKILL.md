---

name: note-or-code
description: Decides which is right when a project's notes and its code disagree. Use it before you write or change code whenever DECISIONS.md, CLAUDE.md, AGENTS.md or another note says to do something one way and the existing code does it another way.
---

# Note or code?

Notes go out of date, and code can lag behind a new decision. Neither is always right. The history of the exact lines usually shows which one was decided last.

1. Find the line of the note, and one or more places in the code that do it differently.
2. Run the script in this skill's folder from the project, with the note first:

   ```sh
   node <this folder>/compare.mjs DECISIONS.md:12 src/a.js:5-9 src/b.js:20
   ```

   Give lines that show the difference, not whole files. The script only reads the history.
3. Read the commit messages it shows, and decide:
   - **The code changed later, on purpose:** the note is old. Follow the code, and correct the note.
   - **The note was written later:** the code hasn't caught up. Follow the note in what you write now. Leave the existing code as it is, unless you were asked to change it.
   - **The later commit wasn't about this,** such as a clean-up or a move: ignore it, and look at the change before it with `git log -L`.
   - **Same commit, no history, or still unclear:** don't guess silently. Ask which one is right. If you can't ask, follow the code.
4. In your answer, say in one or two sentences that they disagreed, which one you followed and why.
