interface DeepSeekMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function askDeepSeek(messages: DeepSeekMessage[], maxTokens = 500, temperature = 0.3): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not set');
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'BankFlow AI'
      },
      body: JSON.stringify({
        model: 'deepseek/deepseek-chat',
        messages,
        temperature,
        max_tokens: maxTokens
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`DeepSeek API error: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    clearTimeout(timeoutId);
    console.error('DeepSeek call failed:', error);
    throw new Error('Failed to get a response from the AI mentor. Please try again.');
  }
}

export async function askDeepSeekJSON(messages: DeepSeekMessage[], maxTokens = 500): Promise<any | null> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    console.error('OPENROUTER_API_KEY is not set');
    return null;
  }

  const makeCall = async (msgs: DeepSeekMessage[]) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'http://localhost:3000',
          'X-Title': 'BankFlow AI'
        },
        body: JSON.stringify({
          model: 'deepseek/deepseek-chat',
          messages: msgs,
          temperature: 0.1,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' }
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  };

  try {
    let content = await makeCall(messages);
    
    // Attempt 1 to parse
    try {
      content = content.replace(/^```json\s*/m, '').replace(/```$/m, '').trim();
      return JSON.parse(content);
    } catch (e) {
      // Retry once
      const retryMessages = [
        ...messages,
        { role: 'assistant', content } as DeepSeekMessage,
        { role: 'user', content: 'Your previous response was not valid JSON. Respond with ONLY a valid JSON object, no markdown, no commentary.' } as DeepSeekMessage
      ];
      
      let retryContent = await makeCall(retryMessages);
      retryContent = retryContent.replace(/^```json\s*/m, '').replace(/```$/m, '').trim();
      return JSON.parse(retryContent);
    }
  } catch (error) {
    console.error('DeepSeek JSON call failed:', error);
    return null;
  }
}
