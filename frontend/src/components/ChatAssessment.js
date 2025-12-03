import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './ChatAssessment.css';

const ChatAssessment = ({ assessmentId, onComplete }) => {
  const [assessment, setAssessment] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState(null);
  const [audioMode, setAudioMode] = useState(false);
  const [recording, setRecording] = useState(false);
  const { token } = useAuth();
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  useEffect(() => {
    if (assessmentId) {
      startAssessment();
    }
  }, [assessmentId]);

  const startAssessment = async () => {
    try {
      setLoading(true);
      const response = await axios.post(
        `${apiUrl}/assessments/${assessmentId}/start`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setAssessment(response.data);
      setCurrentQuestionIndex(response.data.question_index || 0);
      setAudioMode(response.data.audio_enabled || false);
    } catch (error) {
      console.error('Error starting assessment:', error);
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!currentAnswer.trim() && !audioMode) {
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('response_id', assessment.response_id);
      formData.append('question_index', currentQuestionIndex);
      formData.append('answer', currentAnswer);

      // If audio mode and recording, add audio file
      if (audioMode && recording) {
        // Audio recording would be handled here
        // For now, just send text answer
      }

      const response = await axios.post(
        `${apiUrl}/assessments/answer`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      if (response.data.completed) {
        setResults(response.data);
        if (onComplete) {
          onComplete(response.data);
        }
      } else {
        setCurrentQuestionIndex(response.data.question_index);
        setCurrentAnswer('');
        setAssessment({
          ...assessment,
          current_question: response.data.next_question,
          question_index: response.data.question_index
        });
      }
    } catch (error) {
      console.error('Error submitting answer:', error);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="assessment-container">
        <div className="loading">Loading assessment...</div>
      </div>
    );
  }

  if (results) {
    return (
      <div className="assessment-container">
        <div className="assessment-results">
          <h3>Assessment Complete!</h3>
          {results.score !== null && (
            <div className="score-display">
              <h4>Your Score: {results.score.toFixed(1)}%</h4>
            </div>
          )}
          <button onClick={() => window.location.reload()}>Take Another Assessment</button>
        </div>
      </div>
    );
  }

  if (!assessment || !assessment.current_question) {
    return (
      <div className="assessment-container">
        <div className="error">Assessment not found</div>
      </div>
    );
  }

  const currentQuestion = assessment.current_question;
  const progress = ((currentQuestionIndex + 1) / assessment.total_questions) * 100;

  return (
    <div className="assessment-container">
      <div className="assessment-header">
        <h3>{assessment.assessment_name}</h3>
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <p className="progress-text">
          Question {currentQuestionIndex + 1} of {assessment.total_questions}
        </p>
      </div>

      <div className="question-container">
        <div className="question">
          <h4>{currentQuestion.question || currentQuestion.text}</h4>
          {currentQuestion.options && (
            <div className="question-options">
              {currentQuestion.options.map((option, index) => (
                <button
                  key={index}
                  className={`option-btn ${currentAnswer === option ? 'selected' : ''}`}
                  onClick={() => setCurrentAnswer(option)}
                >
                  {option}
                </button>
              ))}
            </div>
          )}
        </div>

        {!currentQuestion.options && (
          <div className="answer-input">
            {audioMode ? (
              <div className="audio-input">
                <button
                  className={`record-btn ${recording ? 'recording' : ''}`}
                  onClick={() => setRecording(!recording)}
                >
                  {recording ? '⏹ Stop Recording' : '🎤 Record Answer'}
                </button>
                {currentAnswer && (
                  <p className="transcript-preview">Transcript: {currentAnswer}</p>
                )}
              </div>
            ) : (
              <textarea
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder="Type your answer here..."
                rows={4}
              />
            )}
          </div>
        )}

        <div className="assessment-actions">
          <button
            className="submit-btn"
            onClick={submitAnswer}
            disabled={submitting || (!currentAnswer.trim() && !currentQuestion.options)}
          >
            {submitting ? 'Submitting...' : 
             currentQuestionIndex === assessment.total_questions - 1 ? 'Complete Assessment' : 
             'Next Question'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatAssessment;

