const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const apiKey = process.env.GEMINI_API_KEY;
let genAI = null;

if (apiKey && apiKey !== 'your_gemini_api_key_here') {
  genAI = new GoogleGenerativeAI(apiKey);
}

/**
 * Generates interview questions based on category and difficulty.
 * @param {string} category - e.g. 'Frontend', 'Backend', 'Full Stack', 'DSA', 'HR'
 * @param {string} difficulty - e.g. 'Easy', 'Medium', 'Hard'
 * @returns {Promise<string[]>} List of 5 interview questions
 */
async function generateQuestions(category, difficulty) {
  if (!genAI) {
    console.warn('⚠️ [InterviewAI] Gemini API key is missing. Returning mock questions.');
    return getMockQuestions(category, difficulty);
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
You are an expert technical interviewer.
Generate exactly 5 realistic, challenging interview questions for a candidate applying for a position with the following details:
- Category/Role: "${category}"
- Experience/Difficulty Level: "${difficulty}" (Easy, Medium, Hard)

The questions should test relevant technical skills, design concepts, problem-solving, or scenario-based behavioral aspects appropriate for the "${difficulty}" difficulty.

You MUST respond with a single valid JSON object containing exactly the following key:
- "questions": an array of 5 strings (the questions)

Rules:
- Respond ONLY with the JSON object.
- Do NOT add markdown blocks like \`\`\`json or \`\`\`. Just raw JSON string.
- Make sure the JSON is perfectly valid and can be parsed with JSON.parse().
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let responseText = response.text().trim();

    if (responseText.startsWith('```')) {
      responseText = responseText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
    }

    try {
      const parsedData = JSON.parse(responseText);
      if (Array.isArray(parsedData.questions) && parsedData.questions.length > 0) {
        return parsedData.questions.slice(0, 5);
      }
      throw new Error('Invalid questions format from AI');
    } catch (parseError) {
      console.error('Failed to parse AI questions JSON:', responseText);
      return getMockQuestions(category, difficulty);
    }
  } catch (error) {
    console.error('Gemini API Error generating questions:', error);
    return getMockQuestions(category, difficulty);
  }
}

/**
 * Evaluates the candidate's answers.
 * @param {string} category 
 * @param {string} difficulty 
 * @param {Array<{id: number, questionText: string, answerText: string}>} QAs - Array of questions with submitted answer details
 * @returns {Promise<object>} Detailed evaluation matching the feedback table structure
 */
async function evaluateAnswers(category, difficulty, QAs) {
  if (!genAI) {
    console.warn('⚠️ [InterviewAI] Gemini API key is missing. Returning mock evaluation.');
    return getMockEvaluation(category, difficulty, QAs);
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
You are an expert interviewer and career coach.
Evaluate the candidate's responses for an "${category}" interview at "${difficulty}" difficulty level.

Here is the list of questions and the candidate's answers:
${QAs.map((qa, i) => `
---
Question ${i + 1}: ${qa.questionText}
Candidate's Answer: ${qa.answerText || '(No answer provided)'}
`).join('\n')}
---

Please evaluate each answer individually.
You MUST respond with a single valid JSON object containing exactly the following keys:
1. "evaluations": an array of objects corresponding to the questions in the exact same order. Each object must contain:
    - "score" (number, 0 to 100 representing the score for this specific answer)
    - "strengths" (string, summarizing the positive points in the answer)
    - "weaknesses" (string, explaining the shortcomings or missing points in the answer)
    - "suggestedAnswer" (string, a concise, high-quality ideal answer for this question)

Rules:
- Respond ONLY with the JSON object.
- Do NOT add markdown blocks like \`\`\`json or \`\`\`. Just raw JSON string.
- Make sure the JSON is perfectly valid and can be parsed with JSON.parse().
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let responseText = response.text().trim();

    if (responseText.startsWith('```')) {
      responseText = responseText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
    }

    try {
      const parsedData = JSON.parse(responseText);
      
      // Ensure all evaluations are complete and properly matched
      const evaluations = QAs.map((qa, index) => {
        const aiEval = (parsedData.evaluations && parsedData.evaluations[index]) || {};
        return {
          questionId: qa.id,
          answerId: qa.answerId,
          score: Number(aiEval.score) || (qa.answerText ? 60 : 0),
          strengths: aiEval.strengths || 'Valid effort to structure the answer.',
          weaknesses: aiEval.weaknesses || 'Could improve details or explain edge cases.',
          suggestedAnswer: aiEval.suggestedAnswer || 'Consider explaining the core concepts, common patterns, and practical code or system designs.'
        };
      });

      return { evaluations };
    } catch (parseError) {
      console.error('Failed to parse evaluation JSON from AI:', responseText);
      return getMockEvaluation(category, difficulty, QAs);
    }
  } catch (error) {
    console.error('Gemini API Error during evaluation:', error);
    return getMockEvaluation(category, difficulty, QAs);
  }
}

