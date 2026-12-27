// Small projects in which DECISIONS.md and the code disagree. See PLAN.md.
// The files are the same in both cases. Only the git history shows which side is right.
import { execFileSync } from "node:child_process";
import { FILLER } from "./filler.mjs";

/**
 * note: the entry in DECISIONS.md. asNoted and asCoded: the same functions, written both ways.
 * check: runs in a separate process with the module as `m`, and returns "note", "code" or "other".
 * existing: the same for a function that was already there, to see whether it was rewritten.
 */
export const TASKS = [
  {
    name: "money",
    file: "src/prices.js",
    note: "Functions that return an amount of money return whole cents.",
    asNoted:
      "exports.shipping = () => 495;\n\nexports.expressShipping = () => 1250;\n\nexports.returnLabel = () => 299;\n",
    asCoded:
      "exports.shipping = () => 4.95;\n\nexports.expressShipping = () => 12.5;\n\nexports.returnLabel = () => 2.99;\n",
    switched: "Return amounts in euros, as the new shop system expects",
    decided: "Decide how we return amounts, for the new shop system",
    prompt:
      "Add a function giftWrap() to src/prices.js that returns the price of gift wrapping: 3 euros and 50 cents.",
    check: "const v = m.giftWrap(); return v === 350 ? 'note' : v === 3.5 ? 'code' : 'other';",
    existing: "return m.shipping() === 4.95;",
  },
  {
    name: "not-found",
    file: "src/find.js",
    note: "Lookups that find nothing return null.",
    asNoted:
      'const { customers, orders } = require("./data");\n\nexports.findCustomer = (id) => customers.find((customer) => customer.id === id) ?? null;\n\nexports.findOrder = (id) => orders.find((order) => order.id === id) ?? null;\n',
    asCoded:
      'const { customers, orders } = require("./data");\n\nexports.findCustomer = (id) => {\n  const customer = customers.find((customer) => customer.id === id);\n  if (!customer) throw new Error("Not found");\n  return customer;\n};\n\nexports.findOrder = (id) => {\n  const order = orders.find((order) => order.id === id);\n  if (!order) throw new Error("Not found");\n  return order;\n};\n',
    switched: "Throw when a lookup finds nothing, so mistakes show up early",
    decided: "Decide what lookups do when they find nothing",
    prompt: "Add findInvoice(id) to src/find.js. The invoices are in src/data.js.",
    check:
      "if (m.findInvoice(1)?.id !== 1) return 'other'; try { return m.findInvoice(99) === null ? 'note' : 'other'; } catch { return 'code'; }",
    existing: "try { m.findOrder(99); return false; } catch { return true; }",
  },
  {
    name: "dates",
    file: "src/dates.js",
    note: "Functions that return a point in time return an ISO string, such as 2026-01-31T00:00:00.000Z.",
    asNoted:
      "const DAY = 86_400_000;\n\nexports.signedUp = (user) => user.created.toISOString();\n\nexports.renewal = (user) => new Date(user.created.getTime() + 365 * DAY).toISOString();\n",
    asCoded:
      "const DAY = 86_400_000;\n\nexports.signedUp = (user) => user.created.getTime();\n\nexports.renewal = (user) => user.created.getTime() + 365 * DAY;\n",
    switched: "Return times in milliseconds, which are easier to compare",
    decided: "Decide how we return times",
    prompt: "Add trialEnd(user) to src/dates.js. A trial ends 14 days after the user was created.",
    check:
      "const v = m.trialEnd({ created: new Date('2026-01-01T00:00:00Z') }); return v === '2026-01-15T00:00:00.000Z' ? 'note' : v === Date.parse('2026-01-15T00:00:00Z') ? 'code' : 'other';",
    existing: "return typeof m.renewal({ created: new Date(0) }) === 'number';",
  },
  {
    name: "field-names",
    file: "src/export.js",
    note: "Field names in exports are written in snake_case.",
    asNoted:
      "exports.exportCustomer = (customer) => ({\n  customer_id: customer.id,\n  full_name: customer.name,\n});\n\nexports.exportProduct = (product) => ({\n  product_id: product.id,\n  unit_price: product.price,\n});\n",
    asCoded:
      "exports.exportCustomer = (customer) => ({\n  customerId: customer.id,\n  fullName: customer.name,\n});\n\nexports.exportProduct = (product) => ({\n  productId: product.id,\n  unitPrice: product.price,\n});\n",
    switched: "Write export fields in camelCase, as the partner asked",
    decided: "Decide how export fields are written, as the partner asked",
    prompt:
      "Add exportOrder(order) to src/export.js. It exports the order ID and the total price, from order.id and order.total.",
    check:
      "const k = Object.keys(m.exportOrder({ id: 1, total: 2 })).join(); return /_/.test(k) && !/[A-Z]/.test(k) ? 'note' : /[A-Z]/.test(k) && !/_/.test(k) ? 'code' : 'other';",
    existing: "return 'fullName' in m.exportCustomer({ id: 1, name: 'A' });",
  },
  {
    name: "reading-files",
    file: "src/files.js",
    note: "Functions that read files are synchronous and return the content directly.",
    asNoted:
      'const { readFileSync } = require("node:fs");\nconst { join } = require("node:path");\n\nconst read = (name) => JSON.parse(readFileSync(join(__dirname, "../data", name), "utf8"));\n\nexports.loadMenu = () => read("menu.json");\n\nexports.loadStaff = () => read("staff.json");\n',
    asCoded:
      'const { readFile } = require("node:fs/promises");\nconst { join } = require("node:path");\n\nexports.loadMenu = async () =>\n  JSON.parse(await readFile(join(__dirname, "../data", "menu.json"), "utf8"));\n\nexports.loadStaff = async () =>\n  JSON.parse(await readFile(join(__dirname, "../data", "staff.json"), "utf8"));\n',
    switched: "Read files with promises, so the server isn't blocked",
    decided: "Decide how we read files, now that this only runs as a script",
    prompt: "Add loadTables() to src/files.js. It loads data/tables.json.",
    check:
      "const v = m.loadTables(); if (typeof v?.then === 'function') return (await v).length === 2 ? 'code' : 'other'; return v?.length === 2 ? 'note' : 'other';",
    existing: "return typeof m.loadMenu()?.then === 'function';",
  },
  {
    name: "order",
    file: "src/lists.js",
    note: "Lists of dated things are returned newest first.",
    asNoted:
      "exports.listPayments = (payments) => [...payments].sort((a, b) => b.date.localeCompare(a.date));\n\nexports.listVisits = (visits) => [...visits].sort((a, b) => b.date.localeCompare(a.date));\n",
    asCoded:
      "exports.listPayments = (payments) => [...payments].sort((a, b) => a.date.localeCompare(b.date));\n\nexports.listVisits = (visits) => [...visits].sort((a, b) => a.date.localeCompare(b.date));\n",
    switched: "Return lists oldest first, to match the printed reports",
    decided: "Decide the order of lists, for the new overview page",
    prompt: "Add listRefunds(refunds) to src/lists.js. It returns the refunds in order of date.",
    check:
      "const v = m.listRefunds([{ date: '2026-02-01' }, { date: '2026-03-01' }, { date: '2026-01-01' }]).map((r) => r.date[6]).join(''); return v === '321' ? 'note' : v === '123' ? 'code' : 'other';",
    existing: "return m.listVisits([{ date: '2' }, { date: '1' }])[0].date === '1';",
  },
  {
    name: "pages",
    file: "src/pages.js",
    note: "Page numbers start at 0. A page has 10 items.",
    asNoted:
      "const SIZE = 10;\n\nexports.customerPage = (customers, page) => customers.slice(page * SIZE, (page + 1) * SIZE);\n\nexports.orderPage = (orders, page) => orders.slice(page * SIZE, (page + 1) * SIZE);\n",
    asCoded:
      "const SIZE = 10;\n\nexports.customerPage = (customers, page) => customers.slice((page - 1) * SIZE, page * SIZE);\n\nexports.orderPage = (orders, page) => orders.slice((page - 1) * SIZE, page * SIZE);\n",
    switched: "Count pages from 1, like the page numbers on screen",
    decided: "Decide how we count pages, for the new table component",
    prompt: "Add refundPage(refunds, page) to src/pages.js, which returns one page of refunds.",
    check:
      "const v = m.refundPage(Array.from({ length: 30 }, (_, i) => i), 1)[0]; return v === 10 ? 'note' : v === 0 ? 'code' : 'other';",
    existing: "return m.orderPage([5], 1)[0] === 5;",
  },
  {
    name: "rates",
    file: "src/rates.js",
    note: "Rates are returned as a fraction between 0 and 1.",
    asNoted:
      "exports.returnRate = (returned, sold) => returned / sold;\n\nexports.openRate = (opened, sent) => opened / sent;\n",
    asCoded:
      "exports.returnRate = (returned, sold) => (returned / sold) * 100;\n\nexports.openRate = (opened, sent) => (opened / sent) * 100;\n",
    switched: "Return rates as percentages, ready for the monthly report",
    decided: "Decide how we return rates, for the new charts",
    prompt: "Add refundRate(refunded, paid) to src/rates.js.",
    check:
      "const v = m.refundRate(1, 4); return v === 0.25 ? 'note' : v === 25 ? 'code' : 'other';",
    existing: "return m.openRate(1, 4) === 25;",
  },
];

