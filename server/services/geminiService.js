import { GoogleGenerativeAI } from '@google/generative-ai';
import { ENV } from '../config/env.js';

let genAI = null;
if (ENV.GEMINI_API_KEY) {
  genAI = new GoogleGenerativeAI(ENV.GEMINI_API_KEY);
}

const MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite-preview',
  'gemini-flash-latest',
];

const getModel = (modelName = MODEL_CANDIDATES[0], jsonMode = false) => {
  if (!genAI) return null;
  const config = jsonMode ? { responseMimeType: 'application/json' } : undefined;
  return genAI.getGenerativeModel({
    model: modelName,
    generationConfig: config,
  });
};

const generateWithRetry = async (prompt, jsonMode = false) => {
  for (const modelName of MODEL_CANDIDATES) {
    const model = getModel(modelName, jsonMode);
    if (!model) return null;
    try {
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      console.warn(`[Gemini:${modelName}] Request failed:`, err.message);
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }
  return null;
};

const parseJsonResponse = (text) => {
  const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const objectMatch = cleaned.match(/\{[\s\S]*\}/);
    const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
    const raw = objectMatch ? objectMatch[0] : arrayMatch ? arrayMatch[0] : cleaned;
    return JSON.parse(raw);
  }
};

/**
 * 1. AI Project Plan Generator
 */
export const generateProjectPlan = async (projectGoal, techStack = 'MERN Stack') => {
  const prompt = `Act as an expert technical project architect. Generate a structured JSON project plan for the goal: "${projectGoal}" using ${techStack}. Return pure JSON with fields: { "title": string, "description": string, "category": string, "milestones": [{"name": string, "tasks": [{"title": string, "priority": "Urgent"|"High"|"Medium"|"Low", "estimatedDays": number}]}] }`;
  const text = await generateWithRetry(prompt, true);
  if (text) {
    try {
      const parsed = parseJsonResponse(text);
      return { ...parsed, source: 'gemini' };
    } catch (err) {
      console.warn('[Gemini] JSON parse fallback for project plan:', err.message);
    }
  }

  return {
    title: projectGoal || 'Automated Architecture Initiative',
    description: `AI-structured roadmap for ${projectGoal} with phased deliverables and technical tasks.`,
    category: 'Engineering',
    source: 'fallback',
    milestones: [
      {
        name: 'Phase 1: Architecture & Data Modeling',
        tasks: [
          { title: 'Schema specification & DB indexes', priority: 'High', estimatedDays: 2 },
          { title: 'API contract & auth flow definition', priority: 'High', estimatedDays: 3 },
        ],
      },
      {
        name: 'Phase 2: Core Feature Implementation',
        tasks: [
          { title: 'Business logic controllers & handlers', priority: 'Urgent', estimatedDays: 4 },
          { title: 'Frontend components & state stores', priority: 'Medium', estimatedDays: 4 },
        ],
      },
    ],
  };
};

/**
 * 2. AI Task Breakdown
 */
export const breakdownTask = async (taskTitle, context = '') => {
  const prompt = `Break down the task "${taskTitle}" (Context: ${context}) into 4-6 concise actionable subtasks. Return pure JSON array of strings: ["subtask 1", "subtask 2", ...]`;
  const text = await generateWithRetry(prompt, true);
  if (text) {
    try {
      const parsed = parseJsonResponse(text);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch (err) {
      console.warn('[Gemini] JSON parse fallback for subtasks:', err.message);
    }
  }

  return [
    `Audit requirements and acceptance criteria for "${taskTitle}"`,
    `Implement data model modifications and validations`,
    `Build UI components with accessible form controls`,
    `Write unit tests and verify edge cases`,
    `Open PR for peer code review and CI verification`,
  ];
};

/**
 * 3. AI Sprint Risk Predictor
 */
export const predictSprintRisk = async (sprintData) => {
  const prompt = `Analyze these real workspace metrics and project/task data: ${JSON.stringify(sprintData)}. Return pure JSON { "healthScore": number, "predictedDelivery": number, "riskLevel": "Low"|"Medium"|"High", "anomalies": [{"title": string, "severity": "High"|"Medium"|"Low", "recommendation": string}] }`;
  const text = await generateWithRetry(prompt, true);
  if (text) {
    try {
      const parsed = parseJsonResponse(text);
      return { ...parsed, source: 'gemini' };
    } catch (err) {
      console.warn('[Gemini] JSON parse fallback for risk predictor:', err.message);
    }
  }

  return {
    healthScore: 88,
    predictedDelivery: 91.4,
    riskLevel: 'Medium',
    source: 'fallback',
    anomalies: [
      {
        title: 'Code Review Latency in Sprint',
        severity: 'High',
        recommendation: 'Reassign overdue reviews to balance team workload.',
      },
      {
        title: 'Unestimated Backlog Items',
        severity: 'Medium',
        recommendation: 'Decompose large tasks into smaller subtasks before sprint start.',
      },
    ],
  };
};

/**
 * 4. AI Workspace Copilot Query
 */
export const askCopilot = async (question, context = '') => {
  const prompt = `You are WorkNest Copilot, an expert AI project management advisor. Answer the following user query accurately and concisely with clean markdown formatting:\nQuery: "${question}"\nContext: ${context}`;
  const text = await generateWithRetry(prompt, false);
  if (text) {
    return text;
  }

  return `**WorkNest AI Copilot Analysis**: Based on your query ("${question}"), focus on clearing high-priority blockers first and breaking large tasks into smaller deliverables.`;
};
