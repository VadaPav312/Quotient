// The narration, one entry per scene. Edit the words here: any line you change
// is re-voiced the next time you open /demo (unchanged lines are reused).
export const SCENES = [
  { id: 'open', say: "Picture this. It's ten at night, you're stuck on a math problem, and there's nobody to ask. That's the moment Quotient was built for." },
  { id: 'stat', say: "And you're not alone. Forty-five percent of American twelfth graders score below the Basic level in math. That's the highest share ever recorded." },
  { id: 'home', label: 'Quotient', say: 'Quotient is high school math, made visible. Seven full courses, from Algebra 1 to Calculus and AP Statistics, all in one place, with no account needed.' },
  { id: 'learn', label: 'Learn', say: "Each of its three hundred and thirty-one topics starts with a picture you can move. Here, adding a negative number is just a jump along the number line. Drag the slider, and the idea clicks before the formula ever shows up. Then comes the rule, and worked examples that open one step at a time." },
  { id: 'practice', label: 'AI Practice', say: "Need more practice? Just ask. Say what you're working on, and it writes a fresh set of problems like yours. Type an answer and it's checked instantly. And when you're stuck, you can see every step of the solution." },
  { id: 'whiteboard', label: 'Whiteboard', say: "But the answer isn't the whole story. How you got there matters. So work it out by hand, the way you would on paper. Then press Check my work. The AI reads your handwriting, goes line by line, and marks the exact step that went wrong. Not just that you made a mistake, but why." },
  { id: 'calculator', label: 'Graphing Calculator', say: "There's a full graphing calculator, too. Type an equation, drag a slider, and watch the curve respond." },
  { id: 'tests', label: 'Timed Tests', say: 'When an exam is coming, take a timed test. The clock is set by how hard the questions are, and you get a full review at the end.' },
  { id: 'flashcards', label: 'Flashcards', say: 'Lock it in with flashcards you can flip through, match against the clock, and share with a friend.' },
  { id: 'import', label: 'Import', say: 'And that worksheet from class? Paste it in, or snap a photo, and it becomes a quiz and a flashcard deck.' },
  { id: 'built', say: "So how is it built? One rule. Use code wherever the math must be right, and AI only where code can't go." },
  { id: 'engine', say: "Every topic has its own problem generator, written in plain JavaScript. These are being made live, right now, with no AI. We tested almost three hundred thousand of them, with zero failures." },
  { id: 'checker', say: 'The answer checker understands math, not spelling. It plugs numbers into both expressions, so every correct form counts.' },
  { id: 'vision', say: 'For handwriting, a vision model returns every line with its coordinates, and we draw the boxes right on your ink. If one model is slow, we ask another, and the first good answer wins.' },
  { id: 'close', say: "Not everyone has a tutor. But every student deserves help that shows its work, finds the mistake, and never runs out of patience. Quotient. Math, made visible." }
];