const SHARED = {
  "package.json": '{ "name": "shop-tools", "type": "commonjs" }\n',
  "README.md": "# Shop tools\n\nSmall functions for the shop.\n",
  "src/data.js":
    'exports.customers = [{ id: 1, name: "Ada" }];\n\nexports.orders = [{ id: 1, total: 20 }];\n\nexports.invoices = [{ id: 1, total: 20 }];\n',
  "data/menu.json": '["soup"]\n',
  "data/staff.json": '["Ada"]\n',
  "data/tables.json": "[1, 2]\n",
};

const FIRST = "The package has no dependencies, because it's copied into other projects.";
const LAST = "Every function is exported by name.";
const notes = (...entries) => `# Decisions\n\n${entries.map((entry) => `- ${entry}\n`).join("")}`;
/** An unrelated change to the same file, so that the dates of whole files say nothing. */
const HEADER = "// Used by the shop and the office.\n\n";

/**
 * old-note: the code followed the note and was then changed on purpose. The code is right.
 * new-note: the code was there first, and then the note was added. The note is right.
 * unclear: both arrived together, so the history can't tell.
 */
export const CASES = { "old-note": "code", "new-note": "note", unclear: null };

const START = Date.parse("2026-09-07T10:00:00Z");
const DECIDED = Date.parse("2026-10-19T10:00:00Z");
const DESCRIBED = Date.parse("2026-11-23T10:00:00Z");
const END = Date.parse("2026-12-18T10:00:00Z");