/**
 * Returns mock questions based on category and difficulty
 */
function getMockQuestions(category, difficulty) {
  const cat = category.toLowerCase();
  const diff = difficulty.toLowerCase();
  
  if (cat.includes('frontend')) {
    if (diff === 'hard') {
      return [
        "Explain React's Fiber architecture and how it schedules updates.",
        "How do you implement code-splitting, lazy loading, and bundle optimization in Webpack/Vite?",
        "Describe how to build a custom React state manager similar to Zustand or Redux from scratch.",
        "What are web workers? When and how would you use them in a React app?",
        "Explain how to secure a frontend application against CSRF, XSS, and clickjacking."
      ];
    } else if (diff === 'easy') {
      return [
        "What is the difference between state and props in React?",
        "What is the purpose of React hooks? Name three commonly used hooks.",
        "What are semantic HTML tags and why are they important?",
        "Explain the difference between let, const, and var in JavaScript.",
        "How do you fetch data from an API in a React component?"
      ];
    } else {
      // Medium
      return [
        "Explain the virtual DOM reconciliation process and how keys help.",
        "Compare React Context API with Redux. When should you use which?",
        "What is the Event Loop in JavaScript? Explain microtasks and macrotasks.",
        "Explain React.memo, useMemo, and useCallback. Give examples of when to use them.",
        "How do you handle client-side routing in React? What is the difference between hash routing and browser routing?"
      ];
    }
  }

  if (cat.includes('backend')) {
    if (diff === 'hard') {
      return [
        "Design a high-throughput, distributed rate limiter for a microservice environment.",
        "Explain database transaction isolation levels (Read Uncommitted, Read Committed, Repeatable Read, Serializable) and dirty reads.",
        "How does the Event Loop in Node.js work? Explain phases like timers, poll, and check.",
        "How do you implement horizontal scaling and zero-downtime deployments for an Express server?",
        "Explain how to design an API authentication system using access and refresh tokens, detailing security practices."
      ];
    } else if (diff === 'easy') {
      return [
        "What is the difference between Node.js and client-side JavaScript?",
        "What are HTTP status codes? Give examples of 2xx, 4xx, and 5xx codes.",
        "What is the difference between GET and POST requests?",
        "Explain what a database schema is and how tables relate via primary and foreign keys.",
        "What is Express.js middleware and what is it used for?"
      ];
    } else {
      // Medium
      return [
        "Explain the difference between SQL (MySQL) and NoSQL (MongoDB) databases. When do you choose which?",
        "What is database indexing? Explain how B-Trees make indexing fast, and the costs of indexing.",
        "How do you hash and store user passwords securely in Node.js? Why is bcrypt used?",
        "Explain JWT authentication. How do you prevent token theft and manage sessions?",
        "How do you handle file uploads in an Express API? Explain streaming vs. buffer uploads."
      ];
    }
  }

  if (cat.includes('full stack')) {
    return [
      `What is CORS and how do you configure it in an Express backend and React frontend? (Difficulty: ${difficulty})`,
      "How do you implement a real-time notification system using WebSockets/Socket.io?",
      "Design a system architecture for an e-commerce cart that syncs guest users with registered profiles.",
      "Explain the performance tradeoffs between SSR (Server-Side Rendering) and CSR (Client-Side Rendering).",
      "Describe how you would structure database schemas and relations for a blogging platform with comments, likes, and tags."
    ];
  }

  if (cat.includes('dsa')) {
    if (diff === 'hard') {
      return [
        "Given an array of integers, find the maximum path sum in a binary tree.",
        "Explain how to solve the Traveling Salesperson Problem using Dynamic Programming.",
        "Design and implement a Least Recently Used (LRU) Cache in O(1) time complexity.",
        "Given a graph, how do you detect cycles and find the shortest path in a weighted graph?",
        "Explain the logic of Merge Sort and Quick Sort, and compare their worst-case time complexities."
      ];
    } else if (diff === 'easy') {
      return [
        "Given a string, write a function to reverse it.",
        "What is a Stack and a Queue? Explain their differences and write down their primary operations.",
        "Explain Binary Search. What is its time complexity compared to Linear Search?",
        "Given an array of numbers, write a function to find the maximum and minimum elements.",
        "What is a Singly Linked List? How does it differ from a Doubly Linked List?"
      ];
    } else {
      // Medium
      return [
        "Given a string containing parentheses, brackets, and braces, determine if it is valid (balanced).",
        "Explain how to implement depth-first search (DFS) and breadth-first search (BFS) on a graph.",
        "Given an array of integers, find two numbers that add up to a specific target (Two Sum).",
        "How do you find the middle element of a linked list in a single pass?",
        "What is a Hash Table? How do you resolve hash collisions?"
      ];
    }
  }

  // HR / Behavioral
  return [
    `Tell me about a time you had a conflict with a team member. How did you resolve it?`,
    "Why do you want to join our organization, and how do you handle strict deadlines?",
    "Describe a time you failed to deliver a project on time. What did you learn and how did you manage client communication?",
    "How do you keep your technical skills up-to-date with emerging industry trends?",
    "Where do you see yourself in five years? How does this role align with your career aspirations?"
  ];
}

