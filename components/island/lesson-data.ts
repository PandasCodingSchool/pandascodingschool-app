export interface IslandLesson {
  id: string;
  title: string;
  tag: string;
  xp: number;
  snippet: string;
  description: string;
}

export const ISLAND_LESSONS: Record<string, IslandLesson> = {
  bamboo: {
    id: "lesson_03",
    title: "Loops & Bamboo",
    tag: "Python • Loops",
    xp: 100,
    snippet: `for stalk in range(3):\n    grow_bamboo(stalk, height="tall")\nprint("Bamboo forest ready!")`,
    description: "Repeat actions cleanly with Python for-loops.",
  },
  codeblock: {
    id: "lesson_01",
    title: "Functions & Logic",
    tag: "Python • Basics",
    xp: 100,
    snippet: `def learn(topic="3D Coding"):\n    return f"Hello Pandas! Learning {topic}"\n\nprint(learn())`,
    description: "Package reusable code into clean functions.",
  },
  node: {
    id: "lesson_02",
    title: "Circuit Variables",
    tag: "JS • State",
    xp: 120,
    snippet: `const xp = 100;\nlet activeNode = true;\nconsole.log(\`Node lit: +\${xp} XP\`);`,
    description: "Store and update live state across your island.",
  },
  laptop: {
    id: "lesson_04",
    title: "Panda Sandbox",
    tag: "Interactive • Live",
    xp: 150,
    snippet: `print("Hello Pandas!")\n# Press Run Code to light the island`,
    description: "Write code and watch the 3D island react in real time.",
  },
};
