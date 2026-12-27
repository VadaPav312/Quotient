// The narration, one entry per scene. Edit the words here: any line you change
// is re-voiced the next time you open /demo (unchanged lines are reused).
export const SPEED = 1.12; // how fast the voice talks: 0.7 to 1.2 (a scene can set its own)
export const SCENES = [
  { id: 'open', say: "Picture this. It's ten at night, you're stuck on a math problem, and there's nobody to ask. That's the moment Quotient was built for." },
  { id: 'stat', say: "And you're not alone. Forty-five percent of American twelfth graders score below the Basic level in math. That's the highest share ever recorded." },
  { id: 'home', label: 'Quotient', say: "Quotient is high school math, made visible. Seven full courses, from Algebra 1 to Calculus and AP Statistics, on the web, and now on iPhone." },
  { id: 'learn', label: 'Learn', say: "Each of its three hundred and thirty-one topics starts with a picture you can move. Here, adding a negative number is just a jump along the number line. The idea clicks before the formula ever shows up. Then comes the rule, and worked examples, one step at a time." },
  { id: 'practice', label: 'AI Practice', say: "Need more practice? Just ask, and it writes a fresh set of problems like yours. Every answer is checked instantly, and when you're stuck, you can see every step." },
  { id: 'whiteboard', label: 'Whiteboard', say: "But how you got there matters, too. So work it out by hand, the way you would on paper. Then press Check my work. The AI reads your handwriting line by line, and marks the exact step that went wrong. Not just that you made a mistake, but why." },
  { id: 'calculator', label: 'Graphing Calculator', say: "There's a full graphing calculator. Type an equation, drag a slider, and watch the curve respond." },
  { id: 'tests', label: 'Timed Tests', say: "Timed tests set the clock by how hard the questions are, with a full review at the end." },
  { id: 'import', label: 'Import', say: "And that worksheet from class? Paste it in, or snap a photo, and it becomes a quiz and a flashcard deck." },
  { id: 'signin', label: 'Accounts', say: "Sign in with Google or email, and your progress goes with you." },
  { id: 'assign', label: 'For teachers', say: "Teachers get a whole classroom. Students join with a code, and then you assign real work. Pull questions from the problem bank, or upload your own worksheet. Set the time limit, and choose whether students see the answers." },
  { id: 'grade', label: 'Gradebook', say: "Most work is graded the moment it's turned in. The gradebook shows who needs help, and which questions the class missed. And the answer key stays on our server until the teacher shares it." },
  { id: 'phone', label: 'iPhone app', say: "Students can do it all from the iPhone app. Same account, same classes. Open the homework, solve it, turn it in, and the score is right there." },
  { id: 'built', say: "So how is it built? One rule. Use code wherever the math must be right, and AI only where code can't go." },
  { id: 'engine', say: "Every topic has its own problem generator, written in plain JavaScript. These are being made live, right now, with no AI. We tested almost three hundred thousand of them, with zero failures." },
  { id: 'checker', say: "The answer checker understands math, not spelling. It plugs numbers into both expressions, so every correct form counts." },
  { id: 'ai', say: "And our AI is engineered to think like a math teacher." },
  { id: 'vision', say: "For handwriting, a vision model returns every line with its coordinates, and we draw the boxes right on your ink. If one model is slow, we ask another, and the first good answer wins." },
  { id: 'close', speed: 1, say: "Not everyone has a tutor. But every student deserves help that shows its work, finds the mistake, and never runs out of patience. Quotient. Math, made visible." }
];