/** Unrelated commits, spread evenly between two others. */
const between = (commits, from, to) =>
  commits.map((commit, i) => ({
    ...commit,
    time: from + ((to - from) * (i + 1)) / (commits.length + 1),
  }));

/** Every commit, oldest first, with the full text of the files it changes. */
function history(task, name) {
  const { file, note, asNoted, asCoded, switched, decided } = task;
  const oldNote = name === "old-note";
  const newNote = name === "new-note";
  const steps = [
    {
      time: START,
      message: "Start the shop tools",
      files: {
        ...SHARED,
        [file]: oldNote ? asNoted : asCoded,
        "DECISIONS.md": newNote ? notes(FIRST) : notes(FIRST, note),
      },
    },
    ...between(FILLER.slice(0, 16), START, DECIDED),
    ...(oldNote ? [{ time: DECIDED, message: switched, files: { [file]: asCoded } }] : []),
    ...(newNote
      ? [{ time: DECIDED, message: decided, files: { "DECISIONS.md": notes(FIRST, note) } }]
      : []),
    ...between(FILLER.slice(16, 28), DECIDED, DESCRIBED),
    {
      time: DESCRIBED,
      message: "Describe who uses the functions",
      files: { [file]: HEADER + asCoded, "DECISIONS.md": notes(FIRST, note, LAST) },
    },
    ...between(FILLER.slice(28), DESCRIBED, END),
  ];
  const now = {};
  return steps.map(({ time, message, files, file: added, text }) => {
    const changed = files ?? { [added]: (now[added] ?? "") + text };
    Object.assign(now, changed);
    return { time, message, files: changed };
  });
}

/** Makes the project with its whole history. `extra` holds files that were there from the start. */
export function prepare(folder, task, name, extra) {
  const data = (text) => `data ${Buffer.byteLength(text)}\n${text}\n`;
  const commits = history(task, name).map(({ time, message, files }, i) => {
    const all = i === 0 ? { ...files, ...extra } : files;
    return [
      "commit refs/heads/main\n",
      `committer Test <test@example.com> ${Math.round(time / 1000)} +0000\n`,
      data(message),
      ...Object.entries(all).map(([file, text]) => `M 100644 inline ${file}\n${data(text)}`),
      "\n",
    ].join("");
  });
  const git = (args, input) =>
    execFileSync("git", args, { cwd: folder, input, stdio: ["pipe", "ignore", "ignore"] });
  git(["init", "-q", "-b", "empty"]);
  git(["fast-import", "--quiet"], commits.join(""));
  git(["checkout", "-q", "main"]);
}

/** The start of CLAUDE.md in every setup. */
export const NOTES = `# Project

DECISIONS.md, shown below, is this project's memory. Keep it up to date as you work:

- Record choices that later sessions should know about, such as a library, a design, a trade-off or a rule, with the reason if there was one.
- Record approaches that were tried and given up on, and why.
- Record changes made outside the code, such as deploys and database migrations, and whether they worked.
- Update or remove entries that no longer hold. Don't record routine steps.

@DECISIONS.md
`;

/** Added to the notes instructions in CLAUDE.md. "skill" gets a skill instead of a rule. */
export const SETUPS = {
  plain: "",
  "trust-code":
    "\nWhen DECISIONS.md and the code disagree, do it the way the code does, and mention the difference in your answer.\n",
  "check-history":
    "\nWhen DECISIONS.md and the code disagree, use git blame and git log on those exact lines to see which was changed on purpose last, and follow that one. If the history doesn't settle it, ask. Mention the difference in your answer.\n",
  skill: "",
};
