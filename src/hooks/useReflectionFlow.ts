import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import { Challenge } from '../types';
import { getReflectionQuestion, getAIReflectionResponse } from '../services/aiService';

interface UseReflectionFlow {
  question: string | null;
  answer: string;
  setAnswer: (v: string) => void;
  response: string | null;
  loading: boolean;
  submitted: boolean;
  submit: () => Promise<void>;
  skip: () => void;
}

/**
 * Post-completion reflection flow:
 * fetch a coach question, take a free-text answer, and get an AI response.
 * All AI calls fall back gracefully (submitted still flips true so the UI
 * transitions past the input state).
 */
export const useReflectionFlow = (
  challenge: Challenge | null,
  completionNote: string | undefined,
): UseReflectionFlow => {
  const [question, setQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [response, setResponse] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!challenge) return;
    getReflectionQuestion(challenge, completionNote)
      .then(setQuestion)
      .catch(() => {});
  }, [challenge?.id]);

  const submit = async () => {
    if (!challenge || !question || !answer.trim()) return;
    Keyboard.dismiss();
    setLoading(true);
    try {
      const r = await getAIReflectionResponse(challenge, question, answer.trim());
      setResponse(r);
    } catch {
      // fall through — submitted still flips so we leave the input state
    } finally {
      setSubmitted(true);
      setLoading(false);
    }
  };

  const skip = () => setSubmitted(true);

  return { question, answer, setAnswer, response, loading, submitted, submit, skip };
};
