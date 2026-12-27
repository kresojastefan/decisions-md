// Forty small, unrelated commits, so that the one that matters isn't at the top of the history.
// They avoid everything the tasks are about, such as amounts, dates, lists and errors.

const label = (key, text) => ["src/labels.js", `exports.${key} = "${text}";\n`];
const color = (key, value) => ["src/colors.js", `exports.${key} = "${value}";\n`];
const readme = (text) => ["README.md", `\n${text}\n`];
const contributing = (text) => ["CONTRIBUTING.md", `- ${text}\n`];

/** Each one adds a little text to the end of a file. */
export const FILLER = [
  ["Add a label for fragile parcels", label("fragile", "Fragile, handle with care")],
  ["Say who to ask in the README", readme("Questions? Ask the office.")],
  ["Add the main colour", color("main", "#1f4e79")],
  ["Add a label for gifts", label("gift", "This is a gift")],
  ["Start a guide for contributors", contributing("Keep changes small.")],
  ["Add a label for plants", label("plant", "Living plant, keep upright")],
  ["Add a colour for warnings", color("warning", "#b35900")],
  ["Explain where the labels are used", readme("Labels are printed in the back room.")],
  ["Add a label for glass", label("glass", "Glass")],
  ["Ask for clear commit messages", contributing("Write clear commit messages.")],
  ["Add a colour for links", color("link", "#0057b8")],
  ["Add a label for books", label("book", "Book, keep dry")],
  ["Mention the printer in the README", readme("The label printer needs the wide roll.")],
  ["Add a label for candles", label("candle", "Candle, keep cool")],
  ["Add a background colour", color("background", "#fafafa")],
  ["Add a label for the front desk", label("desk", "Leave at the front desk")],
  [
    "Ask people to try labels on paper first",
    contributing("Print new labels on plain paper first."),
  ],
  ["Add a label for posters", label("poster", "Poster, do not fold")],
  ["Add a colour for borders", color("border", "#d0d0d0")],
  ["Describe the colours", readme("The colours match the shop window.")],
  ["Add a label for soap", label("soap", "Handmade soap")],
  ["Add a label for samples", label("sample", "Free sample")],
  ["Add a colour for headings", color("heading", "#222222")],
  ["Add a label for tea", label("tea", "Loose tea")],
  ["Ask before renaming labels", contributing("Ask before renaming a label.")],
  ["Add a label for mugs", label("mug", "Mug, handle with care")],
  ["Mention the spare printer", readme("There's a spare printer under the counter.")],
  ["Add a colour for buttons", color("button", "#2e7d32")],
  ["Add a label for puzzles", label("puzzle", "Puzzle, small parts")],
  ["Add a label for scarves", label("scarf", "Wool scarf")],
  ["Add a colour for quiet text", color("quiet", "#6b6b6b")],
  ["Say how to change a label", readme("To change a label, edit src/labels.js.")],
  ["Add a label for baskets", label("basket", "Woven basket")],
  ["Ask for a second pair of eyes", contributing("Let someone else read the text.")],
  ["Add a label for honey", label("honey", "Honey, keep upright")],
  ["Add a colour for notices", color("notice", "#fff4cc")],
  ["Add a label for lamps", label("lamp", "Lamp, bulb not included")],
  ["Thank the people who helped", readme("Thanks to everyone who proofread the labels.")],
  ["Add a label for cushions", label("cushion", "Cushion")],
  ["Add a colour for the footer", color("footer", "#ececec")],
].map(([message, [file, text]]) => ({ message, file, text }));