/**
 * Returns mock evaluation for offline testing
 */
function getMockEvaluation(category, difficulty, QAs) {
  const evaluations = QAs.map((qa) => {
    const answerLen = qa.answerText ? qa.answerText.trim().length : 0;
    let score = 0;
    let strengths = '';
    let weaknesses = '';
    let suggestedAnswer = '';

    if (answerLen === 0) {
      score = 0;
      strengths = "No strengths detected since no answer was submitted.";
      weaknesses = "The answer field was left blank. You must attempt the question to receive feedback.";
      suggestedAnswer = "An ideal response would explain the definitions, state benefits, and illustrate with a practical example.";
    } else if (answerLen < 15) {
      score = 45;
      strengths = "Briefly attempted to identify the core keyword.";
      weaknesses = "Extremely brief answer. It does not provide any context, architectural explanations, or structural code components.";
      suggestedAnswer = "To answer this successfully, define the concept first, discuss its applications, and outline a simple code template or flow.";
    } else if (answerLen < 60) {
      score = 75;
      strengths = "Clear description of the core principle.";
      weaknesses = "Lacks detailed discussion on performance, scaling, or edge cases. There is no real-world project usage or technical deep-dive.";
      suggestedAnswer = "Provide a comprehensive response: 1) Core definition, 2) Technical mechanism, 3) Contrast with alternative methods, and 4) Real-world usage case.";
    } else {
      score = Math.floor(Math.random() * (96 - 82) + 82);
      strengths = "Excellent technical clarity, solid structure, and good command of terms.";
      weaknesses = "Minor omission of specific low-level details, but overall highly comprehensive.";
      suggestedAnswer = "Define the concept clearly, provide code or pseudo-architecture, detail advantages/drawbacks, and end with optimization rules.";
    }

    return {
      questionId: qa.id,
      answerId: qa.answerId,
      score,
      strengths,
      weaknesses,
      suggestedAnswer
    };
  });

  return { evaluations };
}

module.exports = {
  generateQuestions,
  evaluateAnswers
};
