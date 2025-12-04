const { query } = require('../utils/database');
const aiService = require('./aiService');

/**
 * Problem Decomposition Service
 * Handles SCAMPER and 5 Whys interactive chatbot flows
 */

/**
 * Generate SCAMPER questions for a problem
 * SCAMPER: Substitute, Combine, Adapt, Modify, Put to another use, Eliminate, Reverse
 */
function generateSCAMPERQuestions(problem) {
  return [
    {
      step: 1,
      letter: 'S',
      category: 'Substitute',
      question: `What can you substitute in "${problem}" to make it better or different?`,
      guidance: 'Think about replacing parts, people, processes, or ideas'
    },
    {
      step: 2,
      letter: 'C',
      category: 'Combine',
      question: `What can you combine with "${problem}" to create something new?`,
      guidance: 'Consider merging ideas, processes, or resources'
    },
    {
      step: 3,
      letter: 'A',
      category: 'Adapt',
      question: `What can you adapt from another context to solve "${problem}"?`,
      guidance: 'Look for solutions from other industries or situations'
    },
    {
      step: 4,
      letter: 'M',
      category: 'Modify',
      question: `How can you modify or magnify "${problem}" to see it differently?`,
      guidance: 'Think about changing size, shape, or approach'
    },
    {
      step: 5,
      letter: 'P',
      category: 'Put to another use',
      question: `How can you put "${problem}" to another use or purpose?`,
      guidance: 'Consider alternative applications or contexts'
    },
    {
      step: 6,
      letter: 'E',
      category: 'Eliminate',
      question: `What can you eliminate from "${problem}" to simplify it?`,
      guidance: 'Remove unnecessary parts or constraints'
    },
    {
      step: 7,
      letter: 'R',
      category: 'Reverse',
      question: `How can you reverse or rearrange "${problem}" to find a solution?`,
      guidance: 'Flip the perspective or change the order'
    }
  ];
}

/**
 * Generate 5 Whys questions for a problem
 */
function generate5WhysQuestions(problem) {
  // Generate natural, conversational questions without quoting the problem
  // The AI will incorporate context naturally
  return [
    {
      step: 1,
      question: `What do you think might be causing this?`,
      guidance: 'Think about the immediate cause'
    },
    {
      step: 2,
      question: 'And what do you think leads to that?',
      guidance: 'Dig deeper into the root cause'
    },
    {
      step: 3,
      question: 'What might be behind that?',
      guidance: 'Continue exploring underlying reasons'
    },
    {
      step: 4,
      question: 'What do you think is really at the root of this?',
      guidance: 'Look for systemic or fundamental causes'
    },
    {
      step: 5,
      question: 'What do you feel is the deepest underlying cause?',
      guidance: 'Find the deepest root cause'
    }
  ];
}

/**
 * Start a problem decomposition session
 * @param {number} userId - User ID
 * @param {string} problem - Problem description
 * @param {string} framework - 'SCAMPER' or '5_WHYS'
 * @returns {Object} Session object
 */
async function startDecomposition(userId, problem, framework) {
  try {
    if (!['SCAMPER', '5_WHYS'].includes(framework)) {
      throw new Error('Invalid framework. Must be SCAMPER or 5_WHYS');
    }

    const questions = framework === 'SCAMPER'
      ? generateSCAMPERQuestions(problem)
      : generate5WhysQuestions(problem);

    const totalSteps = questions.length;

    const result = await query(
      `INSERT INTO problem_decomposition_sessions 
       (user_id, original_problem, framework_type, total_steps, questions, current_step, status)
       VALUES ($1, $2, $3, $4, $5, 1, 'in_progress')
       RETURNING *`,
      [
        userId,
        problem,
        framework,
        totalSteps,
        JSON.stringify(questions)
      ]
    );

    const session = result.rows[0];
    return {
      ...session,
      questions: typeof session.questions === 'string'
        ? JSON.parse(session.questions)
        : session.questions
    };
  } catch (error) {
    console.error('Start decomposition error:', error);
    throw error;
  }
}

/**
 * Get next question in the decomposition flow
 * @param {number} sessionId - Session ID
 * @returns {Object} Next question or null if complete
 */
async function getNextQuestion(sessionId) {
  try {
    const result = await query(
      'SELECT * FROM problem_decomposition_sessions WHERE id = $1',
      [sessionId]
    );

    if (result.rows.length === 0) {
      throw new Error('Session not found');
    }

    const session = result.rows[0];
    const questions = typeof session.questions === 'string'
      ? JSON.parse(session.questions)
      : session.questions;

    const answers = typeof session.answers === 'string'
      ? JSON.parse(session.answers)
      : session.answers;

    const currentStep = session.current_step;

    if (currentStep > session.total_steps) {
      return null; // All questions answered
    }

    const currentQuestion = questions[currentStep - 1];

    return {
      session_id: sessionId,
      framework: session.framework_type,
      step: currentStep,
      total_steps: session.total_steps,
      question: currentQuestion,
      progress: `${session.framework_type} - Question ${currentStep} of ${session.total_steps}`
    };
  } catch (error) {
    console.error('Get next question error:', error);
    throw error;
  }
}

/**
 * Submit answer and move to next step
 * @param {number} sessionId - Session ID
 * @param {string} answer - User's answer
 * @returns {Object} Updated session and next question
 */
