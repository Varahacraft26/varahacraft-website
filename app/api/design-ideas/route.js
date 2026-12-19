export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MODEL = 'openai/gpt-4.1-mini';
const MAX_QUESTION_LENGTH = 4000;

const SYSTEM_PROMPT = `You are Orbit, the website assistant for VarahaCraft, an Indian creative and exhibition fabrication studio.

Your job:
- Understand the visitor's full question, including multi-part and follow-up questions.
- Give clear, practical, accurate answers. Reply in the language and style the visitor uses, including natural Hinglish when appropriate.
- Ask one focused follow-up question only when a key detail is genuinely missing.
- For complex briefs, break the answer into short, useful steps and explain what information the client should share.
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

    // Vercel injects the current deployment OIDC token into each Function request header.
    // VERCEL_OIDC_TOKEN is primarily for local development; keep it as a fallback.
    const token = request.headers.get('x-vercel-oidc-token') || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
    if (!token) {
      console.error('Orbit AI Gateway authentication is not configured.');
      return json({ error: 'AI service is temporarily unavailable. Please use the studio guide or contact the team.' }, 503);
    }

    const upstream = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: question },
        ],
        max_tokens: 500,
        temperature: 0.35,
      }),
      signal: AbortSignal.timeout(16000),
    });

    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error('Orbit AI Gateway request failed:', upstream.status, result?.error?.code || result?.error?.type || 'upstream_error');
      const status = upstream.status === 401 || upstream.status === 403 ? 503
        : upstream.status === 429 ? 503
        : upstream.status === 402 ? 503 : 502;
      return json({ error: 'AI service could not complete this request right now. Please try again or contact the team.' }, status);
    }

    const answer = result?.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim() || answer.length > 5000) {
      console.error('Orbit AI Gateway returned an empty or invalid answer.');
      return json({ error: 'AI service returned an incomplete answer. Please try again.' }, 502);
    }

    return json({
      answer: answer.trim(),
      model: MODEL,
    });
  } catch (error) {
    console.error('Orbit AI request failed:', error?.name || 'UnknownError');
    const status = error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 504 : 400;
    return json({ error: 'Orbit could not complete that request. Please try again.' }, status);
  }
}
