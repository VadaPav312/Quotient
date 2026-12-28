// The narration, one entry per scene. Edit the words here: any line you change
// is re-voiced the next time you open /demo (unchanged lines are reused).
export const SPEED = 1.2; // how fast the voice talks: 0.7 to 1.2 (a scene can set its own)
export const SCENES = [
  { id: 'open', say: "It's ten at night. You're stuck on a math problem, and there's nobody to ask." },
  { id: 'stat', say: "Forty-five percent of American twelfth graders score below Basic in math." },
  { id: 'home', label: 'Quotient', say: "This is Quotient. High school math, made visible. Seven full courses, from Algebra 1 to Calculus and AP Statistics." },
  { id: 'learn', label: 'Learn', say: "Each of its three hundred and thirty-one topics starts with a picture you can move. Then comes the rule, and worked examples." },
  { id: 'practice', label: 'AI Practice', say: "Need more practice? Ask, and it writes new problems like yours. Every answer is checked instantly, and you can see every step." },
  { id: 'whiteboard', label: 'Whiteboard', say: "Or work it out by hand, and press Check my work. The AI reads every line, and marks the exact step that went wrong." },
  { id: 'why', label: "See why it's wrong", say: "Then it shows you why. Put your answer back in, and the scale isn't level. Drag x until it balances, and you've found the right one." },
  { id: 'alive', label: 'Bring to life', say: "Your handwriting can move, too. Write an equation, bring it to life, and it's a graph. Drag the two, and the curve bends." },
  { id: 'offline', label: 'Offline', say: "Now the internet is off, and it still checks your work. A neural network on your own device reads the handwriting, our code checks the math, and it still shows you why." },
  { id: 'calculator', label: 'Graphing Calculator', say: "There's a full graphing calculator, with sliders that move the curve." },
  { id: 'tests', label: 'Timed Tests', say: "Timed tests, with the clock set by how hard the questions are." },
  { id: 'flashcards', label: 'Flashcards', say: "Flashcards, with four ways to study." },
  { id: 'import', label: 'Import', say: "And any worksheet, pasted or photographed, becomes a quiz and a flashcard deck." },
  { id: 'signin', label: 'Accounts', say: "Sign in with Google or email, and your progress goes with you." },
  { id: 'ahead', label: 'Looking ahead', say: "Then it looks ahead. A second neural network finds your weaknesses in past topics, and connects them to related ones, to predict where you'll struggle next. Even topics you haven't started." },
  { id: 'live', label: 'Live class', say: "Teachers can go live. Everyone joins from a phone with a QR code, and answers." },
  { id: 'sort', label: 'Mistake Map', say: "Quotient sorts the answers by mistake. One tap sends each student a picture of their own. There are races, tug of war, and polls, too." },
  { id: 'assign', label: 'For teachers', say: "They can assign homework, quizzes and tests, from the problem bank or their own worksheet, and set the time limit." },
  { id: 'grade', label: 'Gradebook', say: "Most work is graded the moment it's turned in, and every score lands in the gradebook." },
  { id: 'outlook', label: 'Looking ahead', say: "The same forecast works for a whole class, so teachers know what to go over before the test." },
  { id: 'phone', label: 'iPhone app', say: "The iPhone app has the same account and the same classes. Solve the homework, turn it in, and see your score." },
  { id: 'xray', label: 'X-ray', say: "And it can X-ray paper homework. Point the camera at the page, and the mistakes are boxed right on it. Move around, and they stay put." },
  { id: 'built', say: "How is it built? Code, wherever the math must be right. And two neural networks we trained ourselves." },
  { id: 'inknet', say: "InkNet reads handwriting. It learned from over a hundred thousand drawings. Each of its nine blocks looks for strokes and shapes, and this attention gate turns up the channels that matter. Then a beam search keeps the twelve best readings, and picks the one that reads most like math." },
  { id: 'foresight', say: "Foresight spots what you're weak at now, and predicts what you'll struggle with next. It's a transformer, trained on three and a half million real answers. It weighs every past answer by topic, and by age. Then weak answers on related topics pull the next topic's forecast down." },
  { id: 'close', speed: 1.1, say: "Not everyone has a tutor. But every student deserves help that finds the mistake, and shows them why. Quotient. Math, made visible." }
];