async function submitAnswer(sessionId, answer) {
  try {
    const sessionResult = await query(
      'SELECT * FROM problem_decomposition_sessions WHERE id = $1',
      [sessionId]
    );

    if (sessionResult.rows.length === 0) {
      throw new Error('Session not found');
    }

    const session = sessionResult.rows[0];
    const questions = typeof session.questions === 'string'
      ? JSON.parse(session.questions)
      : session.questions;

    let answers = typeof session.answers === 'string'
      ? JSON.parse(session.answers)
      : session.answers;

    // Store answer for current step
    answers[session.current_step] = {
      question: questions[session.current_step - 1],
      answer: answer,
      answered_at: new Date().toISOString()
    };

    const nextStep = session.current_step + 1;
    const isComplete = nextStep > session.total_steps;

    // Update session
    await query(
      `UPDATE problem_decomposition_sessions 
       SET answers = $1, 
           current_step = $2,
           status = CASE WHEN $3 THEN 'completed' ELSE 'in_progress' END,
           updated_at = NOW()
       WHERE id = $4`,
      [JSON.stringify(answers), nextStep, isComplete, sessionId]
    );

    // Generate decomposition result if complete
    let decompositionResult = null;
    if (isComplete) {
      decompositionResult = await completeDecomposition(sessionId);
    }

    // Get next question
    const nextQuestion = isComplete ? null : await getNextQuestion(sessionId);

    return {
      session_id: sessionId,
      current_step: nextStep,
      is_complete: isComplete,
      next_question: nextQuestion,
      decomposition_result: decompositionResult
    };
  } catch (error) {
    console.error('Submit answer error:', error);
    throw error;
  }
}

/**
 * Complete decomposition and generate final breakdown
 * @param {number} sessionId - Session ID
 * @returns {Object} Decomposition result
 */
async function completeDecomposition(sessionId) {
  try {
    const sessionResult = await query(
      'SELECT * FROM problem_decomposition_sessions WHERE id = $1',
      [sessionId]
    );

    if (sessionResult.rows.length === 0) {
      throw new Error('Session not found');
    }

    const session = sessionResult.rows[0];
    const questions = typeof session.questions === 'string'
      ? JSON.parse(session.questions)
      : session.questions;

    const answers = typeof session.answers === 'string'
      ? JSON.parse(session.answers)
      : session.answers;

    // Generate structured breakdown using AI
    const breakdownPrompt = `Based on the following problem decomposition using ${session.framework_type}:

Problem: ${session.original_problem}

Answers:
${Object.entries(answers).map(([step, data]) => 
  `Step ${step}: ${data.question.question || data.question}\nAnswer: ${data.answer}`
).join('\n\n')}

Please provide a structured breakdown with 3-5 sub-parts, each with:
- Sub-part name
- Objective
- Key insights from the decomposition

Format as JSON with structure:
{
  "sub_parts": [
    {
      "name": "...",
      "objective": "...",
      "insights": "..."
    }
  ]
}`;

    const aiResponse = await aiService.generateChatResponse(
      breakdownPrompt,
      null,
      null,
      []
    );

    // Parse AI response (assuming it returns JSON)
    let decompositionResult;
    try {
      // Try to extract JSON from response
      // aiService.generateChatResponse returns a string directly
      const responseText = typeof aiResponse === 'string' ? aiResponse : (aiResponse.response || JSON.stringify(aiResponse));
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        decompositionResult = JSON.parse(jsonMatch[0]);
      } else {
        // Fallback: create structured breakdown from answers
        decompositionResult = {
          problem: session.original_problem,
          sub_parts: Object.entries(answers).map(([step, data], index) => ({
            name: `Sub-part ${index + 1}`,
            objective: `Address: ${data.answer.substring(0, 100)}`,
            insights: data.answer
          }))
        };
      }
    } catch (parseError) {
      // Fallback structured breakdown
      decompositionResult = {
        problem: session.original_problem,
        sub_parts: Object.entries(answers).map(([step, data], index) => ({
          name: `Sub-part ${index + 1}`,
          objective: `Address: ${data.answer.substring(0, 100)}`,
          insights: data.answer
        }))
      };
    }
    
    // Ensure problem field is included
    if (!decompositionResult.problem) {
      decompositionResult.problem = session.original_problem;
    }

    // Store decomposition result
    await query(
      `UPDATE problem_decomposition_sessions 
       SET decomposition_result = $1, updated_at = NOW()
       WHERE id = $2`,
      [JSON.stringify(decompositionResult), sessionId]
    );

    return decompositionResult;
  } catch (error) {
    console.error('Complete decomposition error:', error);
    throw error;
  }
}

/**
 * Get decomposition result
 * @param {number} sessionId - Session ID
 * @returns {Object} Decomposition result
 */
async function getDecompositionResult(sessionId) {
  try {
    const result = await query(
      'SELECT decomposition_result FROM problem_decomposition_sessions WHERE id = $1',
      [sessionId]
    );

    if (result.rows.length === 0) {
      throw new Error('Session not found');
    }

    const decompositionResult = result.rows[0].decomposition_result;

    if (!decompositionResult) {
      return null;
    }

    return typeof decompositionResult === 'string'
      ? JSON.parse(decompositionResult)
      : decompositionResult;
  } catch (error) {
    console.error('Get decomposition result error:', error);
    throw error;
  }
}

module.exports = {
  startDecomposition,
  getNextQuestion,
  submitAnswer,
  completeDecomposition,
  getDecompositionResult
};

