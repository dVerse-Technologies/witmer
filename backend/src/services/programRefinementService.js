const { query } = require('../utils/database');
const feedbackService = require('./feedbackService');

/**
 * Program Refinement Service
 * Adaptive program refinement based on outcome data
 */

/**
 * Analyze program outcomes
 * @param {number} programId - Program ID
 * @returns {Object} Program performance analysis
 */
async function analyzeProgramOutcomes(programId) {
  try {
    const programResult = await query(
      'SELECT * FROM programs WHERE id = $1',
      [programId]
    );

    if (programResult.rows.length === 0) {
      return null;
    }

    const program = programResult.rows[0];
    const tools = typeof program.tools_sequence === 'string'
      ? JSON.parse(program.tools_sequence)
      : program.tools_sequence;

    // Get feedback for each tool
    const toolFeedback = await Promise.all(
      tools.map(async (tool) => {
        const feedback = await feedbackService.getFeedbackForTool(tool.id || tool.tool_id);
        return {
          tool: tool,
          feedback: feedback
        };
      })
    );

    // Identify weak areas (tools with low completion or relevance)
    const weakAreas = toolFeedback.filter(
      tf => tf.feedback.avg_relevance < 6 || tf.feedback.completion_rate < 50
    );

    return {
      program_id: programId,
      total_tools: tools.length,
      weak_areas: weakAreas,
      overall_performance: calculateOverallPerformance(toolFeedback)
    };
  } catch (error) {
    console.error('Analyze program outcomes error:', error);
    throw error;
  }
}

function calculateOverallPerformance(toolFeedback) {
  const avgRelevance = toolFeedback.reduce((sum, tf) => sum + (tf.feedback.avg_relevance || 0), 0) / toolFeedback.length;
  const avgCompletion = toolFeedback.reduce((sum, tf) => sum + (tf.feedback.completion_rate || 0), 0) / toolFeedback.length;
  
  return {
    avg_relevance: avgRelevance,
    avg_completion_rate: avgCompletion,
    performance_score: (avgRelevance + avgCompletion) / 2
  };
}

/**
 * Suggest refinements
 * @param {number} programId - Program ID
 * @param {Object} outcomeData - Outcome data
 * @returns {Array} Refinement suggestions
 */
async function suggestRefinements(programId, outcomeData) {
  try {
    const analysis = await analyzeProgramOutcomes(programId);
    
    if (!analysis) {
      return [];
    }

    const suggestions = [];

    // Suggest booster sessions for weak areas
    if (analysis.weak_areas.length > 0) {
      suggestions.push({
        type: 'add_booster_sessions',
        message: `Add booster sessions for ${analysis.weak_areas.length} underperforming tools`,
        tools: analysis.weak_areas.map(wa => wa.tool)
      });
    }

    // Suggest tool replacements
    const underperformingTools = analysis.weak_areas.filter(
      wa => wa.feedback.avg_relevance < 5
    );

    if (underperformingTools.length > 0) {
      suggestions.push({
        type: 'replace_tools',
        message: `Consider replacing ${underperformingTools.length} underperforming tools`,
        tools: underperformingTools.map(ut => ut.tool)
      });
    }

    return suggestions;
  } catch (error) {
    console.error('Suggest refinements error:', error);
    return [];
  }
}

/**
 * Add booster sessions to program
 * @param {number} programId - Program ID
 * @param {Array} weakAreas - Weak area tools
 * @returns {Object} Updated program
 */
async function addBoosterSessions(programId, weakAreas) {
  try {
    const programResult = await query(
      'SELECT * FROM programs WHERE id = $1',
      [programId]
    );

    if (programResult.rows.length === 0) {
      throw new Error('Program not found');
    }

    const program = programResult.rows[0];
    const schedule = typeof program.schedule === 'string'
      ? JSON.parse(program.schedule)
      : program.schedule;

    // Add booster sessions to the end of the program
    const boosterWeek = {
      week: schedule.length + 1,
      theme: 'Booster Sessions',
      days: weakAreas.map((tool, index) => ({
        day: schedule.length * 7 + index + 1,
        tool: tool,
        activity: `Booster: ${tool.name || tool.title}`
      }))
    };

    schedule.push(boosterWeek);

    await query(
      `UPDATE programs 
       SET schedule = $1, updated_at = NOW()
       WHERE id = $2`,
      [JSON.stringify(schedule), programId]
    );

    return {
      program_id: programId,
      booster_sessions_added: weakAreas.length
    };
  } catch (error) {
    console.error('Add booster sessions error:', error);
    throw error;
  }
}

/**
 * Replace tools in program
 * @param {number} programId - Program ID
 * @param {Array} underperformingTools - Tools to replace
 * @param {Array} replacementTools - New tools
 * @returns {Object} Updated program
 */
async function replaceTools(programId, underperformingTools, replacementTools) {
  try {
    const programResult = await query(
      'SELECT * FROM programs WHERE id = $1',
      [programId]
    );

    if (programResult.rows.length === 0) {
      throw new Error('Program not found');
    }

    const program = programResult.rows[0];
    let toolsSequence = typeof program.tools_sequence === 'string'
      ? JSON.parse(program.tools_sequence)
      : program.tools_sequence;

    // Replace tools
    underperformingTools.forEach((oldTool, index) => {
      const toolIndex = toolsSequence.findIndex(
        t => (t.id || t.tool_id) === (oldTool.id || oldTool.tool_id)
      );
      if (toolIndex !== -1 && replacementTools[index]) {
        toolsSequence[toolIndex] = replacementTools[index];
      }
    });

    await query(
      `UPDATE programs 
       SET tools_sequence = $1, updated_at = NOW()
       WHERE id = $2`,
      [JSON.stringify(toolsSequence), programId]
    );

    return {
      program_id: programId,
      tools_replaced: underperformingTools.length
    };
  } catch (error) {
    console.error('Replace tools error:', error);
    throw error;
  }
}

module.exports = {
  analyzeProgramOutcomes,
  suggestRefinements,
  addBoosterSessions,
  replaceTools
};

