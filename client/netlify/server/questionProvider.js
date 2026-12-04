const questionBank = [
  // React
  {
    skill: "React",
    difficulty: "Easy",
    question: "What is the Virtual DOM in React, and why is it useful?",
  },
  {
    skill: "React",
    difficulty: "Easy",
    question: "What is the difference between props and state in React?",
  },
  {
    skill: "React",
    difficulty: "Medium",
    question: "What is the difference between useEffect and useMemo?",
  },
  {
    skill: "React",
    difficulty: "Hard",
    question: "How would you optimize the performance of a large React application?",
  },

  // Node.js
  {
    skill: "Node.js",
    difficulty: "Easy",
    question: "What is Node.js, and how is it different from browser JavaScript?",
  },
  {
    skill: "Node.js",
    difficulty: "Medium",
    question: "Explain the Node.js event loop and non-blocking I/O.",
  },
  {
    skill: "Node.js",
    difficulty: "Hard",
    question: "How would you handle high traffic and CPU-bound tasks in a Node.js application?",
  },

  // JavaScript
  {
    skill: "JavaScript",
    difficulty: "Easy",
    question: "What is the difference between let, const, and var?",
  },
  {
    skill: "JavaScript",
    difficulty: "Medium",
    question: "Explain closures in JavaScript with a practical example.",
  },
  {
    skill: "JavaScript",
    difficulty: "Hard",
    question: "Explain the difference between the event loop, microtasks, and macrotasks.",
  },

  // MongoDB
  {
    skill: "MongoDB",
    difficulty: "Easy",
    question: "What is the difference between SQL databases and MongoDB?",
  },
  {
    skill: "MongoDB",
    difficulty: "Medium",
    question: "What are indexes in MongoDB, and how do they affect read and write performance?",
  },
  {
    skill: "MongoDB",
    difficulty: "Hard",
    question: "How do you design schemas for one-to-many relationships in MongoDB (embedding vs referencing)?",
  },

  // DSA
  {
    skill: "DSA",
    difficulty: "Easy",
    question: "What is the difference between an array and a linked list?",
  },
  {
    skill: "DSA",
    difficulty: "Medium",
    question: "How would you find a pair of numbers whose sum equals a target efficiently?",
  },
  {
    skill: "DSA",
    difficulty: "Hard",
    question: "Explain how an LRU Cache works and how you would implement it in O(1) time.",
  },

  // SQL
  {
    skill: "SQL",
    difficulty: "Easy",
    question: "What is the difference between WHERE and HAVING in SQL?",
  },
  {
    skill: "SQL",
    difficulty: "Medium",
    question: "Explain the difference between INNER JOIN, LEFT JOIN, and RIGHT JOIN.",
  },
  {
    skill: "SQL",
    difficulty: "Hard",
    question: "What are database transactions and ACID properties? Explain isolation levels.",
  },

  // System Design
  {
    skill: "System Design",
    difficulty: "Easy",
    question: "What is load balancing, and why is it used in distributed systems?",
  },
  {
    skill: "System Design",
    difficulty: "Medium",
    question: "How would you design a scalable URL shortening service?",
  },
  {
    skill: "System Design",
    difficulty: "Hard",
    question: "How would you design a distributed rate limiter for an API gateway?",
  },

  // Express.js
  {
    skill: "Express.js",
    difficulty: "Easy",
    question: "What is middleware in Express.js and how does next() work?",
  },
  {
    skill: "Express.js",
    difficulty: "Medium",
    question: "How do you structure error-handling middleware in Express.js?",
  },
  {
    skill: "Express.js",
    difficulty: "Hard",
    question: "How would you secure an Express.js REST API against common attacks?",
  },

  // HTML & CSS
  {
    skill: "HTML & CSS",
    difficulty: "Easy",
    question: "What is semantic HTML, and why is it important for accessibility and SEO?",
  },
  {
    skill: "HTML & CSS",
    difficulty: "Medium",
    question: "Explain the difference between Flexbox and CSS Grid, and when to use each.",
  },
  {
    skill: "HTML & CSS",
    difficulty: "Hard",
    question: "Explain CSS specificity, stacking contexts, and how z-index behaves.",
  },

  // Python
  {
    skill: "Python",
    difficulty: "Easy",
    question: "What is the difference between a list and a tuple in Python?",
  },
  {
    skill: "Python",
    difficulty: "Medium",
    question: "Explain Python decorators and generators with a use case for each.",
  },
  {
    skill: "Python",
    difficulty: "Hard",
    question: "What is the Global Interpreter Lock (GIL) in Python and how does it affect concurrency?",
  },
];

export const getQuestions = ({ skills, difficulty, count }) => {
  const normalizedSkills = skills.map((skill) => skill.toLowerCase());

  // 1. Exact skill + difficulty matches
  let matchingQuestions = questionBank.filter((item) => {
    const skillMatches = normalizedSkills.includes(item.skill.toLowerCase());
    const difficultyMatches = item.difficulty === difficulty;
    return skillMatches && difficultyMatches;
  });

  // 2. Other difficulties for the selected skills
  if (matchingQuestions.length < count) {
    const additionalSkillQuestions = questionBank.filter(
      (item) =>
        normalizedSkills.includes(item.skill.toLowerCase()) &&
        !matchingQuestions.includes(item)
    );

    matchingQuestions = [...matchingQuestions, ...additionalSkillQuestions];
  }

  // 3. General fallback from remaining questions so exact count is returned
  if (matchingQuestions.length < count) {
    const fallbackQuestions = questionBank.filter(
      (item) => !matchingQuestions.includes(item)
    );
    matchingQuestions = [...matchingQuestions, ...fallbackQuestions];
  }

  return matchingQuestions.slice(0, count).map((item, index) => ({
    questionId: `q${index + 1}`,
    question: item.question,
    skill: item.skill,
    difficulty: item.difficulty,
  }));
};
