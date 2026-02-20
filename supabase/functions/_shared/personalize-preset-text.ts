/**
 * Personalize Preset Text Helper
 * 
 * Uses OpenAI to rewrite preset campaign text to match brand DNA
 */

interface PersonalizeTextInput {
  header: string;
  description: string;
  cta: string;
}

interface BrandSettings {
  brand_name: string;
  tone_of_voice?: string | null;
  audience?: string | null;
  summary?: string | null;
  values?: any;
}

export async function personalizePresetText(
  templateText: PersonalizeTextInput,
  brandSettings: BrandSettings,
  openaiKey: string
): Promise<PersonalizeTextInput> {
  
  const brandContext = `
Brand: ${brandSettings.brand_name}
Tone: ${brandSettings.tone_of_voice || 'professional'}
Audience: ${brandSettings.audience || 'general consumers'}
Summary: ${brandSettings.summary || 'N/A'}
`.trim();

  const prompt = `You are rewriting Valentine's Day campaign text for a brand. 

${brandContext}

Original text:
- Header: "${templateText.header}"
- Description: "${templateText.description}"
- CTA: "${templateText.cta}"

Instructions:
1. Maintain the romantic Valentine's theme
2. Adapt the language to match the brand's tone of voice
3. Make it relevant to the brand's audience
4. Keep text concise and impactful
5. Preserve the general message but personalize the wording

Respond ONLY with valid JSON in this exact format:
{
  "header": "personalized header text",
  "description": "personalized description text",
  "cta": "personalized CTA text"
}`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-5-mini-2025-08-07',
        temperature: 0.7,
        messages: [
          {
            role: 'system',
            content: 'You are an expert copywriter specializing in brand-aligned marketing content. Respond only with valid JSON.'
          },
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';
    
    // Remove markdown code fences if present
    const cleaned = content.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const parsed = JSON.parse(cleaned);
    
    return {
      header: parsed.header || templateText.header,
      description: parsed.description || templateText.description,
      cta: parsed.cta || templateText.cta,
    };
    
  } catch (error) {
    console.error('Error personalizing preset text:', error);
    // Fallback to original text if personalization fails
    return templateText;
  }
}



