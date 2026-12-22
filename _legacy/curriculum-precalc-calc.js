/* MathAssist — Precalculus & Calculus curriculum
 * Extends curriculum.js with two additional courses:
 *   window.__CURR_precalc  — 10 units
 *   window.__CURR_calc     — 10 units
 * Each unit: { id, name, blurb, concepts[{title,body,example}], checks[{q,choices,answer,explain}], formulas[{name,tex}] }
 * All math is single-$ LaTeX so MathJax renders it.
 * Loaded AFTER curriculum.js on lessons/learn pages.
 */
window.__CURR_precalc = [
  {
    id: 1, name: "Functions & Their Graphs",
    blurb: "Review function properties: domain, range, symmetry, transformations, and composition.",
    concepts: [
      { title: "Function basics & domain", body: "A function assigns exactly one output to each input. The <b>domain</b> excludes zeros of denominators and negative values under even roots.", example: "Example: $f(x)=\\dfrac{1}{x-3}+\\sqrt{x+2}$.<br>Need $x\\neq3$ and $x\\ge-2$: domain is $[-2,3)\\cup(3,\\infty)$." },
      { title: "Symmetry", body: "Even: $f(-x)=f(x)$ (mirror across the $y$-axis). Odd: $f(-x)=-f(x)$ (rotate $180°$ about the origin).", example: "Example: $f(x)=x^{4}$ is even; $g(x)=x^{3}$ is odd; $h(x)=x^2+x$ is neither." },
      { title: "Transformations", body: "$af(x)$ stretches vertically; $f(x-h)$ shifts right; $f(x)+k$ shifts up; $f(-x)$ reflects horizontally.", example: "Example: $y=(x-2)^2+3$ is $y=x^2$ shifted <b>right 2, up 3</b>." },
      { title: "Composition", body: "$(f\\circ g)(x)=f(g(x))$ — feed $g$ into $f$. Watch inner-first order.", example: "Example: $f(x)=2x+1,\\;g(x)=x^2$.<br>$f(g(x))=2x^2+1$; $g(f(x))=(2x+1)^2$. They differ!" }
    ],
    checks: [
      { q: "What is the domain of $f(x)=\\sqrt{x-5}$?", choices: ["$x \\ge 5$", "$x > 5$", "$x \\le 5$", "all reals"], answer: "$x \\ge 5$", explain: "The radicand must be nonnegative: $x-5\\ge0$." },
      { q: "If $f(x)=x^2+1$ and $g(x)=2x-3$, find $f(g(1))$.", choices: ["$2$", "$5$", "$8$", "$-1$"], answer: "$2$", explain: "$g(1)=-1$, then $f(-1)=1+1=2$." },
      { q: "Which function is odd?", choices: ["$f(x)=x^3+1$", "$f(x)=x^3$", "$f(x)=x^2$", "$f(x)=x+1$"], answer: "$f(x)=x^3$", explain: "$(-x)^3=-x^3$, so $f(-x)=-f(x)$." },
      { q: "Describe the shift from $f(x)=x^2$ to $g(x)=(x+4)^2-1$.", choices: ["Left 4, down 1", "Right 4, up 1", "Left 4, up 1", "Right 4, down 1"], answer: "Left 4, down 1", explain: "$x+4=0$ at $x=-4$ (left), and the $-1$ moves it down." },
      { q: "$(f\\circ g)(x)$ for $f(x)=3x$, $g(x)=x+2$ is:", choices: ["$3x+6$", "$3x+2$", "$x+2$", "$3(x-2)$"], answer: "$3x+6$", explain: "$f(g(x))=3(x+2)=3x+6$." },
      { q: "The graph of $y=-f(x)$ compared with $y=f(x)$ is reflected…", choices: ["over the x-axis", "over the y-axis", "over the line y=x", "not at all"], answer: "over the x-axis", explain: "Negating the output flips vertically." }
    ],
    formulas: [
      { name: "Composition", tex: "(f\\circ g)(x)=f(g(x))" },
      { name: "Even / odd tests", tex: "f(-x)=f(x)\\;(\\text{even}),\\quad f(-x)=-f(x)\\;(\\text{odd})" }
    ]
  },
  {
    id: 2, name: "Polynomial & Rational Functions",
    blurb: "Analyze polynomial behavior, divide polynomials, and find asymptotes of rational functions.",
    concepts: [
      { title: "End behavior", body: "Leading term rules: degree even with positive lead → both ends $+\\infty$; degree odd with negative lead → left $+\\infty$, right $-\\infty$.", example: "Example: $f(x)=-2x^3+\\ldots$ falls to the right, rises to the left." },
      { title: "Rational zeros & synthetic division", body: "Possible rational zeros are $\\pm\\,\\frac{p}{q}$ of the constant over leading coefficient. Divide to factor.", example: "Example: $x^3-2x^2-5x+6$ has zero $x=1$; synthetic division leaves $x^2-x-6=(x-3)(x+2)$." },
      { title: "Asymptotes", body: "Vertical: zeros of the denominator (after canceling). Horizontal: compare degrees — bigger top: none; equal: ratio of leading coefficients; bigger bottom: $y=0$.", example: "Example: $f(x)=\\dfrac{3x^2+1}{x^2-4}$ has vertical $x=\\pm2$ and horizontal $y=3$." },
      { title: "Removable discontinuities", body: "A common factor canceled like $\\frac{(x-1)(x+2)}{x-1}$ leaves a hole at $x=1$, not an asymptote.", example: "Example: $h(x)=\\dfrac{x^2-1}{x-1}$ = $x+1$ with a hole at $x=1$." }
    ],
    checks: [
      { q: "End behavior of $f(x)=2x^4-x$ as $x\\to\\pm\\infty$?", choices: ["$f(x)\\to\\infty$ both ends", "$f(x)\\to-\\infty$ both ends", "up-left, down-right", "down-left, up-right"], answer: "$f(x)\\to\\infty$ both ends", explain: "Even degree, positive leading coefficient → both ends up." },
      { q: "Which is a possible rational zero of $3x^3+2x^2-5x+1$?", choices: ["$\\tfrac{1}{3}$", "$\\tfrac{1}{2}$", "$3$", "$\\tfrac{2}{3}$"], answer: "$\\tfrac{1}{3}$", explain: "$\\pm p/q$ from factors of 1 over factors of 3 gives $\\pm1, \\pm\\tfrac13$." },
      { q: "Vertical asymptotes of $f(x)=\\dfrac{1}{x^2-9}$:", choices: ["$x=3$ and $x=-3$", "$x=9$", "$x=0$", "none"], answer: "$x=3$ and $x=-3$", explain: "Set $x^2-9=0$." },
      { q: "Horizontal asymptote of $f(x)=\\dfrac{5x^2+2}{10x^2-x}$:", choices: ["$y=\\tfrac{1}{2}$", "$y=2$", "$y=0$", "none"], answer: "$y=\\tfrac{1}{2}$", explain: "Equal degrees → ratio of leading coefficients $5/10$." },
      { q: "Divide: $\\dfrac{x^3+3x^2-x-3}{x+3}$ equals", choices: ["$x^2-1$", "$x^2-3$", "$x^2-2x-1$", "$x^2+x-1$"], answer: "$x^2-1$", explain: "$x+3$ is a factor; synthetic division gives $x^2-1$." }
    ],
    formulas: [
      { name: "Rational zero theorem", tex: "\\text{zeros} = \\pm\\dfrac{p}{q}\\;\\text{(constant factors / leading factors)}" },
      { name: "Remainder theorem", tex: "f(c)=\\text{remainder of } f(x)\\div(x-c)" }
    ]
  },
  {
    id: 3, name: "Trigonometric Functions",
    blurb: "Master the unit circle, radians, and sine/cosine/tangent values and graphs.",
    concepts: [
      { title: "Radians & the unit circle", body: "$180°=\\pi$ rad. On a unit circle, $\cos\\theta$ is the $x$-coordinate and $\\sin\\theta$ the $y$-coordinate of the terminal point.", example: "Example: $\\theta=\\tfrac{\\pi}{3}$: point $(\\tfrac12, \\tfrac{\\sqrt3}{2})$, so $\\cos\\tfrac{\\pi}{3}=\\tfrac12$." },
      { title: "Special-triangle values", body: "From the $30\\!-\\!60\\!-\\!90$ and $45\\!-\\!45\\!-\\!90$ triangles memorize: $\\sin\\tfrac{\\pi}{6}=\\tfrac12$, $\\sin\\tfrac{\\pi}{4}=\\tfrac{\\sqrt2}{2}$, $\\sin\\tfrac{\\pi}{3}=\\tfrac{\\sqrt3}{2}$, etc.", example: "Example: $\\cos\\tfrac{\\pi}{6}=\\tfrac{\\sqrt3}{2}$ and $\\tan\\tfrac{\\pi}{4}=1$." },
      { title: "Identities", body: "$\\sin^2\\theta+\\cos^2\\theta=1$, $\\tan\\theta=\\tfrac{\\sin\\theta}{\\cos\\theta}$, and the co-function identities like $\\sin(\\tfrac{\\pi}{2}-\\theta)=\\cos\\theta$.", example: "Example: if $\\cos\\theta=\\tfrac{3}{5}$ (QI), $\\sin\\theta=\\sqrt{1-\\tfrac{9}{25}}=\\tfrac45$." },
      { title: "Graphs & periods", body: "$y=\\sin x$ and $\\cos x$ have period $2\\pi$ and amplitude 1. For $A\\sin(Bx)$, amplitude $|A|$, period $\\tfrac{2\\pi}{B}$.", example: "Example: $y=3\\sin(2x)$ has amplitude 3 and period $\\pi$." }
    ],
    checks: [
      { q: "$\\sin\\left(\\tfrac{\\pi}{6}\\right)=$", choices: ["$\\tfrac{1}{2}$", "$\\tfrac{\\sqrt{3}}{2}$", "$\\tfrac{\\sqrt{2}}{2}$", "$1$"], answer: "$\\tfrac{1}{2}$", explain: "$30°$ reference." },
      { q: "$\\tan\\left(\\tfrac{\\pi}{4}\\right)=$", choices: ["$1$", "$0$", "undefined", "$\\sqrt{2}$"], answer: "$1$", explain: "$45°$: $\\sin=\\cos=\\tfrac{\\sqrt2}{2}$ → ratio 1." },
      { q: "Convert $135°$ to radians.", choices: ["$\\tfrac{3\\pi}{4}$", "$\\tfrac{2\\pi}{3}$", "$\\tfrac{5\\pi}{6}$", "$\\tfrac{\\pi}{2}$"], answer: "$\\tfrac{3\\pi}{4}$", explain: "$135\\cdot\\tfrac{\\pi}{180}=\\tfrac{3\\pi}{4}$." },
      { q: "If $\\cos\\theta=\\tfrac{1}{2}$ and $0<\\theta<\\tfrac{\\pi}{2}$, then $\\theta=$", choices: ["$\\tfrac{\\pi}{3}$", "$\\tfrac{\\pi}{4}$", "$\\tfrac{\\pi}{6}$", "$\\tfrac{\\pi}{2}$"], answer: "$\\tfrac{\\pi}{3}$", explain: "$\\cos(60°)=\\tfrac12$." },
      { q: "Period of $y=2\\sin(3x)$?", choices: ["$\\tfrac{2\\pi}{3}$", "$2\\pi$", "$3\\pi$", "$\\tfrac{\\pi}{3}$"], answer: "$\\tfrac{2\\pi}{3}$", explain: "$\\tfrac{2\\pi}{B}$ with $B=3$." }
    ],
    formulas: [
      { name: "Pythagorean identity", tex: "\\sin^2\\theta+\\cos^2\\theta=1" },
      { name: "Tangent", tex: "\\tan\\theta=\\dfrac{\\sin\\theta}{\\cos\\theta}" },
      { name: "Period of $A\\sin(Bx)$", tex: "\\text{period}=\\dfrac{2\\pi}{B}" }
    ]
  },
  {
    id: 4, name: "Trigonometric Identities & Equations",
    blurb: "Verify identities, use sum/difference and double-angle formulas, and solve trig equations.",
    concepts: [
      { title: "Verifying identities", body: "Work on one side, rewrite everything in sines and cosines, use the Pythagorean identity.", example: "Example: $1+\\tan^2\\theta=\\sec^2\\theta$ follows from dividing $\\sin^2+\\cos^2=1$ by $\\cos^2\\theta$." },
      { title: "Sum & difference formulas", body: "$\\sin(a\\pm b)=\\sin a\\cos b \\pm \\cos a \\sin b$, $\\cos(a\\pm b)=\\cos a\\cos b \\mp \\sin a \\sin b$.", example: "Example: $\\cos 75°=\\cos(45°+30°)=\\tfrac{\\sqrt6-\\sqrt2}{4}$." },
      { title: "Double angle", body: "$\\sin 2\\theta = 2\\sin\\theta\\cos\\theta$, $\\cos 2\\theta=1-2\\sin^2\\theta=2\\cos^2\\theta-1$.", example: "Example: $\\sin 2\\theta$ with $\\sin\\theta=\\tfrac{3}{5},\\cos\\theta=\\tfrac45$ gives $\\tfrac{24}{25}$." },
      { title: "Solving trig equations", body: "Isolate the trig function, solve within one period, then add the period repeatedly.", example: "Example: $\\sin x=\\tfrac12\\Rightarrow x=\\tfrac{\\pi}{6}, \\tfrac{5\\pi}{6}$ on $[0,2\\pi)$." }
    ],
    checks: [
      { q: "$\\sin 2\\theta$ equals", choices: ["$2\\sin\\theta\\cos\\theta$", "$2\\sin\\theta$", "$\\sin\\theta\\cos\\theta$", "$1-2\\sin^2\\theta$"], answer: "$2\\sin\\theta\\cos\\theta$", explain: "Double-angle formula." },
      { q: "$\\cos\\left(\\tfrac{\\pi}{2}-\\theta\\right)=$", choices: ["$\\sin\\theta$", "$-\\sin\\theta$", "$\\cos\\theta$", "$\\tan\\theta$"], answer: "$\\sin\\theta$", explain: "Co-function identity." },
      { q: "Solve on $[0,2\\pi)$: $\\cos x = 0$", choices: ["$x=\\tfrac{\\pi}{2}, \\tfrac{3\\pi}{2}$", "$x=0$, $\\pi$", "$x=\\tfrac{\\pi}{4}$", "$x=\\tfrac{3\\pi}{4}, \\tfrac{7\\pi}{4}$"], answer: "$x=\\tfrac{\\pi}{2}, \\tfrac{3\\pi}{2}$", explain: "Cosine is zero at the top/bottom of the circle." },
      { q: "$\\sec^2\\theta-\\tan^2\\theta=$", choices: ["$1$", "$0$", "$\\cos^2\\theta$", "$\\sec\\theta$"], answer: "$1$", explain: "Rearranged Pythagorean identity." },
      { q: "Simplify $\\cos\\theta\\tan\\theta$.", choices: ["$\\sin\\theta$", "$\\cos\\theta$", "$\\tan^2\\theta$", "$1$"], answer: "$\\sin\\theta$", explain: "$\\cos\\theta\\cdot\\tfrac{\\sin\\theta}{\\cos\\theta}=\\sin\\theta$." }
    ],
    formulas: [
      { name: "Sum formulas", tex: "\\sin(a\\pm b)=\\sin a\\cos b\\pm\\cos a\\sin b" },
      { name: "Double angle", tex: "\\sin 2\\theta=2\\sin\\theta\\cos\\theta,\\quad \\cos 2\\theta=1-2\\sin^2\\theta" },
      { name: "Pythagorean variants", tex: "1+\\tan^2\\theta=\\sec^2\\theta,\\quad 1+\\cot^2\\theta=\\csc^2\\theta" }
    ]
  },
  {
    id: 5, name: "Exponential & Logarithmic Functions",
    blurb: "Model growth/decay and master the log laws and solving equations.",
    concepts: [
      { title: "Exponential models", body: "$f(x)=a\\cdot b^x$ with base $b>0,\\;b\\ne1$. Base $e$ with continuous growth: $A=Pe^{rt}$.", example: "Example: $\\$1000$ at $5\\%$ for 3 years compounded annually: $1000(1.05)^3\\approx\\$1157.63$." },
      { title: "Logarithms as inverses", body: "$\\log_b c = x$ means $b^x=c$. Logs answer: <b>what exponent</b> gives this value?", example: "Example: $\\log_2 8 = 3$ because $2^3=8$." },
      { title: "Log laws", body: "Product: $\\log(xy)=\\log x+\\log y$; Quotient: $\\log\\tfrac{x}{y}=\\log x-\\log y$; Power: $\\log x^n=n\\log x$.", example: "Example: $\\log_2\\tfrac{16}{4}=\\log_2 16-\\log_2 4=4-2=2$." },
      { title: "Solving log & exp equations", body: "Condense logs to one, exponentiate both sides; for $e^x$, take $\\ln$ of both sides.", example: "Example: $e^{2x}=10\\Rightarrow 2x=\\ln 10 \\Rightarrow x=\\tfrac{\\ln 10}{2}\\approx1.15$." }
    ],
    checks: [
      { q: "$\\log_3 81 = $", choices: ["$4$", "$3$", "$27$", "$\\tfrac{1}{4}$"], answer: "$4$", explain: "$3^4=81$." },
      { q: "$\\ln(e^5)=$", choices: ["$5$", "$e^5$", "$1$", "undefined"], answer: "$5$", explain: "$\\ln$ and $e^x$ are inverses." },
      { q: "Condense $\\log 6 + \\log 5$:", choices: ["$\\log 30$", "$\\log 11$", "$\\log \\tfrac{6}{5}$", "$\\log 6^5$"], answer: "$\\log 30$", explain: "Product rule." },
      { q: "Solve $2^x=32$.", choices: ["$5$", "$16$", "$4$", "$6$"], answer: "$5$", explain: "$2^5=32$." },
      { q: "$\\$500$ grows at $4\\%$ compounded annually. After 2 years?", choices: ["$\\$540.80$", "$\\$540.00$", "$\\$541.00$", "$\\$520.00$"], answer: "$\\$540.80$", explain: "$500(1.04)^2=500\\cdot1.0816$." }
    ],
    formulas: [
      { name: "Compound interest", tex: "A=P\\left(1+\\tfrac{r}{n}\\right)^{nt}" },
      { name: "Continuous growth", tex: "A=Pe^{rt}" },
      { name: "Change of base", tex: "\\log_b c=\\dfrac{\\log c}{\\log b}" }
    ]
  },
  {
    id: 6, name: "Systems & Matrices",
    blurb: "Solve linear systems by elimination, matrix row operations, and determinants.",
    concepts: [
      { title: "Elimination & substitution", body: "Add multiples to cancel a variable; substitute when one equation is already solved.", example: "Example: $x+y=7$, $x-y=1$. Add: $2x=8\\Rightarrow x=4$, then $y=3$." },
      { title: "Matrix operations", body: "Add matrices elementwise; multiply only when inner dimensions match.", example: "Example: $\\begin{bmatrix}2\\end{bmatrix}\\!\\begin{bmatrix}3&1\\end{bmatrix}=\\begin{bmatrix}6&2\\end{bmatrix}$." },
      { title: "Determinants", body: "$2\\times2$ determinant: $ad-bc$. Zero determinant ⇒ no unique solution.", example: "Example: $\\begin{vmatrix}2&1\\\\4&3\\end{vmatrix}=2(3)-1(4)=2$." },
      { title: "Cramer's rule", body: "Solve $Ax=b$ via ratios of determinants when $\\det A\\ne0$.", example: "Example: $x=\\dfrac{\\begin{vmatrix}7&1\\\\1&-1\\end{vmatrix}}{\\begin{vmatrix}1&1\\\\1&-1\\end{vmatrix}}=\\dfrac{-8}{-2}=4$." }
    ],
    checks: [
      { q: "Solve: $x+y=9$, $x-y=3$", choices: ["$x=6, y=3$", "$x=3, y=6$", "$x=5, y=4$", "$x=9, y=0$"], answer: "$x=6, y=3$", explain: "Add: $2x=12$." },
      { q: "$\\begin{vmatrix}3 & 2\\\\1 & 4\\end{vmatrix}$ equals", choices: ["$10$", "$8$", "$14$", "$12$"], answer: "$10$", explain: "$3\\cdot4-2\\cdot1$" },
      { q: "A system with $\\det = 0$ has…", choices: ["no unique solution", "exactly one solution", "$y$-intercept at 0", "parallel errors"], answer: "no unique solution", explain: "Singular matrix ⇒ infinite or no solutions." },
      { q: "Multiply $\\begin{bmatrix}1 & 2\\end{bmatrix}\\begin{bmatrix}3\\\\4\\end{bmatrix}$:", choices: ["$\\begin{bmatrix}11\\end{bmatrix}$", "$\\begin{bmatrix}3 & 8\\end{bmatrix}$", "$\\begin{bmatrix}7\\end{bmatrix}$", "undefined"], answer: "$\\begin{bmatrix}11\\end{bmatrix}$", explain: "Dot product $1\\cdot3+2\\cdot4=11$." }
    ],
    formulas: [
      { name: "2×2 determinant", tex: "\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}=ad-bc" }
    ]
  },
  {
    id: 7, name: "Sequences, Series & Probability",
    blurb: "Analyze arithmetic/geometric sequences, compute series sums, and count outcomes.",
    concepts: [
      { title: "Arithmetic sequences", body: "Common difference $d$; $a_n=a_1+(n-1)d$. Sum: $S_n=\\tfrac{n}{2}(a_1+a_n)$.", example: "Example: $3, 7, 11,\\ldots$ has $d=4$; $S_{10}=\\tfrac{10}{2}(3+39)=210$." },
      { title: "Geometric sequences", body: "Common ratio $r$; $a_n=a_1r^{n-1}$. Sum: $S_n=\\tfrac{a_1(1-r^n)}{1-r}$; infinite sum $\\tfrac{a_1}{1-r}$ for $|r|<1$.", example: "Example: $2,6,18,\\ldots$, $r=3$; $S_4=2(3^4-1)/2=80$." },
      { title: "Counting", body: "Permutations: order matters ($nPr$); combinations: order doesn't ($nCr=\\tfrac{n!}{r!(n-r)!}$).", example: "Example: choose 2 from 5 → $\\binom52=10$ ways." },
      { title: "Probability & binomial", body: "$P=\\tfrac{\\text{favorable}}{\\text{total}}$; binomial probability $\\binom{n}{k}p^k(1-p)^{n-k}$.", example: "Example: 2 heads in 3 flips: $\\binom32(\\tfrac12)^2(\\tfrac12)=\\tfrac38$." }
    ],
    checks: [
      { q: "10th term of $5, 9, 13, \\ldots$", choices: ["$41$", "$45$", "$37$", "$49$"], answer: "$41$", explain: "$a_{10}=5+9(4)=41$." },
      { q: "Sum of $1+2+\\cdots+20$", choices: ["$210$", "$190$", "$400$", "$420$"], answer: "$210$", explain: "$\\tfrac{20}{2}(1+20)=210$." },
      { q: "$r=\\tfrac{1}{2}$, $a_1=4$. Infinite geometric sum?", choices: ["$8$", "$6$", "$4$", "$\\infty$"], answer: "$8$", explain: "$\\tfrac{a_1}{1-r}=\\tfrac{4}{1/2}$." },
      { q: "$\\binom{6}{2}=$", choices: ["$15$", "$12$", "$30$", "$20$"], answer: "$15$", explain: "$\\tfrac{6!}{2!4!}=15$." },
      { q: "$P(\\text{rolling a }3)$ on a fair die is", choices: ["$\\tfrac{1}{6}$", "$\\tfrac{1}{3}$", "$\\tfrac{2}{6}$", "$\\tfrac{3}{6}$"], answer: "$\\tfrac{1}{6}$", explain: "One favorable outcome." }
    ],
    formulas: [
      { name: "Arithmetic sum", tex: "S_n=\\tfrac{n}{2}(a_1+a_n)" },
      { name: "Geometric sum", tex: "S_n=\\tfrac{a_1(1-r^n)}{1-r}" },
      { name: "Combinations", tex: "\\binom{n}{r}=\\dfrac{n!}{r!(n-r)!}" }
    ]
  },
  {
    id: 8, name: "Conic Sections",
    blurb: "Equations and graphs of parabolas, ellipses, and hyperbolas.",
    concepts: [
      { title: "Parabolas", body: "Vertex form $y=a(x-h)^2+k$: vertex $(h,k)$. Focus a distance $\\tfrac{1}{4|a|}$ from the vertex inside the curve.", example: "Example: $y=2(x-1)^2+3$ has vertex $(1,3)$." },
      { title: "Ellipses", body: "$\\tfrac{x^2}{a^2}+\\tfrac{y^2}{b^2}=1$ centered at the origin; $c^2=a^2-b^2$ locates the foci.", example: "Example: $\\tfrac{x^2}{25}+\\tfrac{y^2}{9}=1$ has $c=\\sqrt{25-9}=4$." },
      { title: "Hyperbolas", body: "$\\tfrac{x^2}{a^2}-\\tfrac{y^2}{b^2}=1$ opens left/right; asymptotes $y=\\pm\\tfrac{b}{a}x$.", example: "Example: $\\tfrac{x^2}{4}-\\tfrac{y^2}{9}=1$ has asymptotes $y=\\pm\\tfrac32 x$." },
      { title: "Circles", body: "$(x-h)^2+(y-k)^2=r^2$ is a circle with center $(h,k)$ radius $r$.", example: "Example: $x^2+y^2-6x=0$ ⟹ $(x-3)^2+y^2=9$: center $(3,0)$, radius 3." }
    ],
    checks: [
      { q: "Center of the ellipse $\\tfrac{(x-2)^2}{16}+\\tfrac{(y+1)^2}{25}=1$", choices: ["$(2,-1)$", "$(-2,1)$", "$(4,5)$", "$(16,25)$"], answer: "$(2,-1)$", explain: "Shift the center by $h, k$ inside the squares." },
      { q: "Radius of $x^2+y^2=36$", choices: ["$6$", "$36$", "$18$", "$\\sqrt{6}$"], answer: "$6$", explain: "$r^2=36$." },
      { q: "The parabola $y=-3(x+2)^2+5$ opens…", choices: ["downward", "upward", "right", "left"], answer: "downward", explain: "$a=-3<0$." },
      { q: "Asymptotes of $\\tfrac{x^2}{9}-\\tfrac{y^2}{4}=1$", choices: ["$y=\\pm\\tfrac{2}{3}x$", "$y=\\pm\\tfrac{3}{2}x$", "$y=\\pm\\tfrac{4}{9}x$", "$y=\\pm3x$"], answer: "$y=\\pm\\tfrac{2}{3}x$", explain: "$y=\\pm\\tfrac{b}{a}x$ with $a^2=9,b^2=4$." }
    ],
    formulas: [
      { name: "Circle", tex: "(x-h)^2+(y-k)^2=r^2" },
      { name: "Ellipse (foci)", tex: "c^2=a^2-b^2" },
      { name: "Hyperbola foci", tex: "c^2=a^2+b^2" }
    ]
  },
  {
    id: 9, name: "Vectors & Polar Coordinates",
    blurb: "Component form, magnitude, dot products, and polar/Cartesian conversion.",
    concepts: [
      { title: "Vector basics", body: "A vector $\\mathbf{v}=\\langle a,b\\rangle$ has magnitude $|\\mathbf v|=\\sqrt{a^2+b^2}$ and direction angle $\\theta=\\tan^{-1}(b/a)$.", example: "Example: $\\langle 3,4\\rangle$ has magnitude 5 and angle $\\approx53°$." },
      { title: "Operations", body: "Add/subtract componentwise; $k\\mathbf{v}$ scales the length.", example: "Example: $\\langle1,2\\rangle+\\langle3,-1\\rangle=\\langle4,1\\rangle$." },
      { title: "Dot product", body: "$\\mathbf u\\cdot\\mathbf v=u_xv_x+u_yv_y=|\\mathbf u||\\mathbf v|\\cos\\theta$; zero product ⇒ perpendicular.", example: "Example: $\\langle2,3\\rangle\\cdot\\langle6,-4\\rangle=12-12=0$ ⟹ perpendicular." },
      { title: "Polar form", body: "$x=r\\cos\\theta,\\;y=r\\sin\\theta,\\;r^2=x^2+y^2$.", example: "Example: point $(3,3)$ → $r=3\\sqrt2,\\;\\theta=\\tfrac{\\pi}{4}$." }
    ],
    checks: [
      { q: "Magnitude of $\\langle6,8\\rangle$", choices: ["$10$", "$14$", "$48$", "$2$"], answer: "$10$", explain: "$\\sqrt{36+64}=10$." },
      { q: "Convert $(1,1)$ to polar.", choices: ["$r=\\sqrt{2},\\;\\theta=\\tfrac{\\pi}{4}$", "$r=2,\\;\\theta=\\tfrac{\\pi}{4}$", "$r=\\sqrt{2},\\;\\theta=\\tfrac{\\pi}{2}$", "$r=1,\\;\\theta=\\tfrac{\\pi}{4}$"], answer: "$r=\\sqrt{2},\\;\\theta=\\tfrac{\\pi}{4}$", explain: "$r^2=x^2+y^2=2$; the point bisects the first quadrant." },
      { q: "$\\langle -2,5\\rangle \\cdot \\langle 3,1\\rangle =$", choices: ["$-1$", "$5$", "$-11$", "$1$"], answer: "$-1$", explain: "$-6+5=-1$." },
      { q: "Convert $(2\\sqrt3, 2)$ from polar: $(r,\\theta)=?$", choices: ["$(4,\\;\\tfrac{\\pi}{6})$", "$(4,\\;\\tfrac{\\pi}{3})$", "$(2,\\;\\tfrac{\\pi}{6})$", "$(4,\\;\\tfrac{\\pi}{4})$"], answer: "$(4,\\;\\tfrac{\\pi}{6})$", explain: "$r=4$, and $\\cos\\tfrac{\\pi}{6}=\\tfrac{\\sqrt3}{2}$." }
    ],
    formulas: [
      { name: "Magnitude", tex: "|\\mathbf v|=\\sqrt{v_x^{2}+v_y^{2}}" },
      { name: "Dot product", tex: "\\mathbf u\\cdot\\mathbf v=|\\mathbf u||\\mathbf v|\\cos\\theta" },
      { name: "Polar conversions", tex: "x=r\\cos\\theta,\\;\\;y=r\\sin\\theta,\\;\\;r^2=x^2+y^2" }
    ]
  },
  {
    id: 10, name: "Limits, Complex Numbers & Sequences Preview",
    blurb: "First look at limits, piecewise continuity, and complex arithmetic before Calculus.",
    concepts: [
      { title: "Evaluating limits", body: "A limit is the value a function approaches. Try direct substitution first, then algebra to cancel the offending factor.", example: "Example: $\\lim_{x\\to3}\\dfrac{x^2-9}{x-3}=\\lim(x+3)=6$." },
      { title: "One-sided limits", body: "$\\lim_{x\\to c^-}$ and $\\lim_{x\\to c^+}$ must match, or the limit fails to exist (a jump).", example: "Example: for $|x|/x$, limits at $0^\\pm$ are $\\pm1$ → no limit." },
      { title: "Complex arithmetic", body: "$i^2=-1$, so compute $\\sqrt{-9}=3i$ and multiply $3i(4-i)=12i-3i^2=3+12i$.", example: "Example: $(1+i)^2=1+2i+i^2=2i$ — purely imaginary!" }
    ],
    checks: [
      { q: "$\\lim_{x\\to2}\\,(3x+1)$ equals", choices: ["$7$", "$6$", "$8$", "does not exist"], answer: "$7$", explain: "Direct substitution." },
      { q: "$\\lim_{x\\to3}\\dfrac{x^2-9}{x-3}=$", choices: ["$6$", "$0$", "$3$", "undefined"], answer: "$6$", explain: "Factor and cancel: $x+3$ evaluated at 3." },
      { q: "Study of $\\tfrac{[x]}{x}$ near 0: the limit…", choices: ["DNE", "is 0", "is 1", "is $-1$"], answer: "DNE", explain: "One-sided limits disagree ($\\pm1$)." },
      { q: "$(3+2i) - (5 - i)=$", choices: ["$-2+3i$", "$-2+i$", "$8+3i$", "$2+i$"], answer: "$-2+3i$", explain: "$3-5=-2$ and $2i+ i=3i$." },
      { q: "$\\sqrt{-16}=$", choices: ["$4i$", "$-4$", "$16i$", "not real"], answer: "$4i$", explain: "$\\sqrt{-16}=i\\sqrt{16}$." }
    ],
    formulas: [
      { name: "Limit definition (informal)", tex: "\\lim_{x\\to c} f(x)=L" },
      { name: "Imaginary unit", tex: "i^2=-1" }
    ]
  }
];

