const audioService = require('./audioService');

/**
 * Virtual Trainer Service
 * Provides live guidance for select tools with TTS/STT support
 */

/**
 * Start live guidance session
 * @param {number} userId - User ID
 * @param {string} toolId - Tool ID
 * @returns {Object} Guidance session
 */
async function startLiveGuidance(userId, toolId) {
  try {
    return {
      session_id: `guidance_${userId}_${toolId}_${Date.now()}`,
      tool_id: toolId,
      user_id: userId,
      started_at: new Date().toISOString(),
      current_step: 1
    };
  } catch (error) {
    console.error('Start live guidance error:', error);
    throw error;
  }
}

/**
 * Get next instruction for guidance
 * @param {number} step - Current step
 * @param {string} toolId - Tool ID
 * @returns {Object} Next instruction
 */
async function getNextInstruction(step, toolId) {
  try {
    const instructions = [
      'Pick a card from the deck',
      'Now discuss with your pair',
      'Great insight! Let\'s move to the next step',
      'Take a moment to reflect',
      'Share your thoughts'
    ];

    const instruction = instructions[step - 1] || 'Continue with the activity';

    // Generate TTS audio if needed
    let audioUrl = null;
    try {
      const audioResponse = await audioService.textToSpeech(instruction);
      audioUrl = audioResponse.audio_url || null;
    } catch (error) {
      console.warn('TTS generation failed, continuing without audio:', error.message);
    }

    return {
      step: step,
      instruction: instruction,
      audio_url: audioUrl,
      next_step: step + 1
    };
  } catch (error) {
    console.error('Get next instruction error:', error);
    throw error;
  }
}

/**
 * Process user response during guidance
 * @param {string} response - User's response (text or audio)
 * @param {string} sessionId - Session ID
 * @returns {Object} Processed response
 */
async function processUserResponse(response, sessionId) {
  try {
    // If response is audio, convert to text
    let textResponse = response;
    if (response.startsWith('data:audio') || response.includes('audio') || response instanceof Buffer) {
      try {
        const transcription = await audioService.transcribeAudio(response);
        textResponse = transcription.text;
      } catch (error) {
        console.warn('STT conversion failed:', error.message);
        textResponse = response; // Fallback to original
      }
    }

    return {
      session_id: sessionId,
      response: textResponse,
      processed_at: new Date().toISOString()
    };
  } catch (error) {
    console.error('Process user response error:', error);
    throw error;
  }
}

module.exports = {
  startLiveGuidance,
  getNextInstruction,
  processUserResponse
};

