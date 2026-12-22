/* MathAssist — Learn curriculum
 * Test-aligned units for Algebra 1, Geometry, and Algebra 2.
 * Each unit: { id, name, blurb, concepts[{title,body,example}], checks[{q,choices,answer,explain}], formulas[{name,tex}] }
 * All math is written with single-$ LaTeX so MathJax renders it.
 */
window.__CURR_alg1 = [
  {
    id: 1, name: "Algebra Foundations",
    blurb: "Operate on signed numbers, follow order of operations, and simplify expressions.",
    concepts: [
      { title: "Integer operations", body: "Adding numbers with the <b>same sign</b> keeps the sign; with <b>different signs</b> you subtract and take the sign of the larger magnitude. Subtracting is adding the opposite: $a-b=a+(-b)$.", example: "Example: $-7+3$.<br>Different signs, so $7-3=4$, keep the sign of $-7$.<br>Answer: $-4$." },
      { title: "Order of operations (PEMDAS)", body: "Evaluate in order: <b>P</b>arentheses, <b>E</b>xponents, <b>M</b>ultiply/<b>D</b>ivide (left to right), then <b>A</b>dd/<b>S</b>ubtract (left to right).", example: "Example: $2+3\\times 4^2$.<br>Exponent: $4^2=16$.<br>Multiply: $3\\times 16=48$.<br>Add: $2+48=50$." },
      { title: "Evaluating & like terms", body: "To <b>evaluate</b>, substitute the value and simplify. To simplify, combine <b>like terms</b> (same variable and power) by adding coefficients.", example: "Example: $3x+5x-2$.<br>$3x+5x=8x$.<br>Answer: $8x-2$." }
    ],
    checks: [
      { q: "Evaluate $-8 + 5$.", choices: ["$-3$", "$3$", "$-13$", "$13$"], answer: "$-3$", explain: "Different signs: $8-5=3$, keep the negative." },
      { q: "Evaluate $-6 - (-4)$.", choices: ["$-2$", "$-10$", "$2$", "$10$"], answer: "$-2$", explain: "Subtracting $-4$ adds $4$: $-6+4=-2$." },
      { q: "Simplify $4 + 2 \\times 3^2$.", choices: ["$22$", "$54$", "$36$", "$18$"], answer: "$22$", explain: "$3^2=9$, $2\\times9=18$, $4+18=22$." },
      { q: "Combine like terms: $7x - 3 + 2x + 8$.", choices: ["$9x + 5$", "$9x + 11$", "$5x + 5$", "$14x$"], answer: "$9x + 5$", explain: "$7x+2x=9x$ and $-3+8=5$." },
      { q: "Evaluate $2a - b$ when $a = 5$ and $b = -3$.", choices: ["$13$", "$7$", "$10$", "$-13$"], answer: "$13$", explain: "$2(5)-(-3)=10+3=13$." }
    ],
    formulas: [{ name: "Distributive property", tex: "a(b+c)=ab+ac" }]
  },
  {
    id: 2, name: "Solving Equations & Inequalities",
    blurb: "Solve multi-step linear equations and inequalities, including variables on both sides.",
    concepts: [
      { title: "Inverse operations", body: "Undo what is done to the variable, doing the <b>same thing to both sides</b>. Reverse PEMDAS: undo add/subtract first, then multiply/divide.", example: "Example: $3x+4=19$.<br>Subtract 4: $3x=15$.<br>Divide by 3: $x=5$." },
      { title: "Variables on both sides", body: "Collect variable terms on one side and constants on the other, then isolate.", example: "Example: $5x-2=2x+7$.<br>Subtract $2x$: $3x-2=7$.<br>Add 2: $3x=9$, so $x=3$." },
      { title: "Inequalities", body: "Solve like equations, but <b>flip the inequality sign</b> when you multiply or divide by a negative.", example: "Example: $-2x<6$.<br>Divide by $-2$ and flip: $x>-3$." }
    ],
    checks: [
      { q: "Solve $2x + 7 = 15$.", choices: ["$x = 4$", "$x = 11$", "$x = 4.5$", "$x = -4$"], answer: "$x = 4$", explain: "$2x=8$, so $x=4$." },
      { q: "Solve $\\dfrac{x}{3} - 2 = 4$.", choices: ["$x = 18$", "$x = 6$", "$x = 2$", "$x = 14$"], answer: "$x = 18$", explain: "$\\frac{x}{3}=6$, so $x=18$." },
      { q: "Solve $4x - 5 = x + 7$.", choices: ["$x = 4$", "$x = 3$", "$x = 2$", "$x = 12$"], answer: "$x = 4$", explain: "$3x=12$, so $x=4$." },
      { q: "Solve $-3x > 12$.", choices: ["$x < -4$", "$x > -4$", "$x < 4$", "$x > 4$"], answer: "$x < -4$", explain: "Divide by $-3$ and flip the sign." },
      { q: "Solve $2(x - 3) = 10$.", choices: ["$x = 8$", "$x = 5$", "$x = 2$", "$x = 6.5$"], answer: "$x = 8$", explain: "$2x-6=10$, $2x=16$, $x=8$." }
    ],
    formulas: []
  },
  {
    id: 3, name: "Working with Units",
    blurb: "Convert units, work with rates, and use dimensional analysis to check answers.",
    concepts: [
      { title: "Unit rates", body: "A <b>unit rate</b> compares a quantity to one unit of another, e.g. miles per <b>one</b> hour. Divide to find it.", example: "Example: 150 miles in 3 hours.<br>$150\\div 3 = 50$.<br>Rate: $50$ mph." },
      { title: "Dimensional analysis", body: "Multiply by conversion factors written as fractions so unwanted units <b>cancel</b>.", example: "Example: convert 5 ft to inches.<br>$5\\text{ ft}\\times\\dfrac{12\\text{ in}}{1\\text{ ft}}=60$ in." },
      { title: "Converting rates", body: "Chain conversion factors to convert compound units like mph to ft/s.", example: "Example: 60 mph to ft/min.<br>$60\\times 5280 \\div 60 = 5280$ ft/min." }
    ],
    checks: [
      { q: "A car travels 240 miles in 4 hours. What is the unit rate?", choices: ["$60$ mph", "$40$ mph", "$960$ mph", "$60$ miles"], answer: "$60$ mph", explain: "$240\\div4=60$ miles per hour." },
      { q: "Convert 3 feet to inches.", choices: ["$36$ in", "$15$ in", "$30$ in", "$0.25$ in"], answer: "$36$ in", explain: "$3\\times12=36$." },
      { q: "Convert 2000 meters to kilometers.", choices: ["$2$ km", "$20$ km", "$0.2$ km", "$200$ km"], answer: "$2$ km", explain: "$2000\\div1000=2$." },
      { q: "12 apples cost \\$6. What is the price per apple?", choices: ["\\$0.50", "\\$2.00", "\\$72", "\\$0.20"], answer: "\\$0.50", explain: "$6\\div12=0.50$." },
      { q: "A faucet fills 5 gallons in 2 minutes. Rate in gallons/min?", choices: ["$2.5$", "$10$", "$0.4$", "$7$"], answer: "$2.5$", explain: "$5\\div2=2.5$ gallons per minute." }
    ],
    formulas: [{ name: "Unit rate", tex: "\\text{rate}=\\dfrac{\\text{quantity}}{\\text{unit of measure}}" }]
  },
  {
    id: 4, name: "Linear Equations & Graphs",
    blurb: "Find slope, plot lines, and read intercepts from equations and graphs.",
    concepts: [
      { title: "Slope", body: "Slope measures steepness: $m=\\dfrac{\\text{rise}}{\\text{run}}=\\dfrac{y_2-y_1}{x_2-x_1}$. Positive rises left-to-right; negative falls.", example: "Example: points $(1,2)$ and $(3,8)$.<br>$m=\\dfrac{8-2}{3-1}=\\dfrac{6}{2}=3$." },
      { title: "Intercepts", body: "The <b>$y$-intercept</b> is where $x=0$; the <b>$x$-intercept</b> is where $y=0$.", example: "Example: $2x+y=6$.<br>$x=0\\Rightarrow y=6$.<br>$y=0\\Rightarrow x=3$." },
      { title: "Graphing a line", body: "Plot the $y$-intercept, then use the slope (rise over run) to find a second point.", example: "Example: $y=2x+1$.<br>Start at $(0,1)$, go up 2 and right 1 to $(1,3)$." }
    ],
    checks: [
      { q: "Find the slope through $(2,3)$ and $(6,11)$.", choices: ["$2$", "$\\tfrac{1}{2}$", "$4$", "$-2$"], answer: "$2$", explain: "$\\frac{11-3}{6-2}=\\frac{8}{4}=2$." },
      { q: "What is the $y$-intercept of $y = 3x - 5$?", choices: ["$-5$", "$3$", "$5$", "$0$"], answer: "$-5$", explain: "The constant term is the $y$-intercept." },
      { q: "Find the $x$-intercept of $y = 2x - 8$.", choices: ["$4$", "$-8$", "$8$", "$2$"], answer: "$4$", explain: "Set $y=0$: $2x=8$, $x=4$." },
      { q: "A horizontal line has slope...", choices: ["$0$", "undefined", "$1$", "$-1$"], answer: "$0$", explain: "No rise, so slope $=0$." },
      { q: "Find slope through $(0,4)$ and $(2,0)$.", choices: ["$-2$", "$2$", "$-\\tfrac{1}{2}$", "$4$"], answer: "$-2$", explain: "$\\frac{0-4}{2-0}=-2$." }
    ],
    formulas: [{ name: "Slope", tex: "m=\\dfrac{y_2-y_1}{x_2-x_1}" }]
  },
  {
    id: 5, name: "Forms of Linear Equations",
    blurb: "Move fluently between slope-intercept, point-slope, and standard form.",
    concepts: [
      { title: "Slope-intercept form", body: "$y=mx+b$ shows slope $m$ and $y$-intercept $b$ directly.", example: "Example: slope 4, intercept $-2$.<br>$y=4x-2$." },
      { title: "Point-slope form", body: "$y-y_1=m(x-x_1)$ builds a line from a slope and one point.", example: "Example: slope 3 through $(1,5)$.<br>$y-5=3(x-1)$." },
      { title: "Standard form", body: "$Ax+By=C$ with integer $A,B,C$. Convert by clearing fractions and moving terms.", example: "Example: $y=2x+3 \\Rightarrow -2x+y=3 \\Rightarrow 2x-y=-3$." }
    ],
    checks: [
      { q: "Write slope $5$, $y$-intercept $-1$ in slope-intercept form.", choices: ["$y = 5x - 1$", "$y = -x + 5$", "$y = 5x + 1$", "$y = -5x - 1$"], answer: "$y = 5x - 1$", explain: "$y=mx+b$ with $m=5$, $b=-1$." },
      { q: "Point-slope form through $(2,3)$ with slope $4$:", choices: ["$y - 3 = 4(x - 2)$", "$y - 2 = 4(x - 3)$", "$y + 3 = 4(x + 2)$", "$y = 4x + 3$"], answer: "$y - 3 = 4(x - 2)$", explain: "$y-y_1=m(x-x_1)$." },
      { q: "What is the slope of $3x + 4y = 12$?", choices: ["$-\\tfrac{3}{4}$", "$\\tfrac{3}{4}$", "$3$", "$-4$"], answer: "$-\\tfrac{3}{4}$", explain: "Solve for $y$: $y=-\\frac{3}{4}x+3$." },
      { q: "Convert $y = \\tfrac{1}{2}x + 4$ to standard form.", choices: ["$x - 2y = -8$", "$x + 2y = 8$", "$2x - y = 4$", "$x - 2y = 8$"], answer: "$x - 2y = -8$", explain: "Multiply by 2: $2y=x+8$, so $x-2y=-8$." },
      { q: "A line through $(0,2)$ with slope $-3$ is:", choices: ["$y = -3x + 2$", "$y = 3x + 2$", "$y = -3x - 2$", "$y = 2x - 3$"], answer: "$y = -3x + 2$", explain: "Intercept 2, slope $-3$." }
    ],
    formulas: [{ name: "Slope-intercept", tex: "y=mx+b" }, { name: "Point-slope", tex: "y-y_1=m(x-x_1)" }]
  },
  {
    id: 6, name: "Systems of Equations",
    blurb: "Solve systems by graphing, substitution, and elimination.",
    concepts: [
      { title: "What a solution means", body: "A solution $(x,y)$ satisfies <b>both</b> equations — graphically, the point where the lines cross.", example: "Example: lines crossing at $(2,1)$ means $x=2$, $y=1$ solves both." },
      { title: "Substitution", body: "Solve one equation for a variable, then substitute into the other.", example: "Example: $y=x+1$ and $2x+y=7$.<br>$2x+(x+1)=7$, $3x=6$, $x=2$, $y=3$." },
      { title: "Elimination", body: "Add or subtract equations (scaling first if needed) to cancel a variable.", example: "Example: $x+y=5$, $x-y=1$.<br>Add: $2x=6$, $x=3$, then $y=2$." }
    ],
    checks: [
      { q: "Solve: $y = 2x$ and $x + y = 9$.", choices: ["$(3, 6)$", "$(6, 3)$", "$(3, 3)$", "$(9, 0)$"], answer: "$(3, 6)$", explain: "$x+2x=9$, $x=3$, $y=6$." },
      { q: "Solve by elimination: $x + y = 10$, $x - y = 2$.", choices: ["$(6, 4)$", "$(4, 6)$", "$(5, 5)$", "$(8, 2)$"], answer: "$(6, 4)$", explain: "Add: $2x=12$, $x=6$, $y=4$." },
      { q: "Two parallel lines form a system with how many solutions?", choices: ["None", "One", "Two", "Infinitely many"], answer: "None", explain: "Parallel lines never intersect." },
      { q: "Solve: $y = x - 1$ and $y = 3x - 7$.", choices: ["$(3, 2)$", "$(2, 1)$", "$(1, 0)$", "$(4, 3)$"], answer: "$(3, 2)$", explain: "$x-1=3x-7$, $6=2x$, $x=3$, $y=2$." },
      { q: "If two equations describe the same line, the system has:", choices: ["Infinitely many solutions", "No solution", "Exactly one", "Exactly two"], answer: "Infinitely many solutions", explain: "Every point on the line works." }
    ],
    formulas: []
  },
  {
    id: 7, name: "Inequalities (Systems & Graphs)",
    blurb: "Graph linear inequalities and find the overlap region of a system.",
    concepts: [
      { title: "Graphing one inequality", body: "Graph the boundary line (<b>dashed</b> for $<,>$; <b>solid</b> for $\\le,\\ge$), then shade the side that makes it true.", example: "Example: $y>x+1$.<br>Dashed line $y=x+1$, shade above." },
      { title: "Test points", body: "Pick a point not on the line (often the origin) to decide which side to shade.", example: "Example: $y\\le 2x$.<br>Test $(0,1)$: $1\\le0$ is false, so shade the other side." },
      { title: "Systems of inequalities", body: "The solution is where <b>all</b> shaded regions overlap.", example: "Example: $y>0$ and $x>0$ overlap in the first quadrant." }
    ],
    checks: [
      { q: "The boundary of $y \\ge 2x + 1$ is drawn as a line that is:", choices: ["Solid", "Dashed", "Dotted", "Curved"], answer: "Solid", explain: "$\\ge$ includes the boundary, so solid." },
      { q: "For $y < x - 3$ you shade:", choices: ["Below the line", "Above the line", "On the line", "Everywhere"], answer: "Below the line", explain: "$y$ less than means below." },
      { q: "Is $(0,0)$ a solution of $y \\le -x + 2$?", choices: ["Yes", "No", "Only on boundary", "Cannot tell"], answer: "Yes", explain: "$0\\le 2$ is true." },
      { q: "The solution set of a system of inequalities is the region where they:", choices: ["Overlap", "Are parallel", "Cross once", "Never meet"], answer: "Overlap", explain: "All conditions must hold at once." },
      { q: "Which point satisfies $y > x$?", choices: ["$(1, 4)$", "$(4, 1)$", "$(2, 2)$", "$(5, 0)$"], answer: "$(1, 4)$", explain: "$4>1$ is true." }
    ],
    formulas: []
  },
  {
    id: 8, name: "Functions",
    blurb: "Use function notation, find domain and range, and evaluate functions.",
    concepts: [
      { title: "What is a function?", body: "A function assigns <b>exactly one</b> output to each input. The vertical line test checks this on a graph.", example: "Example: $\\{(1,2),(2,3)\\}$ is a function; $\\{(1,2),(1,5)\\}$ is not." },
      { title: "Function notation", body: "$f(x)$ means the output at input $x$. To evaluate, substitute.", example: "Example: $f(x)=2x+1$.<br>$f(3)=2(3)+1=7$." },
      { title: "Domain & range", body: "<b>Domain</b> = all valid inputs; <b>range</b> = all outputs.", example: "Example: $f(x)=\\sqrt{x}$ has domain $x\\ge0$, range $y\\ge0$." }
    ],
    checks: [
      { q: "If $f(x) = 3x - 4$, find $f(5)$.", choices: ["$11$", "$7$", "$15$", "$-1$"], answer: "$11$", explain: "$3(5)-4=11$." },
      { q: "Which relation is a function?", choices: ["$\\{(1,2),(2,4),(3,6)\\}$", "$\\{(1,2),(1,3)\\}$", "$\\{(2,1),(2,5)\\}$", "$\\{(0,0),(0,1)\\}$"], answer: "$\\{(1,2),(2,4),(3,6)\\}$", explain: "Each input maps to one output." },
      { q: "If $g(x) = x^2 + 1$, find $g(-2)$.", choices: ["$5$", "$-3$", "$3$", "$-5$"], answer: "$5$", explain: "$(-2)^2+1=4+1=5$." },
      { q: "What is the domain of $f(x) = \\dfrac{1}{x-3}$?", choices: ["all $x \\ne 3$", "all $x$", "$x > 3$", "$x \\ne 0$"], answer: "all $x \\ne 3$", explain: "Denominator can't be zero." },
      { q: "A graph passes the vertical line test. It represents:", choices: ["A function", "Not a function", "A circle", "Two functions"], answer: "A function", explain: "One output per input." }
    ],
    formulas: []
  },
  {
    id: 9, name: "Sequences",
    blurb: "Recognize arithmetic and geometric sequences and write their rules.",
    concepts: [
      { title: "Arithmetic sequences", body: "A <b>common difference</b> $d$ is added each term: $a_n=a_1+(n-1)d$.", example: "Example: $3,7,11,\\dots$ has $d=4$.<br>$a_5=3+4(4)=19$." },
      { title: "Geometric sequences", body: "A <b>common ratio</b> $r$ multiplies each term: $a_n=a_1\\cdot r^{\\,n-1}$.", example: "Example: $2,6,18,\\dots$ has $r=3$.<br>$a_4=2\\cdot3^3=54$." },
      { title: "Explicit vs recursive", body: "An <b>explicit</b> rule gives $a_n$ directly; a <b>recursive</b> rule gives $a_n$ from $a_{n-1}$.", example: "Example: $a_n=2n+1$ (explicit) vs $a_n=a_{n-1}+2$ (recursive)." }
    ],
    checks: [
      { q: "Find the next term: $5, 9, 13, 17, \\dots$", choices: ["$21$", "$20$", "$22$", "$19$"], answer: "$21$", explain: "Common difference is $4$." },
      { q: "What is the common ratio of $4, 12, 36, \\dots$?", choices: ["$3$", "$8$", "$4$", "$\\tfrac{1}{3}$"], answer: "$3$", explain: "$12\\div4=3$." },
      { q: "For $a_n = 2 + 3(n-1)$, find $a_4$.", choices: ["$11$", "$14$", "$8$", "$9$"], answer: "$11$", explain: "$2+3(3)=11$." },
      { q: "Is $1, 2, 4, 8, \\dots$ arithmetic or geometric?", choices: ["Geometric", "Arithmetic", "Neither", "Both"], answer: "Geometric", explain: "Each term is multiplied by $2$." },
      { q: "Find the 10th term of $3, 5, 7, \\dots$", choices: ["$21$", "$19$", "$23$", "$20$"], answer: "$21$", explain: "$a_{10}=3+2(9)=21$." }
    ],
    formulas: [{ name: "Arithmetic term", tex: "a_n=a_1+(n-1)d" }, { name: "Geometric term", tex: "a_n=a_1\\cdot r^{\\,n-1}" }]
  },
  {
    id: 10, name: "Absolute Value & Piecewise Functions",
    blurb: "Solve absolute value equations and read piecewise-defined functions.",
    concepts: [
      { title: "Absolute value", body: "$|x|$ is distance from zero, always $\\ge 0$. So $|x|=a$ (with $a>0$) gives <b>two</b> cases: $x=a$ or $x=-a$.", example: "Example: $|x|=5$.<br>$x=5$ or $x=-5$." },
      { title: "Absolute value equations", body: "Isolate the absolute value first, then split into two equations.", example: "Example: $|x-2|=3$.<br>$x-2=3$ or $x-2=-3$.<br>$x=5$ or $x=-1$." },
      { title: "Piecewise functions", body: "Different rules apply on different intervals. Use the rule matching the input.", example: "Example: $f(x)=x$ if $x\\ge0$, else $-x$.<br>$f(-4)=4$." }
    ],
    checks: [
      { q: "Evaluate $|-9|$.", choices: ["$9$", "$-9$", "$0$", "$18$"], answer: "$9$", explain: "Distance from zero is $9$." },
      { q: "Solve $|x| = 7$.", choices: ["$x = 7$ or $x = -7$", "$x = 7$", "$x = -7$", "no solution"], answer: "$x = 7$ or $x = -7$", explain: "Two values are 7 units from zero." },
      { q: "Solve $|x - 1| = 4$.", choices: ["$x = 5$ or $x = -3$", "$x = 5$ or $x = 3$", "$x = -5$ or $x = 3$", "$x = 4$"], answer: "$x = 5$ or $x = -3$", explain: "$x-1=\\pm4$." },
      { q: "Solve $|x| = -2$.", choices: ["No solution", "$x = -2$", "$x = 2$", "$x = 0$"], answer: "No solution", explain: "Absolute value can't be negative." },
      { q: "For $f(x)=2x$ if $x>0$ and $f(x)=x^2$ if $x\\le0$, find $f(-3)$.", choices: ["$9$", "$-6$", "$6$", "$-9$"], answer: "$9$", explain: "Use $x^2$ for $x\\le0$: $(-3)^2=9$." }
    ],
    formulas: []
  },
  {
    id: 11, name: "Exponents & Radicals",
    blurb: "Apply exponent rules and simplify radical expressions.",
    concepts: [
      { title: "Product & quotient rules", body: "$x^a\\cdot x^b=x^{a+b}$ and $\\dfrac{x^a}{x^b}=x^{a-b}$.", example: "Example: $x^2\\cdot x^5=x^{7}$." },
      { title: "Power & negative rules", body: "$(x^a)^b=x^{ab}$, $x^0=1$, and $x^{-a}=\\dfrac{1}{x^a}$.", example: "Example: $(x^3)^2=x^6$ and $2^{-3}=\\dfrac{1}{8}$." },
      { title: "Simplifying radicals", body: "Pull out perfect-square factors: $\\sqrt{ab}=\\sqrt{a}\\,\\sqrt{b}$.", example: "Example: $\\sqrt{50}=\\sqrt{25}\\sqrt{2}=5\\sqrt{2}$." }
    ],
    checks: [
      { q: "Simplify $x^4 \\cdot x^3$.", choices: ["$x^7$", "$x^{12}$", "$x$", "$x^1$"], answer: "$x^7$", explain: "Add exponents: $4+3=7$." },
      { q: "Simplify $(x^2)^5$.", choices: ["$x^{10}$", "$x^7$", "$x^{25}$", "$x^3$"], answer: "$x^{10}$", explain: "Multiply exponents: $2\\times5=10$." },
      { q: "Evaluate $3^{-2}$.", choices: ["$\\tfrac{1}{9}$", "$-9$", "$9$", "$-6$"], answer: "$\\tfrac{1}{9}$", explain: "$3^{-2}=\\frac{1}{3^2}=\\frac{1}{9}$." },
      { q: "Simplify $\\sqrt{72}$.", choices: ["$6\\sqrt{2}$", "$2\\sqrt{6}$", "$8\\sqrt{3}$", "$36\\sqrt{2}$"], answer: "$6\\sqrt{2}$", explain: "$\\sqrt{36\\cdot2}=6\\sqrt2$." },
      { q: "Evaluate $5^0$.", choices: ["$1$", "$0$", "$5$", "undefined"], answer: "$1$", explain: "Any nonzero base to the 0 power is 1." }
    ],
    formulas: [{ name: "Product of powers", tex: "x^a\\cdot x^b=x^{a+b}" }, { name: "Negative exponent", tex: "x^{-a}=\\dfrac{1}{x^a}" }]
  },
  {
    id: 12, name: "Exponential Growth & Decay",
    blurb: "Model growth and decay with exponential functions.",
    concepts: [
      { title: "Exponential functions", body: "$y=a\\cdot b^x$. If $b>1$ it <b>grows</b>; if $0<b<1$ it <b>decays</b>. $a$ is the starting value.", example: "Example: $y=100\\cdot2^x$ doubles each step from 100." },
      { title: "Growth & decay rates", body: "Growth: $b=1+r$; decay: $b=1-r$, where $r$ is the rate as a decimal.", example: "Example: 8% growth gives $b=1.08$, so $y=a(1.08)^x$." },
      { title: "Reading the model", body: "Substitute the time value for $x$ and evaluate.", example: "Example: $y=50(2)^x$ at $x=3$: $50\\cdot8=400$." }
    ],
    checks: [
      { q: "In $y = 200(1.05)^x$, the quantity is:", choices: ["Growing 5%", "Decaying 5%", "Growing 105%", "Constant"], answer: "Growing 5%", explain: "$b=1.05=1+0.05$." },
      { q: "In $y = 80(0.9)^x$, the base shows:", choices: ["10% decay", "10% growth", "90% growth", "9% decay"], answer: "10% decay", explain: "$0.9=1-0.10$." },
      { q: "Evaluate $y = 3(2)^x$ at $x = 4$.", choices: ["$48$", "$24$", "$16$", "$81$"], answer: "$48$", explain: "$3\\cdot2^4=3\\cdot16=48$." },
      { q: "A population of 500 grows 4% yearly. The model is:", choices: ["$y = 500(1.04)^x$", "$y = 500(0.04)^x$", "$y = 500(4)^x$", "$y = 500 + 1.04x$"], answer: "$y = 500(1.04)^x$", explain: "$b=1+0.04=1.04$." },
      { q: "Evaluate $y = 100(0.5)^x$ at $x = 3$.", choices: ["$12.5$", "$25$", "$50$", "$150$"], answer: "$12.5$", explain: "$100\\cdot(0.5)^3=100\\cdot0.125$." }
    ],
    formulas: [{ name: "Exponential model", tex: "y=a\\cdot b^{x}" }]
  },
  {
    id: 13, name: "Quadratics: Multiplying & Factoring",
    blurb: "Multiply binomials and factor quadratic expressions.",
    concepts: [
      { title: "Multiplying binomials (FOIL)", body: "Multiply <b>F</b>irst, <b>O</b>uter, <b>I</b>nner, <b>L</b>ast, then combine.", example: "Example: $(x+3)(x+2)=x^2+2x+3x+6=x^2+5x+6$." },
      { title: "Factoring trinomials", body: "For $x^2+bx+c$, find two numbers that multiply to $c$ and add to $b$.", example: "Example: $x^2+7x+12$.<br>$3\\cdot4=12$, $3+4=7$, so $(x+3)(x+4)$." },
      { title: "Special products", body: "Difference of squares: $a^2-b^2=(a+b)(a-b)$.", example: "Example: $x^2-9=(x+3)(x-3)$." }
    ],
    checks: [
      { q: "Expand $(x + 4)(x + 5)$.", choices: ["$x^2 + 9x + 20$", "$x^2 + 20x + 9$", "$x^2 + 9x + 9$", "$x^2 + 20$"], answer: "$x^2 + 9x + 20$", explain: "$4+5=9$, $4\\cdot5=20$." },
      { q: "Factor $x^2 + 7x + 10$.", choices: ["$(x + 2)(x + 5)$", "$(x + 1)(x + 10)$", "$(x + 3)(x + 4)$", "$(x - 2)(x - 5)$"], answer: "$(x + 2)(x + 5)$", explain: "$2\\cdot5=10$, $2+5=7$." },
      { q: "Factor $x^2 - 16$.", choices: ["$(x + 4)(x - 4)$", "$(x - 4)^2$", "$(x + 8)(x - 2)$", "$(x + 16)(x - 1)$"], answer: "$(x + 4)(x - 4)$", explain: "Difference of squares." },
      { q: "Factor $x^2 - 5x + 6$.", choices: ["$(x - 2)(x - 3)$", "$(x + 2)(x + 3)$", "$(x - 1)(x - 6)$", "$(x - 6)(x + 1)$"], answer: "$(x - 2)(x - 3)$", explain: "$-2\\cdot-3=6$, $-2-3=-5$." },
      { q: "Expand $(x - 3)^2$.", choices: ["$x^2 - 6x + 9$", "$x^2 + 9$", "$x^2 - 9$", "$x^2 - 6x - 9$"], answer: "$x^2 - 6x + 9$", explain: "$(a-b)^2=a^2-2ab+b^2$." }
    ],
    formulas: [{ name: "Difference of squares", tex: "a^2-b^2=(a+b)(a-b)" }]
  },
  {
    id: 14, name: "Quadratic Functions & Equations",
    blurb: "Solve quadratics and find the vertex and key features of parabolas.",
    concepts: [
      { title: "Solving by factoring", body: "Set $=0$, factor, then use the zero-product property: if $AB=0$ then $A=0$ or $B=0$.", example: "Example: $x^2-x-6=0$.<br>$(x-3)(x+2)=0$, so $x=3$ or $x=-2$." },
      { title: "Quadratic formula", body: "$x=\\dfrac{-b\\pm\\sqrt{b^2-4ac}}{2a}$ solves any $ax^2+bx+c=0$.", example: "Example: $x^2+2x-3=0$.<br>$x=\\dfrac{-2\\pm\\sqrt{16}}{2}=1$ or $-3$." },
      { title: "Vertex of a parabola", body: "The axis of symmetry is $x=-\\dfrac{b}{2a}$; plug in to get the vertex $y$-value.", example: "Example: $y=x^2-4x+1$.<br>$x=\\frac{4}{2}=2$, $y=-3$, vertex $(2,-3)$." }
    ],
    checks: [
      { q: "Solve $x^2 - 9 = 0$.", choices: ["$x = 3$ or $x = -3$", "$x = 9$", "$x = 3$", "$x = -9$"], answer: "$x = 3$ or $x = -3$", explain: "$(x-3)(x+3)=0$." },
      { q: "Solve $x^2 + 5x + 6 = 0$.", choices: ["$x = -2$ or $x = -3$", "$x = 2$ or $x = 3$", "$x = -1$ or $x = -6$", "$x = 6$"], answer: "$x = -2$ or $x = -3$", explain: "$(x+2)(x+3)=0$." },
      { q: "In $ax^2+bx+c=0$, the discriminant is:", choices: ["$b^2 - 4ac$", "$4ac - b^2$", "$\\sqrt{b^2-4ac}$", "$2a$"], answer: "$b^2 - 4ac$", explain: "It's under the radical in the formula." },
      { q: "Axis of symmetry of $y = x^2 - 6x + 5$:", choices: ["$x = 3$", "$x = -3$", "$x = 6$", "$x = -6$"], answer: "$x = 3$", explain: "$x=-\\frac{-6}{2}=3$." },
      { q: "A parabola opens downward when $a$ is:", choices: ["Negative", "Positive", "Zero", "One"], answer: "Negative", explain: "Leading coefficient $<0$ opens down." }
    ],
    formulas: [{ name: "Quadratic formula", tex: "x=\\dfrac{-b\\pm\\sqrt{b^2-4ac}}{2a}" }, { name: "Axis of symmetry", tex: "x=-\\dfrac{b}{2a}" }]
  },
  {
    id: 15, name: "Irrational Numbers",
    blurb: "Distinguish rational from irrational numbers and operate with radicals.",
    concepts: [
      { title: "Rational vs irrational", body: "<b>Rational</b> numbers can be written as a fraction of integers (terminating/repeating decimals). <b>Irrational</b> ones cannot (e.g. $\\pi$, $\\sqrt{2}$).", example: "Example: $0.75=\\frac{3}{4}$ is rational; $\\sqrt{3}$ is irrational." },
      { title: "Operations & closure", body: "Rational $\\pm$ irrational is <b>irrational</b>; but irrational $\\times$ irrational can be rational.", example: "Example: $\\sqrt{2}\\cdot\\sqrt{2}=2$ (rational)." },
      { title: "Simplifying radicals", body: "Combine like radicals and simplify perfect-square factors.", example: "Example: $2\\sqrt{3}+5\\sqrt{3}=7\\sqrt{3}$." }
    ],
    checks: [
      { q: "Which number is irrational?", choices: ["$\\sqrt{2}$", "$0.5$", "$\\tfrac{3}{4}$", "$-7$"], answer: "$\\sqrt{2}$", explain: "It has a non-repeating, non-terminating decimal." },
      { q: "Which number is rational?", choices: ["$\\sqrt{16}$", "$\\pi$", "$\\sqrt{5}$", "$\\sqrt{7}$"], answer: "$\\sqrt{16}$", explain: "$\\sqrt{16}=4$, an integer." },
      { q: "Simplify $3\\sqrt{5} + 2\\sqrt{5}$.", choices: ["$5\\sqrt{5}$", "$5\\sqrt{10}$", "$6\\sqrt{5}$", "$25$"], answer: "$5\\sqrt{5}$", explain: "Add like-radical coefficients." },
      { q: "Evaluate $\\sqrt{3} \\cdot \\sqrt{3}$.", choices: ["$3$", "$\\sqrt{6}$", "$9$", "$6$"], answer: "$3$", explain: "$\\sqrt{a}\\cdot\\sqrt{a}=a$." },
      { q: "The sum $2 + \\sqrt{2}$ is:", choices: ["Irrational", "Rational", "An integer", "Zero"], answer: "Irrational", explain: "Rational plus irrational is irrational." }
    ],
    formulas: []
  }
];
window.__CURR_geo = [
  {
    id: 1, name: "Performing Transformations",
    blurb: "Translate, reflect, rotate, and dilate figures on the coordinate plane.",
    concepts: [
      { title: "Translations", body: "A translation slides every point the same amount: $(x,y)\\to(x+a,\\,y+b)$.", example: "Example: translate $(2,3)$ right 4, up 1.<br>$(2+4,\\,3+1)=(6,4)$." },
      { title: "Reflections", body: "Across the $x$-axis: $(x,y)\\to(x,-y)$. Across the $y$-axis: $(x,y)\\to(-x,y)$.", example: "Example: reflect $(5,2)$ over the $x$-axis.<br>$(5,-2)$." },
      { title: "Rotations & dilations", body: "A $90°$ rotation about the origin sends $(x,y)\\to(-y,x)$. A dilation by scale $k$ sends $(x,y)\\to(kx,ky)$.", example: "Example: dilate $(2,4)$ by $k=3$.<br>$(6,12)$." }
    ],
    checks: [
      { q: "Translate $(1, 2)$ by $(x+3, y-5)$.", choices: ["$(4, -3)$", "$(-2, 7)$", "$(4, 7)$", "$(3, -5)$"], answer: "$(4, -3)$", explain: "$1+3=4$, $2-5=-3$." },
      { q: "Reflect $(3, 7)$ over the $x$-axis.", choices: ["$(3, -7)$", "$(-3, 7)$", "$(-3, -7)$", "$(7, 3)$"], answer: "$(3, -7)$", explain: "Negate the $y$-coordinate." },
      { q: "Reflect $(-4, 1)$ over the $y$-axis.", choices: ["$(4, 1)$", "$(-4, -1)$", "$(4, -1)$", "$(1, -4)$"], answer: "$(4, 1)$", explain: "Negate the $x$-coordinate." },
      { q: "Dilate $(2, 3)$ by scale factor $4$ from the origin.", choices: ["$(8, 12)$", "$(6, 7)$", "$(2, 12)$", "$(0.5, 0.75)$"], answer: "$(8, 12)$", explain: "Multiply each coordinate by 4." },
      { q: "A rotation, reflection, or translation preserves:", choices: ["Size and shape", "Only size", "Only shape", "Neither"], answer: "Size and shape", explain: "These rigid motions are congruence transformations." }
    ],
    formulas: [{ name: "Translation", tex: "(x,y)\\to(x+a,\\,y+b)" }, { name: "Dilation", tex: "(x,y)\\to(kx,ky)" }]
  },
  {
    id: 2, name: "Congruence",
    blurb: "Prove triangles congruent with SSS, SAS, ASA, and AAS.",
    concepts: [
      { title: "Congruent figures", body: "Figures are <b>congruent</b> if they have the same size and shape — corresponding sides and angles are equal.", example: "Example: $\\triangle ABC\\cong\\triangle DEF$ means $AB=DE$, $\\angle A=\\angle D$, etc." },
      { title: "Triangle congruence rules", body: "<b>SSS</b>, <b>SAS</b>, <b>ASA</b>, and <b>AAS</b> guarantee congruence. <b>SSA</b> does not.", example: "Example: two triangles with three equal sides are congruent by SSS." },
      { title: "CPCTC", body: "Once triangles are congruent, <b>C</b>orresponding <b>P</b>arts are <b>C</b>ongruent — used to justify equal parts.", example: "Example: prove triangles $\\cong$, then conclude a pair of sides is equal." }
    ],
    checks: [
      { q: "Two triangles with all three pairs of sides equal are congruent by:", choices: ["SSS", "AAA", "SSA", "ASA"], answer: "SSS", explain: "Side-Side-Side." },
      { q: "Which is NOT a valid congruence shortcut?", choices: ["SSA", "SAS", "ASA", "AAS"], answer: "SSA", explain: "SSA does not guarantee congruence." },
      { q: "Two angles and the included side equal means congruent by:", choices: ["ASA", "SAS", "SSS", "AAA"], answer: "ASA", explain: "Angle-Side-Angle." },
      { q: "CPCTC is used:", choices: ["After proving triangles congruent", "Before any proof", "To find area", "To measure angles"], answer: "After proving triangles congruent", explain: "It justifies equal corresponding parts." },
      { q: "If $\\triangle ABC \\cong \\triangle DEF$ and $AB = 5$, then $DE =$", choices: ["$5$", "$10$", "cannot tell", "$2.5$"], answer: "$5$", explain: "Corresponding sides are equal." }
    ],
    formulas: []
  },
  {
    id: 3, name: "Similarity",
    blurb: "Use similar triangles and proportions to find missing lengths.",
    concepts: [
      { title: "Similar figures", body: "Similar figures have equal angles and <b>proportional</b> sides. The ratio of sides is the <b>scale factor</b>.", example: "Example: sides 3,4,5 and 6,8,10 are similar with scale factor 2." },
      { title: "AA similarity", body: "Two triangles are similar if two pairs of angles are equal (<b>AA</b>).", example: "Example: both triangles have a $90°$ and a $40°$ angle, so they're similar." },
      { title: "Solving proportions", body: "Set up equal ratios of corresponding sides and cross-multiply.", example: "Example: $\\dfrac{x}{6}=\\dfrac{4}{8}$.<br>$8x=24$, $x=3$." }
    ],
    checks: [
      { q: "Similar triangles have sides that are:", choices: ["Proportional", "Equal", "Perpendicular", "Random"], answer: "Proportional", explain: "Same shape, scaled." },
      { q: "Solve $\\dfrac{x}{9} = \\dfrac{2}{3}$.", choices: ["$6$", "$3$", "$13.5$", "$1.5$"], answer: "$6$", explain: "$3x=18$, $x=6$." },
      { q: "Two triangles each have angles $50°$ and $60°$. They are:", choices: ["Similar", "Congruent", "Not related", "Right triangles"], answer: "Similar", explain: "AA similarity (third angles match too)." },
      { q: "A triangle is dilated by scale factor $3$. Its perimeter is multiplied by:", choices: ["$3$", "$9$", "$6$", "$1$"], answer: "$3$", explain: "Lengths scale by the linear factor." },
      { q: "If two figures are similar with scale factor $2$, areas relate by:", choices: ["$4$", "$2$", "$8$", "$1$"], answer: "$4$", explain: "Area scales by the square of the factor." }
    ],
    formulas: [{ name: "Proportion", tex: "\\dfrac{a}{b}=\\dfrac{c}{d}\\Rightarrow ad=bc" }]
  },
  {
    id: 4, name: "Right Triangles & Trigonometry",
    blurb: "Use the Pythagorean theorem and SOH-CAH-TOA on right triangles.",
    concepts: [
      { title: "Pythagorean theorem", body: "In a right triangle, $a^2+b^2=c^2$, where $c$ is the hypotenuse.", example: "Example: legs 3 and 4.<br>$c=\\sqrt{9+16}=\\sqrt{25}=5$." },
      { title: "Trig ratios (SOH-CAH-TOA)", body: "$\\sin=\\dfrac{\\text{opp}}{\\text{hyp}}$, $\\cos=\\dfrac{\\text{adj}}{\\text{hyp}}$, $\\tan=\\dfrac{\\text{opp}}{\\text{adj}}$.", example: "Example: opp 3, hyp 5.<br>$\\sin\\theta=\\frac{3}{5}=0.6$." },
      { title: "Finding sides & angles", body: "Use a trig ratio to find a side; use the inverse ($\\sin^{-1}$, etc.) to find an angle.", example: "Example: $\\tan\\theta=1\\Rightarrow\\theta=45°$." }
    ],
    checks: [
      { q: "Legs $6$ and $8$; find the hypotenuse.", choices: ["$10$", "$14$", "$48$", "$\\sqrt{14}$"], answer: "$10$", explain: "$\\sqrt{36+64}=\\sqrt{100}=10$." },
      { q: "$\\sin\\theta$ equals:", choices: ["$\\dfrac{\\text{opp}}{\\text{hyp}}$", "$\\dfrac{\\text{adj}}{\\text{hyp}}$", "$\\dfrac{\\text{opp}}{\\text{adj}}$", "$\\dfrac{\\text{hyp}}{\\text{opp}}$"], answer: "$\\dfrac{\\text{opp}}{\\text{hyp}}$", explain: "SOH." },
      { q: "A right triangle has hypotenuse $13$, one leg $5$. The other leg is:", choices: ["$12$", "$8$", "$18$", "$\\sqrt{18}$"], answer: "$12$", explain: "$\\sqrt{169-25}=\\sqrt{144}=12$." },
      { q: "If $\\cos\\theta=\\dfrac{4}{5}$, then adjacent/hypotenuse is:", choices: ["$\\dfrac{4}{5}$", "$\\dfrac{5}{4}$", "$\\dfrac{3}{5}$", "$\\dfrac{4}{3}$"], answer: "$\\dfrac{4}{5}$", explain: "Cosine is adjacent over hypotenuse." },
      { q: "$\\tan 45°$ equals:", choices: ["$1$", "$0$", "$\\sqrt{2}$", "$\\tfrac{1}{2}$"], answer: "$1$", explain: "Opposite equals adjacent at $45°$." }
    ],
    formulas: [{ name: "Pythagorean theorem", tex: "a^2+b^2=c^2" }, { name: "SOH-CAH-TOA", tex: "\\sin\\theta=\\tfrac{\\text{opp}}{\\text{hyp}},\\ \\cos\\theta=\\tfrac{\\text{adj}}{\\text{hyp}},\\ \\tan\\theta=\\tfrac{\\text{opp}}{\\text{adj}}" }]
  },
  {
    id: 5, name: "Solid Geometry",
    blurb: "Describe 3-D solids, their cross-sections, and nets.",
    concepts: [
      { title: "Naming solids", body: "Prisms and cylinders have two parallel bases; pyramids and cones taper to a point (apex).", example: "Example: a soup can is a cylinder; a die is a cube (rectangular prism)." },
      { title: "Cross-sections", body: "A <b>cross-section</b> is the 2-D shape made by slicing a solid.", example: "Example: slicing a cylinder horizontally gives a circle." },
      { title: "Solids of revolution", body: "Rotating a 2-D shape around an axis sweeps out a solid.", example: "Example: rotating a rectangle about a side makes a cylinder." }
    ],
    checks: [
      { q: "How many faces does a cube have?", choices: ["$6$", "$8$", "$12$", "$4$"], answer: "$6$", explain: "A cube has 6 square faces." },
      { q: "A horizontal slice of a cylinder is a:", choices: ["Circle", "Square", "Triangle", "Rectangle"], answer: "Circle", explain: "Parallel to the circular base." },
      { q: "Rotating a right triangle about a leg produces a:", choices: ["Cone", "Sphere", "Cube", "Prism"], answer: "Cone", explain: "The hypotenuse sweeps a cone's slant." },
      { q: "A pyramid with a square base has how many faces (including base)?", choices: ["$5$", "$4$", "$6$", "$8$"], answer: "$5$", explain: "4 triangles plus the base." },
      { q: "A net is:", choices: ["A flattened-out solid", "A 3-D figure", "A cross-section", "A shadow"], answer: "A flattened-out solid", explain: "A net folds up into the solid." }
    ],
    formulas: []
  },
  {
    id: 6, name: "Analytic Geometry",
    blurb: "Use distance, midpoint, and slope to analyze figures on the plane.",
    concepts: [
      { title: "Distance formula", body: "$d=\\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}$ — the Pythagorean theorem on the plane.", example: "Example: $(1,2)$ to $(4,6)$.<br>$d=\\sqrt{9+16}=5$." },
      { title: "Midpoint formula", body: "$M=\\left(\\dfrac{x_1+x_2}{2},\\dfrac{y_1+y_2}{2}\\right)$ averages the coordinates.", example: "Example: midpoint of $(2,4)$ and $(6,10)$ is $(4,7)$." },
      { title: "Parallel & perpendicular", body: "Parallel lines have <b>equal</b> slopes; perpendicular lines have <b>negative reciprocal</b> slopes.", example: "Example: slope 2 and slope $-\\frac{1}{2}$ are perpendicular." }
    ],
    checks: [
      { q: "Distance between $(0,0)$ and $(3,4)$.", choices: ["$5$", "$7$", "$\\sqrt{7}$", "$12$"], answer: "$5$", explain: "$\\sqrt{9+16}=5$." },
      { q: "Midpoint of $(2,6)$ and $(8,2)$.", choices: ["$(5, 4)$", "$(10, 8)$", "$(3, 2)$", "$(6, 4)$"], answer: "$(5, 4)$", explain: "Average each coordinate." },
      { q: "Line perpendicular to slope $3$ has slope:", choices: ["$-\\tfrac{1}{3}$", "$3$", "$\\tfrac{1}{3}$", "$-3$"], answer: "$-\\tfrac{1}{3}$", explain: "Negative reciprocal of 3." },
      { q: "Lines with slopes $4$ and $4$ are:", choices: ["Parallel", "Perpendicular", "Intersecting once", "The same line"], answer: "Parallel", explain: "Equal slopes, distinct lines." },
      { q: "Distance between $(1,1)$ and $(1,6)$.", choices: ["$5$", "$6$", "$7$", "$\\sqrt{5}$"], answer: "$5$", explain: "Same $x$: $|6-1|=5$." }
    ],
    formulas: [{ name: "Distance", tex: "d=\\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}" }, { name: "Midpoint", tex: "M=\\left(\\dfrac{x_1+x_2}{2},\\dfrac{y_1+y_2}{2}\\right)" }]
  },
  {
    id: 7, name: "Circles",
    blurb: "Work with central angles, arcs, inscribed angles, and circle equations.",
    concepts: [
      { title: "Parts of a circle", body: "Radius $r$, diameter $d=2r$, chord, and arc. Circumference $C=2\\pi r$.", example: "Example: $r=5$.<br>$C=2\\pi(5)=10\\pi$." },
      { title: "Angles & arcs", body: "A <b>central angle</b> equals its arc. An <b>inscribed angle</b> is <b>half</b> its arc.", example: "Example: arc $80°$ gives an inscribed angle of $40°$." },
      { title: "Equation of a circle", body: "$(x-h)^2+(y-k)^2=r^2$ has center $(h,k)$ and radius $r$.", example: "Example: $(x-2)^2+(y+1)^2=9$ has center $(2,-1)$, $r=3$." }
    ],
    checks: [
      { q: "Circumference of a circle with radius $7$.", choices: ["$14\\pi$", "$7\\pi$", "$49\\pi$", "$28\\pi$"], answer: "$14\\pi$", explain: "$C=2\\pi r=14\\pi$." },
      { q: "An inscribed angle subtends a $100°$ arc. Its measure is:", choices: ["$50°$", "$100°$", "$200°$", "$25°$"], answer: "$50°$", explain: "Inscribed angle is half the arc." },
      { q: "Center of $(x-3)^2 + (y-5)^2 = 16$:", choices: ["$(3, 5)$", "$(-3, -5)$", "$(3, 5)$ with $r=16$", "$(5, 3)$"], answer: "$(3, 5)$", explain: "Center is $(h,k)$." },
      { q: "Radius of $(x+1)^2 + y^2 = 25$:", choices: ["$5$", "$25$", "$\\sqrt{5}$", "$10$"], answer: "$5$", explain: "$r^2=25$, $r=5$." },
      { q: "A diameter of length $12$ gives radius:", choices: ["$6$", "$24$", "$12$", "$3$"], answer: "$6$", explain: "$r=d/2$." }
    ],
    formulas: [{ name: "Circumference", tex: "C=2\\pi r" }, { name: "Circle equation", tex: "(x-h)^2+(y-k)^2=r^2" }]
  },
  {
    id: 8, name: "Area and Perimeter",
    blurb: "Compute perimeter and area of polygons and circles.",
    concepts: [
      { title: "Rectangles & triangles", body: "Rectangle area $=lw$; triangle area $=\\tfrac{1}{2}bh$. Perimeter adds all sides.", example: "Example: triangle $b=10$, $h=6$.<br>$A=\\frac{1}{2}(10)(6)=30$." },
      { title: "Circles", body: "Area $=\\pi r^2$; circumference $=2\\pi r$.", example: "Example: $r=3$.<br>$A=\\pi(3)^2=9\\pi$." },
      { title: "Composite figures", body: "Break complex shapes into simple pieces and add or subtract areas.", example: "Example: a square with a circle removed: $A=s^2-\\pi r^2$." }
    ],
    checks: [
      { q: "Area of a rectangle $5$ by $8$.", choices: ["$40$", "$26$", "$13$", "$80$"], answer: "$40$", explain: "$A=lw=40$." },
      { q: "Area of a triangle with base $12$, height $5$.", choices: ["$30$", "$60$", "$17$", "$34$"], answer: "$30$", explain: "$\\frac{1}{2}(12)(5)=30$." },
      { q: "Area of a circle with radius $4$.", choices: ["$16\\pi$", "$8\\pi$", "$4\\pi$", "$64\\pi$"], answer: "$16\\pi$", explain: "$\\pi r^2=16\\pi$." },
      { q: "Perimeter of a square with side $9$.", choices: ["$36$", "$81$", "$18$", "$27$"], answer: "$36$", explain: "$4\\times9=36$." },
      { q: "Area of a parallelogram with base $7$, height $4$.", choices: ["$28$", "$22$", "$14$", "$11$"], answer: "$28$", explain: "$A=bh=28$." }
    ],
    formulas: [{ name: "Triangle area", tex: "A=\\tfrac{1}{2}bh" }, { name: "Circle area", tex: "A=\\pi r^2" }]
  },
  {
    id: 9, name: "Volume and Surface Area",
    blurb: "Find the volume and surface area of prisms, cylinders, cones, and spheres.",
    concepts: [
      { title: "Prisms & cylinders", body: "Volume $=$ base area $\\times$ height. Cylinder: $V=\\pi r^2 h$.", example: "Example: cylinder $r=2$, $h=5$.<br>$V=\\pi(4)(5)=20\\pi$." },
      { title: "Cones & pyramids", body: "These are one-third of the matching prism/cylinder: cone $V=\\tfrac{1}{3}\\pi r^2 h$.", example: "Example: cone $r=3$, $h=4$.<br>$V=\\frac{1}{3}\\pi(9)(4)=12\\pi$." },
      { title: "Spheres", body: "Volume $V=\\tfrac{4}{3}\\pi r^3$; surface area $S=4\\pi r^2$.", example: "Example: sphere $r=3$.<br>$V=\\frac{4}{3}\\pi(27)=36\\pi$." }
    ],
    checks: [
      { q: "Volume of a box $2\\times3\\times4$.", choices: ["$24$", "$9$", "$26$", "$12$"], answer: "$24$", explain: "$V=lwh=24$." },
      { q: "Volume of a cylinder $r=3$, $h=10$.", choices: ["$90\\pi$", "$30\\pi$", "$60\\pi$", "$900\\pi$"], answer: "$90\\pi$", explain: "$\\pi(9)(10)=90\\pi$." },
      { q: "Volume of a cone $r=6$, $h=5$.", choices: ["$60\\pi$", "$180\\pi$", "$30\\pi$", "$120\\pi$"], answer: "$60\\pi$", explain: "$\\frac{1}{3}\\pi(36)(5)=60\\pi$." },
      { q: "Surface area of a sphere with radius $2$.", choices: ["$16\\pi$", "$8\\pi$", "$\\tfrac{32}{3}\\pi$", "$4\\pi$"], answer: "$16\\pi$", explain: "$4\\pi r^2=16\\pi$." },
      { q: "Volume of a sphere with radius $3$.", choices: ["$36\\pi$", "$27\\pi$", "$12\\pi$", "$9\\pi$"], answer: "$36\\pi$", explain: "$\\frac{4}{3}\\pi(27)=36\\pi$." }
    ],
    formulas: [{ name: "Cylinder volume", tex: "V=\\pi r^2 h" }, { name: "Cone volume", tex: "V=\\tfrac{1}{3}\\pi r^2 h" }, { name: "Sphere volume", tex: "V=\\tfrac{4}{3}\\pi r^3" }]
  }
];
window.__CURR_alg2 = [
  {
    id: 1, name: "Polynomial Arithmetic",
    blurb: "Add, subtract, and multiply polynomials with confidence.",
    concepts: [
      { title: "Adding & subtracting", body: "Combine <b>like terms</b> (same variable and exponent). When subtracting, distribute the minus sign.", example: "Example: $(3x^2+2x)-(x^2-5x)=2x^2+7x$." },
      { title: "Multiplying", body: "Distribute every term in one factor across the other, then combine like terms.", example: "Example: $2x(x+3)=2x^2+6x$." },
      { title: "Degree & standard form", body: "The <b>degree</b> is the highest exponent. Standard form orders terms from highest to lowest degree.", example: "Example: $5+x^3-2x$ in standard form is $x^3-2x+5$ (degree 3)." }
    ],
    checks: [
      { q: "Add $(2x^2 + 3x) + (x^2 - x)$.", choices: ["$3x^2 + 2x$", "$3x^2 + 4x$", "$2x^2 + 2x$", "$3x^4 + 2x$"], answer: "$3x^2 + 2x$", explain: "$2x^2+x^2=3x^2$, $3x-x=2x$." },
      { q: "Subtract $(5x - 2) - (3x + 4)$.", choices: ["$2x - 6$", "$2x + 2$", "$8x + 2$", "$2x - 2$"], answer: "$2x - 6$", explain: "$5x-3x=2x$, $-2-4=-6$." },
      { q: "Multiply $3x(2x - 5)$.", choices: ["$6x^2 - 15x$", "$6x^2 - 5$", "$5x^2 - 15x$", "$6x - 15x$"], answer: "$6x^2 - 15x$", explain: "Distribute $3x$." },
      { q: "Degree of $4x^3 - 2x^5 + 7$:", choices: ["$5$", "$3$", "$7$", "$4$"], answer: "$5$", explain: "Highest exponent is 5." },
      { q: "Expand $(x + 2)(x - 6)$.", choices: ["$x^2 - 4x - 12$", "$x^2 + 4x - 12$", "$x^2 - 8x - 12$", "$x^2 - 12$"], answer: "$x^2 - 4x - 12$", explain: "FOIL: $-6x+2x=-4x$, $2\\cdot-6=-12$." }
    ],
    formulas: []
  },
  {
    id: 2, name: "Complex Numbers",
    blurb: "Use the imaginary unit i to work with complex numbers.",
    concepts: [
      { title: "The imaginary unit", body: "$i=\\sqrt{-1}$, so $i^2=-1$. This lets us take square roots of negatives.", example: "Example: $\\sqrt{-9}=\\sqrt{9}\\cdot i=3i$." },
      { title: "Arithmetic", body: "Add/subtract real and imaginary parts separately; multiply using $i^2=-1$.", example: "Example: $(2+3i)+(1-i)=3+2i$." },
      { title: "Powers of i", body: "Powers cycle: $i^1=i$, $i^2=-1$, $i^3=-i$, $i^4=1$.", example: "Example: $i^6=i^4\\cdot i^2=1\\cdot(-1)=-1$." }
    ],
    checks: [
      { q: "Simplify $\\sqrt{-16}$.", choices: ["$4i$", "$-4$", "$16i$", "$4$"], answer: "$4i$", explain: "$\\sqrt{16}\\cdot\\sqrt{-1}=4i$." },
      { q: "Evaluate $i^2$.", choices: ["$-1$", "$1$", "$i$", "$-i$"], answer: "$-1$", explain: "By definition." },
      { q: "Add $(3 + 2i) + (4 - 5i)$.", choices: ["$7 - 3i$", "$7 + 7i$", "$-1 - 3i$", "$7 - 7i$"], answer: "$7 - 3i$", explain: "$3+4=7$, $2i-5i=-3i$." },
      { q: "Multiply $(1 + i)(1 - i)$.", choices: ["$2$", "$0$", "$1 - i^2$", "$2i$"], answer: "$2$", explain: "$1-i^2=1-(-1)=2$." },
      { q: "Evaluate $i^4$.", choices: ["$1$", "$-1$", "$i$", "$-i$"], answer: "$1$", explain: "$(i^2)^2=(-1)^2=1$." }
    ],
    formulas: [{ name: "Imaginary unit", tex: "i=\\sqrt{-1},\\quad i^2=-1" }]
  },
  {
    id: 3, name: "Polynomial Factorization",
    blurb: "Factor polynomials using GCF, grouping, and special patterns.",
    concepts: [
      { title: "GCF first", body: "Always factor out the <b>greatest common factor</b> before anything else.", example: "Example: $6x^2+9x=3x(2x+3)$." },
      { title: "Trinomials & grouping", body: "Factor $x^2+bx+c$ into two binomials; use grouping for four terms.", example: "Example: $x^2+5x+6=(x+2)(x+3)$." },
      { title: "Special patterns", body: "Difference of squares $a^2-b^2=(a+b)(a-b)$; sum/diff of cubes apply too.", example: "Example: $x^2-25=(x+5)(x-5)$." }
    ],
    checks: [
      { q: "Factor $4x^2 + 8x$.", choices: ["$4x(x + 2)$", "$4(x^2 + 8x)$", "$x(4x + 8x)$", "$4x(x + 8)$"], answer: "$4x(x + 2)$", explain: "GCF is $4x$." },
      { q: "Factor $x^2 - 36$.", choices: ["$(x + 6)(x - 6)$", "$(x - 6)^2$", "$(x + 36)(x - 1)$", "$(x + 18)(x - 2)$"], answer: "$(x + 6)(x - 6)$", explain: "Difference of squares." },
      { q: "Factor $x^2 + 8x + 15$.", choices: ["$(x + 3)(x + 5)$", "$(x + 1)(x + 15)$", "$(x - 3)(x - 5)$", "$(x + 4)(x + 4)$"], answer: "$(x + 3)(x + 5)$", explain: "$3\\cdot5=15$, $3+5=8$." },
      { q: "Factor $2x^2 + 7x + 3$.", choices: ["$(2x + 1)(x + 3)$", "$(2x + 3)(x + 1)$", "$(x + 1)(x + 3)$", "$(2x + 7)(x + 3)$"], answer: "$(2x + 1)(x + 3)$", explain: "Outer+inner: $6x+x=7x$." },
      { q: "Factor $x^3 - x$ completely.", choices: ["$x(x + 1)(x - 1)$", "$x(x^2 - 1)$", "$(x^2)(x-1)$", "$x(x-1)^2$"], answer: "$x(x + 1)(x - 1)$", explain: "GCF $x$, then difference of squares." }
    ],
    formulas: [{ name: "Difference of squares", tex: "a^2-b^2=(a+b)(a-b)" }]
  },
  {
    id: 4, name: "Polynomial Division",
    blurb: "Divide polynomials with long division and synthetic division.",
    concepts: [
      { title: "Long division", body: "Divide the leading terms, multiply back, subtract, and bring down — like numeric long division.", example: "Example: $\\dfrac{x^2+5x+6}{x+2}=x+3$ (since $(x+2)(x+3)$)." },
      { title: "Synthetic division", body: "A shortcut for dividing by $x-c$ using just the coefficients.", example: "Example: divide $x^2-3x+2$ by $x-1$ using $c=1$ to get $x-2$." },
      { title: "Remainder theorem", body: "Dividing $p(x)$ by $x-c$ leaves remainder $p(c)$. If $p(c)=0$, then $x-c$ is a factor.", example: "Example: $p(2)=0$ means $(x-2)$ divides $p(x)$ evenly." }
    ],
    checks: [
      { q: "Divide $\\dfrac{x^2 + 7x + 12}{x + 3}$.", choices: ["$x + 4$", "$x + 3$", "$x + 7$", "$x + 12$"], answer: "$x + 4$", explain: "$(x+3)(x+4)=x^2+7x+12$." },
      { q: "Divide $\\dfrac{x^2 - 9}{x - 3}$.", choices: ["$x + 3$", "$x - 3$", "$x + 9$", "$x - 9$"], answer: "$x + 3$", explain: "Difference of squares cancels." },
      { q: "By the remainder theorem, the remainder of $p(x) \\div (x - 2)$ is:", choices: ["$p(2)$", "$p(-2)$", "$2$", "$0$"], answer: "$p(2)$", explain: "Substitute $c=2$." },
      { q: "If $p(c) = 0$, then $(x - c)$ is:", choices: ["A factor of $p(x)$", "The remainder", "The quotient", "Never a factor"], answer: "A factor of $p(x)$", explain: "Factor theorem." },
      { q: "Divide $\\dfrac{2x^2 + 4x}{2x}$.", choices: ["$x + 2$", "$2x + 2$", "$x + 4$", "$2x + 4$"], answer: "$x + 2$", explain: "Divide each term by $2x$." }
    ],
    formulas: [{ name: "Remainder theorem", tex: "p(x)\\div(x-c)\\Rightarrow \\text{remainder}=p(c)" }]
  },
  {
    id: 5, name: "Polynomial Graphs",
    blurb: "Connect zeros, end behavior, and degree to a polynomial's graph.",
    concepts: [
      { title: "Zeros and factors", body: "Each factor $(x-c)$ gives a <b>zero</b> at $x=c$ where the graph crosses or touches the $x$-axis.", example: "Example: $y=(x-1)(x+2)$ has zeros at $x=1$ and $x=-2$." },
      { title: "End behavior", body: "Even-degree ends point the same way; odd-degree ends point opposite. A positive lead coefficient sends the right end up.", example: "Example: $y=x^3$ falls left, rises right." },
      { title: "Multiplicity", body: "A repeated factor (even multiplicity) makes the graph <b>touch</b> and bounce; odd multiplicity makes it cross.", example: "Example: $(x-2)^2$ touches the axis at $x=2$." }
    ],
    checks: [
      { q: "Zeros of $y = (x - 4)(x + 1)$:", choices: ["$x = 4, -1$", "$x = -4, 1$", "$x = 4, 1$", "$x = 0$"], answer: "$x = 4, -1$", explain: "Set each factor to zero." },
      { q: "The degree of $y = x^3 + 2x$ is:", choices: ["$3$", "$2$", "$1$", "$4$"], answer: "$3$", explain: "Highest exponent." },
      { q: "An odd-degree polynomial with positive lead coefficient:", choices: ["Falls left, rises right", "Rises both ends", "Falls both ends", "Rises left, falls right"], answer: "Falls left, rises right", explain: "Standard odd end behavior." },
      { q: "At a zero of even multiplicity, the graph:", choices: ["Touches the axis", "Crosses steeply", "Has a hole", "Is vertical"], answer: "Touches the axis", explain: "It bounces off." },
      { q: "How many real zeros can a degree-4 polynomial have at most?", choices: ["$4$", "$3$", "$5$", "$2$"], answer: "$4$", explain: "Degree bounds the number of zeros." }
    ],
    formulas: []
  },
  {
    id: 6, name: "Rational Exponents & Radicals",
    blurb: "Translate between radicals and rational exponents and simplify them.",
    concepts: [
      { title: "Rational exponents", body: "$x^{1/n}=\\sqrt[n]{x}$ and $x^{m/n}=\\sqrt[n]{x^m}$.", example: "Example: $8^{1/3}=\\sqrt[3]{8}=2$." },
      { title: "Simplifying radicals", body: "Factor out perfect powers; rationalize denominators when needed.", example: "Example: $\\sqrt{18}=3\\sqrt{2}$." },
      { title: "Combining", body: "Use exponent rules across radicals: $x^{a}\\cdot x^{b}=x^{a+b}$.", example: "Example: $x^{1/2}\\cdot x^{1/2}=x^{1}=x$." }
    ],
    checks: [
      { q: "Rewrite $\\sqrt[3]{x}$ with an exponent.", choices: ["$x^{1/3}$", "$x^{3}$", "$x^{-3}$", "$3x$"], answer: "$x^{1/3}$", explain: "$n$th root is the $1/n$ power." },
      { q: "Evaluate $16^{1/2}$.", choices: ["$4$", "$8$", "$32$", "$256$"], answer: "$4$", explain: "$\\sqrt{16}=4$." },
      { q: "Evaluate $27^{2/3}$.", choices: ["$9$", "$18$", "$3$", "$6$"], answer: "$9$", explain: "$(\\sqrt[3]{27})^2=3^2=9$." },
      { q: "Simplify $\\sqrt{50}$.", choices: ["$5\\sqrt{2}$", "$2\\sqrt{5}$", "$25\\sqrt{2}$", "$10$"], answer: "$5\\sqrt{2}$", explain: "$\\sqrt{25\\cdot2}=5\\sqrt2$." },
      { q: "Simplify $x^{1/2} \\cdot x^{3/2}$.", choices: ["$x^2$", "$x$", "$x^{3/4}$", "$x^{1/4}$"], answer: "$x^2$", explain: "$\\frac12+\\frac32=2$." }
    ],
    formulas: [{ name: "Rational exponent", tex: "x^{m/n}=\\sqrt[n]{x^m}" }]
  },
  {
    id: 7, name: "Exponential Models",
    blurb: "Build and interpret exponential growth and decay models.",
    concepts: [
      { title: "The model", body: "$y=a\\cdot b^x$: $a$ is the start, $b$ the growth/decay factor.", example: "Example: $y=500(1.03)^x$ grows 3% per step." },
      { title: "Growth vs decay", body: "$b>1$ grows; $0<b<1$ decays. Rate $r$ gives $b=1\\pm r$.", example: "Example: 12% decay gives $b=0.88$." },
      { title: "Compound interest", body: "$A=P\\left(1+\\dfrac{r}{n}\\right)^{nt}$ for $n$ compounds per year.", example: "Example: \\$1000 at 6% yearly for 2 yr: $1000(1.06)^2$." }
    ],
    checks: [
      { q: "In $y = 300(1.08)^x$, the growth rate is:", choices: ["8%", "1.08%", "108%", "0.8%"], answer: "8%", explain: "$b=1+0.08$." },
      { q: "In $y = 1000(0.95)^x$, the quantity:", choices: ["Decays 5%", "Grows 5%", "Decays 95%", "Stays constant"], answer: "Decays 5%", explain: "$0.95=1-0.05$." },
      { q: "Evaluate $y = 2(3)^x$ at $x = 3$.", choices: ["$54$", "$18$", "$27$", "$6$"], answer: "$54$", explain: "$2\\cdot27=54$." },
      { q: "\\$200 grows 5% per year. Model:", choices: ["$y = 200(1.05)^x$", "$y = 200(0.05)^x$", "$y = 200(5)^x$", "$y = 200 + 1.05x$"], answer: "$y = 200(1.05)^x$", explain: "$b=1.05$." },
      { q: "Continuous growth uses the base:", choices: ["$e$", "$10$", "$1$", "$2$"], answer: "$e$", explain: "$A=Pe^{rt}$." }
    ],
    formulas: [{ name: "Exponential model", tex: "y=a\\cdot b^{x}" }, { name: "Compound interest", tex: "A=P\\left(1+\\dfrac{r}{n}\\right)^{nt}" }]
  },
  {
    id: 8, name: "Logarithms",
    blurb: "Understand logarithms as inverse exponents and apply log rules.",
    concepts: [
      { title: "Definition", body: "$\\log_b(x)=y$ means $b^y=x$. A log answers \"what exponent?\"", example: "Example: $\\log_2(8)=3$ because $2^3=8$." },
      { title: "Log rules", body: "$\\log(xy)=\\log x+\\log y$, $\\log\\frac{x}{y}=\\log x-\\log y$, $\\log(x^n)=n\\log x$.", example: "Example: $\\log_2(4\\cdot8)=2+3=5$." },
      { title: "Change of base", body: "$\\log_b(x)=\\dfrac{\\ln x}{\\ln b}$ lets you compute any base.", example: "Example: $\\log_5(20)=\\frac{\\ln 20}{\\ln 5}$." }
    ],
    checks: [
      { q: "Evaluate $\\log_3(9)$.", choices: ["$2$", "$3$", "$9$", "$\\tfrac{1}{2}$"], answer: "$2$", explain: "$3^2=9$." },
      { q: "Evaluate $\\log_2(16)$.", choices: ["$4$", "$8$", "$2$", "$5$"], answer: "$4$", explain: "$2^4=16$." },
      { q: "$\\log(xy)$ equals:", choices: ["$\\log x + \\log y$", "$\\log x \\cdot \\log y$", "$\\log x - \\log y$", "$\\dfrac{\\log x}{\\log y}$"], answer: "$\\log x + \\log y$", explain: "Product rule." },
      { q: "Evaluate $\\log_{10}(1000)$.", choices: ["$3$", "$2$", "$10$", "$100$"], answer: "$3$", explain: "$10^3=1000$." },
      { q: "$\\log_b(x^5)$ equals:", choices: ["$5\\log_b x$", "$\\log_b(5x)$", "$x\\log_b 5$", "$(\\log_b x)^5$"], answer: "$5\\log_b x$", explain: "Power rule." }
    ],
    formulas: [{ name: "Definition", tex: "\\log_b(x)=y \\iff b^y=x" }, { name: "Change of base", tex: "\\log_b(x)=\\dfrac{\\ln x}{\\ln b}" }]
  },
  {
    id: 9, name: "Transformations of Functions",
    blurb: "Shift, stretch, and reflect graphs by changing the equation.",
    concepts: [
      { title: "Shifts", body: "$f(x)+k$ moves up $k$; $f(x-h)$ moves right $h$ (inside is opposite!).", example: "Example: $f(x-3)$ shifts right 3; $f(x)+2$ shifts up 2." },
      { title: "Reflections", body: "$-f(x)$ flips over the $x$-axis; $f(-x)$ flips over the $y$-axis.", example: "Example: $-x^2$ opens downward." },
      { title: "Stretches", body: "$a\\,f(x)$ stretches vertically by $|a|$ (compresses if $|a|<1$).", example: "Example: $3x^2$ is narrower than $x^2$." }
    ],
    checks: [
      { q: "$f(x) + 5$ shifts the graph:", choices: ["Up 5", "Down 5", "Right 5", "Left 5"], answer: "Up 5", explain: "Adding outside moves up." },
      { q: "$f(x - 2)$ shifts the graph:", choices: ["Right 2", "Left 2", "Up 2", "Down 2"], answer: "Right 2", explain: "Inside subtraction shifts right." },
      { q: "$-f(x)$ reflects over the:", choices: ["$x$-axis", "$y$-axis", "line $y=x$", "origin"], answer: "$x$-axis", explain: "Outputs are negated." },
      { q: "Compared to $x^2$, the graph of $4x^2$ is:", choices: ["Narrower", "Wider", "Shifted up", "Reflected"], answer: "Narrower", explain: "Vertical stretch by 4." },
      { q: "$f(x + 3)$ shifts the graph:", choices: ["Left 3", "Right 3", "Up 3", "Down 3"], answer: "Left 3", explain: "Inside addition shifts left." }
    ],
    formulas: []
  },
  {
    id: 10, name: "Equations",
    blurb: "Solve radical, rational, and absolute-value equations carefully.",
    concepts: [
      { title: "Radical equations", body: "Isolate the radical, then square both sides. <b>Check</b> for extraneous solutions.", example: "Example: $\\sqrt{x}=4\\Rightarrow x=16$." },
      { title: "Rational equations", body: "Multiply by the common denominator, solve, and discard values that make a denominator zero.", example: "Example: $\\frac{1}{x}=2\\Rightarrow x=\\frac{1}{2}$." },
      { title: "Absolute-value equations", body: "$|A|=B$ (with $B\\ge0$) splits into $A=B$ or $A=-B$.", example: "Example: $|x+1|=4\\Rightarrow x=3$ or $x=-5$." }
    ],
    checks: [
      { q: "Solve $\\sqrt{x} = 5$.", choices: ["$x = 25$", "$x = 5$", "$x = \\sqrt{5}$", "$x = 10$"], answer: "$x = 25$", explain: "Square both sides." },
      { q: "Solve $\\sqrt{x + 1} = 3$.", choices: ["$x = 8$", "$x = 9$", "$x = 2$", "$x = 4$"], answer: "$x = 8$", explain: "$x+1=9$, $x=8$." },
      { q: "Solve $\\dfrac{6}{x} = 3$.", choices: ["$x = 2$", "$x = 18$", "$x = \\tfrac{1}{2}$", "$x = 3$"], answer: "$x = 2$", explain: "$6=3x$, $x=2$." },
      { q: "Solve $|x - 2| = 5$.", choices: ["$x = 7$ or $x = -3$", "$x = 7$ or $x = 3$", "$x = -7$ or $x = 3$", "$x = 5$"], answer: "$x = 7$ or $x = -3$", explain: "$x-2=\\pm5$." },
      { q: "A solution that fails the original equation after squaring is called:", choices: ["Extraneous", "Imaginary", "Rational", "A double root"], answer: "Extraneous", explain: "Always check radical-equation answers." }
    ],
    formulas: []
  },
  {
    id: 11, name: "Trigonometry",
    blurb: "Use the unit circle, radians, and identities beyond right triangles.",
    concepts: [
      { title: "Radians", body: "$180°=\\pi$ radians. Convert by multiplying by $\\dfrac{\\pi}{180}$ or $\\dfrac{180}{\\pi}$.", example: "Example: $90°=\\frac{\\pi}{2}$ radians." },
      { title: "Unit circle values", body: "On the unit circle, $\\cos\\theta$ is the $x$-coordinate and $\\sin\\theta$ the $y$-coordinate.", example: "Example: $\\sin 30°=\\frac{1}{2}$, $\\cos 60°=\\frac{1}{2}$." },
      { title: "Pythagorean identity", body: "$\\sin^2\\theta+\\cos^2\\theta=1$ relates sine and cosine.", example: "Example: if $\\sin\\theta=\\frac{3}{5}$, then $\\cos\\theta=\\frac{4}{5}$." }
    ],
    checks: [
      { q: "Convert $180°$ to radians.", choices: ["$\\pi$", "$2\\pi$", "$\\tfrac{\\pi}{2}$", "$90$"], answer: "$\\pi$", explain: "$180°=\\pi$ rad." },
      { q: "Evaluate $\\sin 30°$.", choices: ["$\\tfrac{1}{2}$", "$\\tfrac{\\sqrt{3}}{2}$", "$1$", "$0$"], answer: "$\\tfrac{1}{2}$", explain: "Standard value." },
      { q: "$\\sin^2\\theta + \\cos^2\\theta$ equals:", choices: ["$1$", "$0$", "$2$", "$\\theta$"], answer: "$1$", explain: "Pythagorean identity." },
      { q: "Convert $\\tfrac{\\pi}{2}$ radians to degrees.", choices: ["$90°$", "$45°$", "$180°$", "$60°$"], answer: "$90°$", explain: "$\\frac{\\pi}{2}\\cdot\\frac{180}{\\pi}=90$." },
      { q: "Evaluate $\\cos 0°$.", choices: ["$1$", "$0$", "$-1$", "$\\tfrac{1}{2}$"], answer: "$1$", explain: "On the unit circle, $\\cos0=1$." }
    ],
    formulas: [{ name: "Pythagorean identity", tex: "\\sin^2\\theta+\\cos^2\\theta=1" }, { name: "Radians", tex: "180^\\circ=\\pi\\text{ rad}" }]
  },
  {
    id: 12, name: "Rational Functions",
    blurb: "Simplify rational expressions and find asymptotes.",
    concepts: [
      { title: "Simplifying", body: "Factor numerator and denominator, then cancel common factors.", example: "Example: $\\dfrac{x^2-4}{x-2}=\\dfrac{(x-2)(x+2)}{x-2}=x+2$." },
      { title: "Vertical asymptotes", body: "Occur where the denominator is zero (after canceling) — the function is undefined there.", example: "Example: $\\dfrac{1}{x-3}$ has a vertical asymptote at $x=3$." },
      { title: "Multiplying & dividing", body: "Multiply across; to divide, multiply by the reciprocal. Then simplify.", example: "Example: $\\dfrac{2}{x}\\cdot\\dfrac{x}{5}=\\dfrac{2}{5}$." }
    ],
    checks: [
      { q: "Simplify $\\dfrac{x^2 - 9}{x + 3}$.", choices: ["$x - 3$", "$x + 3$", "$x - 9$", "$x^2$"], answer: "$x - 3$", explain: "$\\frac{(x+3)(x-3)}{x+3}=x-3$." },
      { q: "Vertical asymptote of $\\dfrac{1}{x - 5}$:", choices: ["$x = 5$", "$x = -5$", "$y = 5$", "$x = 0$"], answer: "$x = 5$", explain: "Denominator zero at $x=5$." },
      { q: "Simplify $\\dfrac{6x}{2x}$.", choices: ["$3$", "$3x$", "$4x$", "$\\tfrac{1}{3}$"], answer: "$3$", explain: "Cancel $2x$." },
      { q: "$\\dfrac{x}{3} \\cdot \\dfrac{6}{x}$ equals:", choices: ["$2$", "$\\tfrac{x^2}{18}$", "$\\tfrac{6}{3}x$", "$\\tfrac{1}{2}$"], answer: "$2$", explain: "$\\frac{6x}{3x}=2$." },
      { q: "Simplify $\\dfrac{(x+2)(x-1)}{(x-1)}$.", choices: ["$x + 2$", "$x - 1$", "$x - 2$", "$(x+2)(x-1)$"], answer: "$x + 2$", explain: "Cancel $(x-1)$." }
    ],
    formulas: []
  }
];

window.MA_CURRICULUM = {
  courses: [
    { id: 'alg1', name: 'Algebra 1', short: 'A1', color: '#2dd4bf', units: window.__CURR_alg1 },
    { id: 'geo',  name: 'Geometry',  short: 'G',  color: '#f59e0b', units: window.__CURR_geo },
    { id: 'alg2', name: 'Algebra 2', short: 'A2', color: '#8b5cf6', units: window.__CURR_alg2 }
  ],
  getCourse: function (id) { return this.courses.find(function (c) { return c.id === id; }) || null; },
  getUnit: function (courseId, unitId) {
    var c = this.getCourse(courseId);
    return c ? (c.units.find(function (u) { return u.id === unitId; }) || null) : null;
  },
  totalUnits: function () { return this.courses.reduce(function (n, c) { return n + c.units.length; }, 0); }
};
/*__END_CURR__*/