window.__CURR_calc = [
  {
    id: 1, name: "Limits & Continuity",
    blurb: "Evaluate limits algebraically and graphically, check continuity, and use the squeeze theorem.",
    concepts: [
      { title: "Limit evaluation", body: "Substitute; if $\\tfrac00$, factor/cancel or rationalize; if $\\tfrac{\\infty}{\\infty}$, divide by the highest power.", example: "Example: $\\lim_{x\\to2}\\dfrac{x^2-4}{x-2} = \\lim (x+2) = 4$." },
      { title: "Limits at infinity", body: "Only the highest-power terms matter; horizontal asymptotes come from comparing degrees.", example: "Example: $\\lim_{x\\to\\infty}\\dfrac{3x^2-x}{5x^2+7}=\\tfrac35$." },
      { title: "Continuity", body: "At $x=c$: $f(c)$ exists, $\\lim_{x\\to c}f(x)$ exists, and they're equal. Otherwise there's a hole, jump, or asymptote.", example: "Example: $f(x)=\\tfrac{x^2-1}{x-1}$ has a removable discontinuity at $x=1$." },
      { title: "Squeeze theorem & IVT", body: "If $g\\le f\\le h$ near $c$ and the bounds converge to $L$, so does $f$. IVT guarantees a root between sign changes.", example: "Example: $\\lim_{x\\to0} x^2\\sin\\tfrac1x=0$ is squeezed between $\\pm x^2$." }
    ],
    checks: [
      { q: "$\\lim_{x\\to1} (2x^2-3x+5)$", choices: ["$4$", "$2$", "$5$", "DNE"], answer: "$4$", explain: "Substitute 1: $2-3+5=4$." },
      { q: "$\\lim_{x\\to5}\\dfrac{x^2-25}{x-5}=$", choices: ["$10$", "$0$", "$5$", "DNE"], answer: "$10$", explain: "$x+5$, then substitute 5." },
      { q: "$\\lim_{x\\to0}\\dfrac{\\sin x}{x}=$", choices: ["$1$", "$0$", "DNE", "$\\infty$"], answer: "$1$", explain: "The classic trig limit." },
      { q: "$\\lim_{x\\to\\infty} \\dfrac{2x^3+x}{4x^3}=$", choices: ["$\\tfrac{1}{2}$", "$2$", "$0$", "$\\infty$"], answer: "$\\tfrac{1}{2}$", explain: "Ratio of leading coefficients." },
      { q: "If $g(x)\\le f(x)\\le h(x)$ and $\\lim g=\\lim h=3$, then $\\lim f=$", choices: ["$3$", "DNE", "$\\ge3$", "$0$"], answer: "$3$", explain: "Squeeze theorem." }
    ],
    formulas: [
      { name: "Special limits", tex: "\\lim_{x\\to0}\\frac{\\sin x}{x}=1,\\;\\;\\lim_{x\\to0}\\frac{1-\\cos x}{x}=0" }
    ]
  },
  {
    id: 2, name: "Derivatives: Definition & Basic Rules",
    blurb: "Differentiate power, constant multiple, sum, product, and quotient rules.",
    concepts: [
      { title: "Definition", body: "$f'(x)=\\lim_{h\\to0}\\tfrac{f(x+h)-f(x)}{h}$ — the slope of the tangent. Compute with clean functions.", example: "Example: $f(x)=x^2$: $\\lim\\tfrac{(x+h)^2-x^2}{h}=\\lim(2x+h)=2x$." },
      { title: "Power rule & constants", body: "$\\frac{d}{dx}x^n=nx^{n-1}$; constants differentiate to $0$; $\\frac{d}{dx}cf(x)=cf'(x)$.", example: "Example: $\\frac{d}{dx}(5x^3-7)=15x^2$." },
      { title: "Sum & product rule", body: "Sum: $(f+g)'=f'+g'$. Product: $(fg)'=f'g+fg'$ — headtimes-tail, tail-times-head.", example: "Example: $\\frac{d}{dx}(x^2\\cdot x^3)=2x\\cdot x^3 + x^2 \\cdot 3x^2=5x^4$ (matches power rule)." },
      { title: "Quotient rule", body: "$\\left(\\tfrac{f}{g}\\right)'=\\tfrac{f'g-fg'}{g^2}$ — low d-high minus high d-low over the square of what's below.", example: "Example: $\\dfrac{d}{dx}\\dfrac{x^2}{x+1}$: $\\dfrac{2x(x+1)-x^2(1)}{(x+1)^2}=\\dfrac{x^2+2x}{(x+1)^2}$." }
    ],
    checks: [
      { q: "$\\frac{d}{dx}(x^5)$", choices: ["$5x^4$", "$x^4$", "$5x^5$", "$6x^4$"], answer: "$5x^4$", explain: "Power rule." },
      { q: "$\\frac{d}{dx}(7x^4-2x)=$", choices: ["$28x^3-2$", "$28x^3$", "$7x^3-2$", "$4x^3-2$"], answer: "$28x^3-2$", explain: "Differentiate term by term." },
      { q: "If $y=x\\cdot \\sin x$, then $y'=$", choices: ["$\\sin x + x\\cos x$", "$\\cos x$", "$x\\cos x$", "$\\sin x - x\\cos x$"], answer: "$\\sin x + x\\cos x$", explain: "Product rule." },
      { q: "$\\frac{d}{dx}\\dfrac{x}{x+1}$ equals", choices: ["$\\dfrac{1}{(x+1)^2}$", "$\\dfrac{x-1}{(x+1)^2}$", "$\\dfrac{x}{x+1}$", "$1$"], answer: "$\\dfrac{1}{(x+1)^2}$", explain: "$\\frac{(x+1)-x}{(x+1)^2}$." },
      { q: "Slope of the tangent to $y=x^3$ at $x=2$?", choices: ["$12$", "$6$", "$8$", "$3$"], answer: "$12$", explain: "$y'=3x^2=3\\cdot4$." }
    ],
    formulas: [
      { name: "Power rule", tex: "\\frac{d}{dx}x^n=nx^{n-1}" },
      { name: "Product rule", tex: "(fg)'=f'g+fg'" },
      { name: "Quotient rule", tex: "\\left(\\frac{f}{g}\\right)'=\\frac{f'g-fg'}{g^2}" }
    ]
  },
  {
    id: 3, name: "Derivatives: Composite & Special Functions",
    blurb: "Chain rule, derivatives of trig, exponential, and logarithmic functions, implicit differentiation.",
    concepts: [
      { title: "Chain rule", body: "$\\frac{d}{dx}f(g(x))=f'(g(x))\\,g'(x)$ — differentiate outside, times the derivative of the inside.", example: "Example: $\\frac{d}{dx}(3x+1)^4=4(3x+1)^3\\cdot3=12(3x+1)^3$." },
      { title: "Trig derivatives", body: "$\\sin\\to\\cos$, $\\cos\\to-\\sin$, $\\tan\\to\\sec^2$.", example: "Example: $\\frac{d}{dx}\\cos(2x^{2})=-\\sin(2x^{2})\\cdot4x$." },
      { title: "Exponential & log derivatives", body: "$\\frac{d}{dx}e^{u}=e^u u'$; $\\frac{d}{dx}\\ln u=\\tfrac{u'}{u};\\;\\frac{d}{dx}a^u=a^u\\ln a\\cdot u'$.", example: "Example: $\\frac{d}{dx}e^{3x}=3e^{3x}$." },
      { title: "Implicit differentiation", body: "Differentiate both sides treating $y$ as $y(x)$: $\\frac{d}{dx}\\left[y^n\\right]=nx^{n-1}\\cdot y'$.", example: "Example: $x^2+y^2=25 \\Rightarrow 2x+2yy'=0 \\Rightarrow y'=-\\tfrac{x}{y}$." }
    ],
    checks: [
      { q: "$\\frac{d}{dx}\\sin(5x)$", choices: ["$5\\cos 5x$", "$\\cos 5x$", "$-5\\cos 5x$", "$5\\sin 5x$"], answer: "$5\\cos 5x$", explain: "Chain rule with trig." },
      { q: "$\\frac{d}{dx}\\,e^{-2x}$", choices: ["$-2e^{-2x}$", "$e^{-2x}$", "$2e^{-2x}$", "$-2xe^{-2x}$"], answer: "$-2e^{-2x}$", explain: "$u=-2x$ has $u'=-2$." },
      { q: "$\\frac{d}{dx}\\,(2x+1)^{10}$", choices: ["$20(2x+1)^{9}$", "$10(2x+1)^{9}$", "$10(2x+1)^{10}$", "$20(2x+1)^{9}\\cdot2$"], answer: "$20(2x+1)^{9}$", explain: "Chain: outer $10u^9$ × $u'=2$." },
      { q: "Differentiate $x^2+y^2=16$ implicitly.", choices: ["$y'=-\\tfrac{x}{y}$", "$y'=\\tfrac{x}{y}$", "$y'=-\\tfrac{y}{x}$", "$y'=\\tfrac{y}{x}$"], answer: "$y'=-\\tfrac{x}{y}$", explain: "Two $yy'$ terms then divide." },
      { q: "$\\frac{d}{dx}\\ln(x^2+1)=$", choices: ["$\\dfrac{2x}{x^2+1}$", "$\\dfrac{1}{x^2+1}$", "$2x\\ln(x^2+1)$", "$\\dfrac{x}{x^2+1}$"], answer: "$\\dfrac{2x}{x^2+1}$", explain: "$u'=2x$." }
    ],
    formulas: [
      { name: "Chain rule", tex: "\\frac{d}{dx}f(g(x))=f'(g(x))\\,g'(x)" },
      { name: "Log rule", tex: "\\frac{d}{dx}\\ln u=\\frac{u'}{u}" }
    ]
  },
  {
    id: 4, name: "Applications of Derivatives",
    blurb: "Related rates, optimization, curve analysis, and L'Hôpital's rule.",
    concepts: [
      { title: "Tangent lines & rates", body: "Tangent line at $(a,f(a))$: $y=f(a)+f'(a)(x-a)$. Related rates: differentiate the constraint w.r.t. time.", example: "Example: $x^2+y^2=50$ with $x=5, dx/dt=3$ ⇒ $2x\\tfrac{dx}{dt}+2y\\tfrac{dy}{dt}=0 \\Rightarrow \\tfrac{dy}{dt}=-\\tfrac{5y\\cdot3}{y\\cdot10}=-3$ (when $y=5$)." },
      { title: "Critical numbers & extrema", body: "Critical numbers: $f'(x)=0$ or undefined. First-derivative test decides if max/min.", example: "Example: $f(x)=x^3-3x$ has critical $x=\\pm1$: max at $-1$, min at $1$." },
      { title: "Concavity & inflection", body: "$f''>0$: concave up (smiles); $f''<0$: concave down. Inflection where concavity changes.", example: "Example: $y=x^3$ has an inflection point at $x=0$." },
      { title: "Optimization", body: "Write the objective in one variable using a constraint, then differentiate and find criticals.", example: "Example: max area of a rectangle with perimeter 40 → square $10\\times10$." }
    ],
    checks: [
      { q: "Critical points of $f(x)=x^2-4x$", choices: ["$x=2$", "$x=-2$", "$x=4$", "none"], answer: "$x=2$", explain: "$f'=2x-4=0$." },
      { q: "If $y=x^3$, the function is concave…", choices: ["up for $x>0$, down for $x<0$", "up everywhere", "down everywhere", "up for $x<0$, down for $x>0$"], answer: "up for $x>0$, down for $x<0$", explain: "$y''=6x$." },
      { q: "$\\lim_{x\\to0}\\dfrac{\\sin x}{x}$ by L'Hôpital is", choices: ["$1$", "0", "$\\infty$", "DNE"], answer: "$1$", explain: "$\\tfrac{\\cos x}{1}\\to1$." },
      { q: "Tangent line to $y=x^2$ at $x=3$", choices: ["$y=6x-9$", "$y=6x+9$", "$y=3x-9$", "$y=2x$"], answer: "$y=6x-9$", explain: "$m=6$, passes through $(3,9)$." },
      { q: "What maximizes the product of two numbers summing to 12?", choices: ["$6$ and $6$", "$4$ and $8$", "$2$ and $10$", "$3$ and $9$"], answer: "$6$ and $6$", explain: "By AM-GM, equal numbers maximize." }
    ],
    formulas: [
      { name: "Tangent line", tex: "y-f(a)=f'(a)(x-a)" },
      { name: "L'Hôpital's rule", tex: "\\lim\\frac{f}{g}=\\lim\\frac{f'}{g'}\\;(\\tfrac00\\text{ or }\\tfrac{\\infty}{\\infty})" }
    ]
  },
  {
    id: 5, name: "Integrals: Antiderivatives & Rules",
    blurb: "Find antiderivatives, apply u-substitution, and use the Fundamental Theorem.",
    concepts: [
      { title: "Antiderivatives", body: "$\\int x^n dx = \\tfrac{x^{n+1}}{n+1}+C$ for $n\\ne-1$; remember $+C$.", example: "Example: $\\int 3x^2 dx = x^3+C$." },
      { title: "u-Substitution", body: "Rewrite so that $g'(x)$ sits next to $g(x)$: $\\int f(g)\\,g'\\,dx = F(g)+C$.", example: "Example: $\\int 2x\\sqrt{x^2+1}dx$: $u=x^2+1$, $du=2x\\,dx$ → $\\tfrac{2}{3}(x^2+1)^{3/2}+C$." },
      { title: "Fundamental Theorem", body: "$\\int_a^b f'(x)dx=f(b)-f(a)$ — the definite integral of the derivative is the net change.", example: "Example: $\\int_0^3 6x^2 dx = 2x^3\\Big|_0^3=54$." },
      { title: "Area & accumulation", body: "The integral accumulates $f(x)\\,dx$ slices underneath the curve. Negative area flips below the axis.", example: "Example: $\\int_0^{\\pi}\\sin x\\,dx = 2$." }
    ],
    checks: [
      { q: "$\\int 4x^3\\,dx$", choices: ["$x^4+C$", "$4x^4+C$", "$12x^2+C$", "$x^4$"], answer: "$x^4+C$", explain: "Reversing the power rule." },
      { q: "$\\int e^{2x}\\,dx$", choices: ["$\\tfrac{1}{2}e^{2x}+C$", "$e^{2x}+C$", "$2e^{2x}+C$", "$\\tfrac{e^{2x}}{2x}+C$"], answer: "$\\tfrac{1}{2}e^{2x}+C$", explain: "$u=2x$." },
      { q: "$\\int_0^2 (3x^2)\\,dx$", choices: ["$8$", "$4$", "$6$", "$12$"], answer: "$8$", explain: "$x^3\\Big|_0^2=8$." },
      { q: "$\\int_1^e \\tfrac{1}{x}\\,dx$", choices: ["$1$", "$e-1$", "$\\ln e$", "$0$"], answer: "$1$", explain: "$\\ln x\\big|_1^e=1-0$." },
      { q: "$\\int \\cos(3x)\\,dx$", choices: ["$\\tfrac{1}{3}\\sin 3x+C$", "$3\\sin3x+C$", "$\\sin3x+C$", "$-\\tfrac13\\sin3x+C$"], answer: "$\\tfrac{1}{3}\\sin 3x+C$", explain: "$u=3x$." }
    ],
    formulas: [
      { name: "Power rule (integral)", tex: "\\int x^n dx=\\frac{x^{n+1}}{n+1}+C" },
      { name: "Fundamental Theorem of Calculus", tex: "\\int_a^b f'(x)\\,dx=f(b)-f(a)" }
    ]
  },
  {
    id: 6, name: "Applications of Integrals",
    blurb: "Area between curves, motion from velocity, average value, and volumes of revolution.",
    concepts: [
      { title: "Area between curves", body: "$A=\\int_a^b (\\text{top}-\\text{bottom})\\,dx$; find intersection limits first.", example: "Example: between $y=x$ and $y=x^2$ on $[0,1]$: $\\int_0^1 (x-x^2)dx=\\tfrac16$." },
      { title: "Motion", body: "Position is the integral of velocity: $s(t)=\\int v(t)\\,dt$; displacement vs. distance differ when $v$ changes sign.", example: "Example: $v(t)=6t$, from 0 to 2: displacement 12." },
      { title: "Average value", body: "$f_{\\text{avg}}=\\tfrac{1}{b-a}\\int_a^b f(x)\\,dx$ over $[a,b]$.", example: "Example: $f(x)=x^2$ on $[0,3]$: avg $=\\tfrac13\\cdot9=3$." },
      { title: "Volumes of revolution", body: "Disk: $V=\\pi\\int_a^b [f(x)]^2\\,dx$; washer: subtract the inner radius.", example: "Example: revolve $y=x$ on $[0,2]$: $V=\\pi\\int_0^2x^2dx=\\tfrac{8\\pi}{3}$." }
    ],
    checks: [
      { q: "Area between $y=x$ and $y=x^2$ from 0 to 1", choices: ["$\\tfrac{1}{6}$", "$\\tfrac{1}{2}$", "$\\tfrac{1}{3}$", "1"], answer: "$\\tfrac{1}{6}$", explain: "$\\int_0^1(x-x^2)=\\tfrac12-\\tfrac13$." },
      { q: "A particle moves with $v(t)=4t$. Distance in the first 2 seconds?", choices: ["$8$", "$4$", "$16$", "$2$"], answer: "$8$", explain: "$\\int_0^2 4t\\,dt=2t^2\\big|_0^2=8$ (velocity stays positive)." },
      { q: "Average value of $f(x)=2x$ on $[0,4]$", choices: ["$4$", "$2$", "$8$", "$16$"], answer: "$4$", explain: "$\\tfrac14\\int_0^4 2x\\,dx=\\tfrac14\\cdot16=4$." },
      { q: "Volume when $y=1$ on $[0,3]$ is revolved about the $x$-axis", choices: ["$3\\pi$", "$\\pi$", "$9\\pi$", "$6\\pi$"], answer: "$3\\pi$", explain: "$\\pi\\int_0^3 1^2dx=3\\pi$." },
      { q: "$\\int_0^{\\pi} \\sin x\\,dx$ equals", choices: ["$2$", "$0$", "$\\pi$", "$1$"], answer: "$2$", explain: "$-\\cos x\\big|_0^{\\pi}=1+1$." }
    ],
    formulas: [
      { name: "Area between curves", tex: "A=\\int_a^b \\big(f_{\\text{top}}-f_{\\text{bottom}}\\big)\\,dx" },
      { name: "Average value", tex: "f_{avg}=\\frac{1}{b-a}\\int_a^b f(x)\\,dx" },
      { name: "Disk method", tex: "V=\\pi\\int_a^b \\big[f(x)\\big]^2\\,dx" }
    ]
  },
  {
    id: 7, name: "Differential Equations",
    blurb: "Separable ODEs, exponential growth models, and slope fields.",
    concepts: [
      { title: "Separable equations", body: "Move all $y$ terms to one side and all $x$ terms to the other, then integrate both sides.", example: "Example: $\\tfrac{dy}{dx}=\\tfrac{x}{y} \\Rightarrow y\\,dy=x\\,dx \\Rightarrow \\tfrac{y^2}{2}=\\tfrac{x^2}{2}+C$." },
      { title: "Growth & decay models", body: "$\\tfrac{dP}{dt}=kP \\Rightarrow P=P_0e^{kt}$; negative $k$ decays.", example: "Example: a half-life model decays by $e^{-kt}$ → $P=P_0 e^{-kt}$." },
      { title: "Slope fields", body: "Plot tiny segments with slope $f(x,y)$ at each point to sketch solution curves.", example: "Example: $\\tfrac{dy}{dx}=y$ has upward-sloping segments where $y>0$." }
    ],
    checks: [
      { q: "General solution of $\\tfrac{dy}{dx}=2y$", choices: ["$y=Ce^{2x}$", "$y=2x+C$", "$y=x^2+C$", "$y=Ce^{-2x}$"], answer: "$y=Ce^{2x}$", explain: "Classic exponential form." },
      { q: "Solve $\\tfrac{dy}{dx}=x^2$.", choices: ["$y=\\tfrac{x^3}{3}+C$", "$y=2x+C$", "$y=\\tfrac{x^3}3$", "$y=x^2+C$"], answer: "$y=\\tfrac{x^3}{3}+C$", explain: "Take an antiderivative." },
      { q: "A population grows at $3\\%$ per year $(k=0.03)$. Model?", choices: ["$P=P_0e^{0.03t}$", "$P=3t$", "$P=P_0e^{-0.03t}$", "$P=1.03t$"], answer: "$P=P_0e^{0.03t}$", explain: "Continuous growth formula." },
      { q: "Separating $\\tfrac{dy}{dx}=\\tfrac{y}{x}$ gives…", choices: ["$y=Cx$", "$y=x+C$", "$y=C x^2$", "not separable"], answer: "$y=Cx$", explain: "$\\ln|y|=\\ln|x|+C$ ⇒ power-law." }
    ],
    formulas: [
      { name: "Exponential growth", tex: "\\frac{dP}{dt}=kP \\;\\Rightarrow\\; P=P_0e^{kt}" }
    ]
  },
  {
    id: 8, name: "Sequences, Series & Taylor Polynomials",
    blurb: "Convergence tests, power series radius, and Taylor approximations.",
    concepts: [
      { title: "Convergence tests", body: "Geometric: converges for $|r|<1$. $p$-series: converges for $p>1$. Ratio test: limit $|a_{n+1}/a_n|<L$.", example: "Example: $\\sum\\tfrac{1}{n^2}$ converges ($p=2$); $\\sum\\tfrac1n$ diverges." },
      { title: "Power series & radius", body: "Power series converge on an interval around the center; radius found via the ratio test.", example: "Example: $\\sum \\tfrac{x^n}{n!}$ converges for all $x$." },
      { title: "Taylor polynomials", body: "$T_n(x)=f(c)+f'(c)(x-c)+\\tfrac{f''(c)}{2!}(x-c)^2+\\cdots$", example: "Example: $e^x\\approx1+x+\\tfrac{x^2}{2}$ for small $x$." }
    ],
    checks: [
      { q: "The geometric series $\\sum 2^{-n}$…", choices: ["converges", "diverges", "equals 2", "has radius 0"], answer: "converges", explain: "$|r|=\\tfrac12<1$, sum = 1." },
      { q: "$\\sum\\tfrac{1}{n}$ (harmonic series)", choices: ["diverges", "converges to 1", "converges to 2", "converges to $e$"], answer: "diverges", explain: "It's a slow diverger — $p=1$ is the cutoff." },
      { q: "Radius of convergence of $\\sum\\tfrac{x^n}{n!}$", choices: ["$\\infty$", "$1$", "$0$", "$e$"], answer: "$\\infty$", explain: "Ratio test limit is 0 everywhere." },
      { q: "The 2nd-degree Taylor polynomial of $e^x$ at 0 is", choices: ["$1+x+\\tfrac{x^2}{2}$", "$x+\\tfrac{x^2}2$", "1", "$\\tfrac{x^2}{2}$"], answer: "$1+x+\\tfrac{x^2}{2}$", explain: "All derivatives at 0 are 1." }
    ],
    formulas: [
      { name: "Geometric series", tex: "\\sum_{n=0}^{\\infty} ar^n=\\frac{a}{1-r},\\quad|r|<1" },
      { name: "Taylor polynomial", tex: "T_n(x)=\\sum_{k=0}^{n}\\frac{f^{(k)}(c)}{k!}(x-c)^k" }
    ]
  },
  {
    id: 9, name: "Polar & Parametric Curve Calculus",
    blurb: "Differentiate parametric equations and integrate area in polar coordinates.",
    concepts: [
      { title: "Parametric derivatives", body: "For $x(t), y(t)$: $\\tfrac{dy}{dx}=\\tfrac{y'(t)}{x'(t)}$; second derivative needs another chain rule.", example: "Example: $x=t,\\;y=t^2$: $\\tfrac{dy}{dx}=\\tfrac{2t}{1}=2t$." },
      { title: "Polar area", body: "Area swept by $r(\\theta)$: $A=\\tfrac{1}{2}\\int_\\alpha^\\beta r^2\\,d\\theta$.", example: "Example: circle $r=2$: $A=\\tfrac12\\int_0^{2\\pi}4\\,d\\theta=4\\pi$." },
      { title: "Polar slope", body: "The slope of a polar curve at a point uses $\\tfrac{dy}{dx}=\\tfrac{r'\\sin\\theta+r\\cos\\theta}{r'\\cos\\theta-r\\sin\\theta}$.", example: "Example: for $r=\\theta$ at $\\theta=\\tfrac{\\pi}{4}$, compute $\\tfrac{dy}{dx}=1$." }
    ],
    checks: [
      { q: "$\\tfrac{dy}{dx}$ for $x=t^2, y=t^3$", choices: ["$\\tfrac{3t}{2}$", "$\\tfrac32 t^2$", "$3t$", "$2t$"], answer: "$\\tfrac{3t}{2}$", explain: "$\\tfrac{3t^2}{2t}$." },
      { q: "Area inside $r=1$ (unit circle)", choices: ["$\\pi$", "$2\\pi$", "$\\tfrac{\\pi}{2}$", "$4\\pi$"], answer: "$\\pi$", explain: "It's just a circle of radius 1." },
      { q: "Area inside $r=2$ (full circle)", choices: ["$4\\pi$", "$2\\pi$", "$16\\pi$", "$\\pi$"], answer: "$4\\pi$", explain: "$\\tfrac12\\int_0^{2\\pi}4\\,d\\theta$." },
      { q: "For $x=2t, y=t^2$, the slope at $t=2$ is", choices: ["$2$", "$1$", "$4$", "$8$"], answer: "$2$", explain: "$\\tfrac{2t}{2}=t$, so at $t=2$ slope $=2$." }
    ],
    formulas: [
      { name: "Parametric slope", tex: "\\frac{dy}{dx}=\\frac{dy/dt}{dx/dt}" },
      { name: "Polar area", tex: "A=\\frac{1}{2}\\int_{\\alpha}^{\\beta} r^2\\,d\\theta" }
    ]
  },
  {
    id: 10, name: "Advanced Integration",
    blurb: "Integration by parts, partial fractions, improper integrals, and AP-style techniques.",
    concepts: [
      { title: "Integration by parts", body: "$\\int u\\,dv=uv-\\int v\\,du$ — pick $u$ so its derivative simplifies (LIATE mnemonic).", example: "Example: $\\int x e^x dx = xe^x - \\int e^x dx = xe^x-e^x+C$." },
      { title: "Partial fractions", body: "Split a rational integrand into simple fractions: $\\tfrac{1}{x^2-1}=\\tfrac{1}{2}\\left(\\tfrac1{x-1}-\\tfrac1{x+1}\\right)$.", example: "Example: $\\int\\tfrac{dx}{x^2-1}=\\tfrac12\\ln\\left|\\tfrac{x-1}{x+1}\\right|+C$." },
      { title: "Improper integrals", body: "Infinite limits use $\\int_a^{\\infty}=\\lim_{b\\to\\infty}\\int_a^b$; converges to a finite value or diverges.", example: "Example: $\\int_1^\\infty\\tfrac{dx}{x^2}=1$ (converges)." }
    ],
    checks: [
      { q: "$\\int uu'\\,dx$ with $u=e^x$ gives…", choices: ["$\\tfrac{e^{2x}}{2}+C$", "$e^{2x}+C$", "$ue^x+C$", "$2e^{2x}+C$"], answer: "$\\tfrac{e^{2x}}{2}+C$", explain: "It's the power rule with $u=e^x$." },
      { q: "$\\int x\\,e^x dx$ (by parts) equals", choices: ["$xe^x-e^x+C$", "$\\tfrac{x^2}{2}e^x+C$", "$xe^x+C$", "$e^x(x-1)+C$"], answer: "$xe^x-e^x+C$", explain: "$u=x$, $dv=e^x dx$." },
      { q: "$\\int_1^{\\infty}\\tfrac{1}{x^2}\\,dx$ converges to", choices: ["$1$", "$\\infty$", "$0$", "$\\tfrac12$"], answer: "$1$", explain: "$-\\tfrac1x\\big|_1^{\\infty}=0+1$." },
      { q: "Which partial fraction split is correct for $\\tfrac{1}{x^2-4}$?", choices: ["$\\tfrac{1}{4}\\left(\\tfrac{1}{x-2}-\\tfrac{1}{x+2}\\right)$", "$\\tfrac12\\left(\\tfrac1{x+2}\\right)$", "$\\tfrac{1}{x-2}$", "$\\tfrac{1}{x+2}-\\tfrac1{x-2}$"], answer: "$\\tfrac{1}{4}\\left(\\tfrac{1}{x-2}-\\tfrac{1}{x+2}\\right)$", explain: "Solve the linear system: $A=\\tfrac14, B=-\\tfrac14$." }
    ],
    formulas: [
      { name: "Integration by parts", tex: "\\int u\\,dv=uv-\\int v\\,du" },
      { name: "Improper integral", tex: "\\int_a^{\\infty} f\\,dx=\\lim_{b\\to\\infty}\\int_a^b f\\,dx" }
    ]
  }
];

// ── Register in the global curriculum index ──────────────────
if (window.MA_CURRICULUM && Array.isArray(window.MA_CURRICULUM.courses)) {
  window.MA_CURRICULUM.courses.push(
    { id: 'precalc', name: 'Precalculus', short: 'PC', color: '#f472b6', units: window.__CURR_precalc },
    { id: 'calc',    name: 'Calculus',    short: 'CC', color: '#a78bfa', units: window.__CURR_calc }
  );
} else {
  // curriculum.js hasn't run yet (or order changed) — build the shell here too.
  window.MA_CURRICULUM = window.MA_CURRICULUM || {};
  window.MA_CURRICULUM.courses = window.MA_CURRICULUM.courses || [];
  window.MA_CURRICULUM.courses.push(
    { id: 'precalc', name: 'Precalculus', short: 'PC', color: '#f472b6', units: window.__CURR_precalc },
    { id: 'calc',    name: 'Calculus',    short: 'CC', color: '#a78bfa', units: window.__CURR_calc }
  );
}
if (window.MA_CURRICULUM.getCourse) {
  // ensure helper still works (no-op if already defined)
}
