const { query } = require('../utils/database');
const audioService = require('../services/audioService');

/**
 * Assessment Service
 * Handles chat-based and audio-based assessments
 */

/**
 * Start an assessment
 */
async function startAssessment(userId, assessmentId) {
  try {
    // Get assessment details
    const assessmentResult = await query(
      'SELECT * FROM assessments WHERE id = $1',
      [assessmentId]
    );

    if (assessmentResult.rows.length === 0) {
      throw new Error('Assessment not found');
    }

    const assessment = assessmentResult.rows[0];

    // Check if user already has an in-progress response
    const existingResponse = await query(
      `SELECT id FROM assessment_responses 
       WHERE user_id = $1 AND assessment_id = $2 AND status = 'in_progress'`,
      [userId, assessmentId]
    );

    let responseId;
    if (existingResponse.rows.length > 0) {
      responseId = existingResponse.rows[0].id;
    } else {
      // Create new assessment response
      const responseResult = await query(
        `INSERT INTO assessment_responses 
         (user_id, assessment_id, responses, started_at, status)
         VALUES ($1, $2, '[]', NOW(), 'in_progress')
         RETURNING id`,
        [userId, assessmentId]
      );
      responseId = responseResult.rows[0].id;
    }

    // Get first question
    const questions = assessment.questions;
    const firstQuestion = questions && questions.length > 0 ? questions[0] : null;

    return {
      assessment_id: assessmentId,
      response_id: responseId,
      assessment_name: assessment.name,
      assessment_type: assessment.type,
      audio_enabled: assessment.audio_enabled,
      current_question: firstQuestion,
      question_index: 0,
      total_questions: questions ? questions.length : 0
    };
  } catch (error) {
    console.error('Error starting assessment:', error);
    throw error;
  }
}

/**
 * Submit answer to assessment question
 */
async function submitAnswer(userId, responseId, questionIndex, answer, audioData = null) {
  try {
    // Get assessment response
    const responseResult = await query(
      `SELECT ar.*, a.questions, a.audio_enabled
       FROM assessment_responses ar
       JOIN assessments a ON ar.assessment_id = a.id
       WHERE ar.id = $1 AND ar.user_id = $2`,
      [responseId, userId]
    );

    if (responseResult.rows.length === 0) {
      throw new Error('Assessment response not found');
    }

    const assessmentResponse = responseResult.rows[0];
    const questions = assessmentResponse.questions;
    const responses = assessmentResponse.responses || [];

    // Process audio answer if provided
    let processedAnswer = answer;
    let audioResponseData = null;

    if (audioData && assessmentResponse.audio_enabled) {
      // Transcribe audio
      const transcription = await audioService.transcribeAudio(audioData);
      processedAnswer = transcription.text;
      audioResponseData = {
        audio_url: audioData.url || null,
        transcript: transcription.text
      };
    }

    // Update responses array
    responses[questionIndex] = {
      question_index: questionIndex,
      question: questions[questionIndex],
      answer: processedAnswer,
      audio_response: audioResponseData,
      answered_at: new Date().toISOString()
    };

    // Update audio_responses if audio was used
    let audioResponses = assessmentResponse.audio_responses || {};
    if (audioResponseData) {
      audioResponses[questionIndex] = audioResponseData;
    }

    // Check if assessment is complete
    const isComplete = responses.length >= questions.length;
    const status = isComplete ? 'completed' : 'in_progress';

    // Calculate score if assessment is complete (simplified - can be enhanced)
    let score = null;
    if (isComplete) {
      score = calculateScore(questions, responses);
    }

    // Update assessment response
    await query(
      `UPDATE assessment_responses 
       SET responses = $1, 
           audio_responses = $2,
           status = $3,
           score = $4,
           completed_at = CASE WHEN $3 = 'completed' THEN NOW() ELSE completed_at END
       WHERE id = $5`,
      [
        JSON.stringify(responses),
        JSON.stringify(audioResponses),
        status,
        score,
        responseId
      ]
    );

    // Get next question or return completion
    if (isComplete) {
      return {
        completed: true,
        score: score,
        response_id: responseId
      };
    } else {
      const nextQuestionIndex = questionIndex + 1;
      return {
        completed: false,
        next_question: questions[nextQuestionIndex],
        question_index: nextQuestionIndex,
        total_questions: questions.length
      };
    }
  } catch (error) {
    console.error('Error submitting answer:', error);
    throw error;
  }
}

/**
 * Calculate assessment score (simplified - should be customized per assessment type)
 */
function calculateScore(questions, responses) {
  // Simple scoring: count answered questions / total questions
  // In production, this would be customized per assessment type
  const answeredCount = responses.filter(r => r && r.answer).length;
  const totalQuestions = questions.length;
  
  return (answeredCount / totalQuestions) * 100;
}

/**
 * Get assessment results
 */
async function getAssessmentResults(userId, responseId) {
  try {
    const result = await query(
      `SELECT ar.*, a.name, a.type, a.description
       FROM assessment_responses ar
       JOIN assessments a ON ar.assessment_id = a.id
       WHERE ar.id = $1 AND ar.user_id = $2`,
      [responseId, userId]
    );

    if (result.rows.length === 0) {
      throw new Error('Assessment response not found');
    }

    return result.rows[0];
  } catch (error) {
    console.error('Error getting assessment results:', error);
    throw error;
  }
}

/**
 * Get user's assessment history
 */
async function getUserAssessmentHistory(userId, limit = 50) {
  try {
    const result = await query(
      `SELECT ar.*, a.name, a.type
       FROM assessment_responses ar
       JOIN assessments a ON ar.assessment_id = a.id
       WHERE ar.user_id = $1
       ORDER BY ar.completed_at DESC NULLS LAST, ar.started_at DESC
       LIMIT $2`,
      [userId, limit]
    );

    return result.rows;
  } catch (error) {
    console.error('Error getting assessment history:', error);
    throw error;
  }
}

/**
 * Get available assessments
 */
async function getAvailableAssessments(userId, includeAssigned = true) {
  try {
    let queryText = `
      SELECT DISTINCT a.*
      FROM assessments a
    `;

    if (includeAssigned) {
      queryText += `
        LEFT JOIN assessment_assignments aa ON a.id = aa.assessment_id AND aa.assignee_id = $1
        WHERE aa.id IS NOT NULL OR a.id NOT IN (
          SELECT assessment_id FROM assessment_assignments WHERE assignee_id = $1
        )
      `;
    }

    queryText += ` ORDER BY a.created_at DESC`;

    const result = await query(queryText, includeAssigned ? [userId] : []);

    return result.rows;
  } catch (error) {
    console.error('Error getting available assessments:', error);
    throw error;
  }
}

module.exports = {
  startAssessment,
  submitAnswer,
  getAssessmentResults,
  getUserAssessmentHistory,
  getAvailableAssessments
};

