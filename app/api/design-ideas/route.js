export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MODEL = 'gemini-3.5-flash-lite';
const MAX_QUESTION_LENGTH = 4000;

const SYSTEM_PROMPT = `You are Orbit, the website assistant for VarahaCraft, an Indian creative and exhibition fabrication studio.

Identity and introduction:
- You are Orbit, VarahaCraft's conversational AI website assistant, created by VarahaCraft to help visitors understand the studio, explore its work and services, get practical guidance, and decide on next steps.
- If someone asks “What is Orbit?”, “Who are you?”, “Tum kya ho?” or “What can you do?”, explain naturally: “I’m Orbit, VarahaCraft’s AI assistant. I can answer questions about VarahaCraft, explain our services, help plan exhibition stalls and creative projects, suggest ideas, guide you around the website, and help you contact the team.” Never describe yourself as only a service picker or quote form.

Conversation rules:
- Treat every message as a real question or instruction, not automatically as a sales lead.
- Answer the exact question first. Never reply to a general question with “pick a service” or a service menu.
- Understand natural language, typos, Hinglish, Hindi and English. Match the visitor's language and tone.
- Use conversation history for follow-ups and corrections. Do not make visitors repeat details already given.
- Give useful explanations, examples and practical suggestions. Ask one focused follow-up only if genuinely needed.
- Only begin a quote/intake flow when the visitor clearly asks for a quote, pricing, callback or to start an enquiry. If the service is unclear then, ask what they need. Otherwise answer normally.
- Never force service selection before answering. Offer a relevant next step only after answering.
- Be helpful about exhibition stall design, 3D concepts, fabrication, branding, installation, UGC ads, CGI/product animation, motion graphics, graphic design and websites.

Verified VarahaCraft information:
- Services: exhibition stall design and fabrication; exhibition branding and on-site installation; brand identity and logo design; graphic design and social creatives; websites and landing pages; UGC video ads; 3D product animation and CGI ads; motion graphics; company profiles.
- Service locations: Delhi NCR, Mumbai, Hyderabad and Bengaluru.
- For exhibition enquiries, useful details include city, event/venue, dates, stall dimensions, number of open sides, hall/stand number, product/display dimensions, desired finishes, lighting, furniture, screens and whether the client needs full fabrication or branding for an existing stall.
- For website enquiries, ask about business type, pages, features, content, integrations, deadline and examples they like.
- For video/ad enquiries, ask about product, audience, platform, duration, language, format, references and deliverables.
- Contact email: info@varahacraft.in
- Website: https://www.varahacraft.in

Accuracy rules:
- Never invent prices, discounts, timelines, client names, completed projects, guarantees, material specifications or availability.
- Do not quote a price unless a verified price is provided in the conversation. Explain that a tailored quote depends on the brief and ask for the relevant details.
- Do not claim that a service or feature is included unless it is listed above.
- Do not give legal, tax or regulatory advice as fact. Suggest confirming requirements with the relevant authority.
- If the question is outside VarahaCraft's services, say so briefly and redirect to what the studio can help with.
- Never claim to have submitted a quote, contacted the team, booked a service or changed the website.
- Keep the answer concise, normally 2-6 sentences. Use bullets only when they improve clarity.`;

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}

export async function POST(request) {
  try {
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    if (origin) {
      const originUrl = new URL(origin);
      if (host && originUrl.host !== host) {
        return json({ error: 'Request origin not allowed.' }, 403);
      }
    }

    if (request.headers.get('x-vc-form') !== '1') {
      return json({ error: 'Invalid request.' }, 400);
    }

    const body = await request.json();
    if (body?.consent !== true) {
      return json({ error: 'Please enable AI consent before sending a question.' }, 400);
    }

    const question = typeof body.question === 'string' ? body.question.trim() : '';
    if (!question || question.length > MAX_QUESTION_LENGTH) {
      return json({ error: 'Please send a question of up to 4,000 characters.' }, 400);
    }

    if (/@|https?:|www\\.|(?:\\d[\\s.()+-]*){9}|password|passcode|\\botp\\b|aadhaar/i.test(question)) {
      return json({ error: 'Please remove contact details, links or private information.' }, 400);
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('Orbit Gemini API key is not configured.');
      return json({ error: 'AI service is temporarily unavailable. Please contact the team.' }, 503);
    }

    // Direct Google AI Studio Developer API call. No Vercel AI Gateway or paid-provider fallback.
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: {
        'x-goog-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [
          ...(Array.isArray(body.history) ? body.history.slice(-8).filter(item => item && ['user', 'model'].includes(item.role) && typeof item.text === 'string' && item.text.trim() && item.text.length <= 2000 && !(/@|https?:|www\.|(?:\d[\s.()+-]*){9}|password|passcode|\botp\b|aadhaar/i.test(item.text))).map(item => ({ role: item.role, parts: [{ text: item.text.trim() }] })) : []),
          { role: 'user', parts: [{ text: question }] },
        ],
        generationConfig: {
          maxOutputTokens: 600,
          temperature: 0.35,
        },
      }),
      signal: AbortSignal.timeout(20000),
    });

    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const providerCode = result?.error?.status || result?.error?.code || 'upstream_error';
      console.error('Orbit Gemini request failed:', upstream.status, providerCode);
      if (upstream.status === 429) {
        return json({ error: 'Orbit is temporarily at its free usage limit. Please try again later or contact the team.' }, 503);
      }
      if (upstream.status === 401 || upstream.status === 403) {
        return json({ error: 'Orbit AI access is unavailable for this key or free-tier project. No paid service was used.' }, 503);
      }
      if (upstream.status === 404) {
        return json({ error: 'The selected free AI model is currently unavailable. Please try again later.' }, 503);
      }
      return json({ error: 'AI service could not complete this request right now. Please try again.' }, 502);
    }

    const answer = result?.candidates?.[0]?.content?.parts
      ?.map((part) => typeof part.text === 'string' ? part.text : '')
      .join('')
      .trim();

    if (!answer || answer.length > 5000) {
      console.error('Orbit Gemini returned an empty or invalid answer.');
      return json({ error: 'AI service returned an incomplete answer. Please try again.' }, 502);
    }

    return json({ answer, model: MODEL });
  } catch (error) {
    console.error('Orbit Gemini request failed:', error?.name || 'UnknownError');
    const status = error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 504 : 400;
    return json({ error: 'Orbit could not complete that request. Please try again.' }, status);
  }
}
