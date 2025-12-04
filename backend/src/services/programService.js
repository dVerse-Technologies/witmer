const { query } = require('../utils/database');

/**
 * Program Service
 * Creates follow-along plans (1-4 week calendars)
 */

/**
 * Generate follow-along plan
 * @param {Array} tools - Array of tools
 * @param {number} durationWeeks - Duration in weeks (1-4)
 * @returns {Object} Program structure
 */
function generateFollowAlongPlan(tools, durationWeeks = 4) {
  const weeks = [];
  const toolsPerWeek = Math.ceil(tools.length / durationWeeks);

  for (let week = 1; week <= durationWeeks; week++) {
    const weekTools = tools.slice((week - 1) * toolsPerWeek, week * toolsPerWeek);
    const days = [];

    weekTools.forEach((tool, index) => {
      const day = (week - 1) * 7 + index + 1;
      days.push({
        day: day,
        tool: tool,
        activity: tool.name || tool.title
      });
    });

    weeks.push({
      week: week,
      theme: getWeekTheme(week, durationWeeks),
      days: days
    });
  }

  return {
    duration_weeks: durationWeeks,
    weeks: weeks,
    total_tools: tools.length
  };
}

function getWeekTheme(week, totalWeeks) {
  const themes = {
    1: 'Foundation & Clarity',
    2: 'Deep Dive & Ideation',
    3: 'Team Alignment',
    4: 'Consolidation & Resilience'
  };
  return themes[week] || `Week ${week}`;
}

/**
 * Create program for user
 * @param {number} userId - User ID
 * @param {string} name - Program name
 * @param {Array} tools - Tools sequence
 * @param {number} durationWeeks - Duration
 * @returns {Object} Created program
 */
async function createProgram(userId, name, tools, durationWeeks) {
  try {
    const plan = generateFollowAlongPlan(tools, durationWeeks);
    const schedule = plan.weeks;

    const result = await query(
      `INSERT INTO programs (user_id, name, duration_weeks, tools_sequence, schedule)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        userId,
        name,
        durationWeeks,
        JSON.stringify(tools),
        JSON.stringify(schedule)
      ]
    );

    return result.rows[0];
  } catch (error) {
    console.error('Create program error:', error);
    throw error;
  }
}

/**
 * Get program schedule
 * @param {number} userId - User ID
 * @param {number} programId - Program ID
 * @returns {Object} Program schedule
 */
async function getProgramSchedule(userId, programId) {
  try {
    const result = await query(
      'SELECT * FROM programs WHERE id = $1 AND user_id = $2',
      [programId, userId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const program = result.rows[0];
    return {
      ...program,
      tools_sequence: typeof program.tools_sequence === 'string'
        ? JSON.parse(program.tools_sequence)
        : program.tools_sequence,
      schedule: typeof program.schedule === 'string'
        ? JSON.parse(program.schedule)
        : program.schedule
    };
  } catch (error) {
    console.error('Get program schedule error:', error);
    throw error;
  }
}

module.exports = {
  generateFollowAlongPlan,
  createProgram,
  getProgramSchedule
};

