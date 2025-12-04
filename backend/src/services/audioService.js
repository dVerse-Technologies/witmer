const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Audio Service
 * Handles speech-to-text and text-to-speech conversions
 */

/**
 * Convert audio to text using OpenAI Whisper
 */
async function transcribeAudio(audioBuffer, options = {}) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key not configured');
    }

    // Create a File-like object from buffer
    const audioFile = new File([audioBuffer], 'audio.webm', { type: 'audio/webm' });

    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: 'whisper-1',
      language: options.language || 'en',
      ...options
    });

    return {
      text: transcription.text,
      language: transcription.language
    };
  } catch (error) {
    console.error('Error transcribing audio:', error);
    throw error;
  }
}

/**
 * Convert text to speech using OpenAI TTS
 */
async function textToSpeech(text, options = {}) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key not configured');
    }

    const response = await openai.audio.speech.create({
      model: options.model || 'tts-1',
      voice: options.voice || 'alloy', // 'alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'
      input: text,
      speed: options.speed || 1.0
    });

    // Convert response to buffer
    const buffer = Buffer.from(await response.arrayBuffer());

    return {
      audio: buffer,
      format: 'mp3',
      duration: options.duration || null
    };
  } catch (error) {
    console.error('Error converting text to speech:', error);
    throw error;
  }
}

/**
 * Analyze voice characteristics (tone, emotion) from audio
 * This is a placeholder - actual implementation would use audio analysis APIs
 */
async function analyzeVoiceCharacteristics(audioBuffer) {
  try {
    // First transcribe to get text
    const transcription = await transcribeAudio(audioBuffer);
    
    // Then analyze the text for emotion/tone
    // This is a simplified approach - in production, you'd use audio analysis
    const analysis = {
      text: transcription.text,
      detected_emotion: 'neutral', // Would be detected from audio
      tone: 'neutral',
      confidence: 0.5
    };

    return analysis;
  } catch (error) {
    console.error('Error analyzing voice characteristics:', error);
    throw error;
  }
}

module.exports = {
  transcribeAudio,
  textToSpeech,
  analyzeVoiceCharacteristics
};

