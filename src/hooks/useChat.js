import { useState } from 'react';
import { getChatResponse } from '../utils/api';

export const useChat = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const sendMessage = async (message, context = '') => {
    setLoading(true);
    setError(null);

    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: message }]);

    try {
      const response = await getChatResponse(message, context);
      setMessages(prev => [...prev, { role: 'assistant', content: response.message }]);
      return response;
    } catch (err) {
      setError(err.message || 'Failed to get response');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setMessages([]);
    setError(null);
  };

  return { messages, sendMessage, loading, error, reset };
};
