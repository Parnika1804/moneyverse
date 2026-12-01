import Groq from 'groq-sdk';
import { registerAiProvider } from './aiProvider.interface.js';
import { buildGroqMessages, validateAdvisoryOutput } from './groq.prompts.js';

export const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b';
export const DEFAULT_GROQ_TIMEOUT_MS = 20000;

export class GroqProviderError extends Error {
  constructor(message, statusCode = 502) {
    super(message);
    this.name = 'GroqProviderError';
    this.statusCode = statusCode;
  }
}

export function isGroqConfigured(env = process.env) {
  const key = env?.GROQ_API_KEY;
  if (typeof key !== 'string') return false;
  const trimmed = key.trim();
  if (trimmed.length === 0) return false;
  if (trimmed.startsWith('your-') || trimmed === 'gsk_your_api_key_here') return false;
  return true;
}

export function resolveGroqModel(env = process.env) {
  const configured = env?.GROQ_MODEL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_GROQ_MODEL;
}

function extractJsonText(rawText) {
  if (typeof rawText !== 'string') return '';
  const trimmed = rawText.trim();
  // Strip accidental markdown code fences if a model wraps JSON despite json_object mode
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function mapGroqError(error) {
  if (error instanceof GroqProviderError) {
    return error;
  }

  if (error?.name === 'AbortError' || /timeout|timed out/i.test(String(error?.message || ''))) {
    return new GroqProviderError(
      'AI Mentor request timed out while waiting for Groq. Please try again.',
      504,
    );
  }

  const status = error?.status ?? error?.statusCode;
  const errorCode = error?.error?.error?.code || error?.code;

  if (status === 429) {
    return new GroqProviderError(
      'AI Mentor is temporarily rate-limited by Groq. Please wait a few seconds and try again.',
      429,
    );
  }

  if (status === 404 || errorCode === 'model_not_found') {
    console.error(`[groq] Model unavailable (status=${status || 'unknown'}, code=${errorCode || 'model_not_found'}).`);
    return new GroqProviderError(
      'Configured Groq model is unavailable. Check GROQ_MODEL on the server.',
      503,
    );
  }

  if (status === 401 || status === 403) {
    console.error(`[groq] Authentication/authorization failure (status=${status}).`);
    return new GroqProviderError(
      'Groq AI Mentor credentials are invalid or unauthorized on the server.',
      503,
    );
  }

  console.error(`[groq] Upstream request failed (status=${status || 'unknown'}, code=${errorCode || 'unknown'}).`);
  return new GroqProviderError(
    'Unable to generate AI Mentor response right now. Please try again shortly.',
    502,
  );
}

export function createGroqAdapter({
  apiKey = process.env.GROQ_API_KEY,
  model = resolveGroqModel(process.env),
  timeoutMs = DEFAULT_GROQ_TIMEOUT_MS,
  groqClient = null,
} = {}) {
  if (!groqClient && (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length === 0)) {
    throw new GroqProviderError('GROQ_API_KEY is required to initialize the Groq adapter.', 503);
  }

  const client = groqClient || new Groq({ apiKey: apiKey.trim(), timeout: timeoutMs, maxRetries: 1 });

  return {
    name: `Groq (${model})`,
    model,

    async generateAdvisory({ section, run = null, businessRun = null, selectedMonthEntry = null }) {
      const messages = buildGroqMessages({
        section,
        run,
        businessRun,
        selectedMonthEntry,
      });

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      const request = () =>
        client.chat.completions.create(
          {
            model,
            messages,
            temperature: 0.35,
            max_tokens: 1100,
            response_format: { type: 'json_object' },
          },
          { signal: controller.signal },
        );

      let completion;
      try {
        try {
          completion = await request();
        } catch (error) {
          // Groq's JSON mode occasionally rejects a generation; one fresh attempt usually succeeds.
          const code = error?.error?.error?.code || error?.error?.code || error?.code;
          if (code !== 'json_validate_failed') throw error;
          completion = await request();
        }
      } catch (error) {
        throw mapGroqError(error);
      } finally {
        clearTimeout(timer);
      }

      const rawContent = completion?.choices?.[0]?.message?.content;
      const jsonText = extractJsonText(rawContent);

      if (!jsonText) {
        throw new GroqProviderError('Groq returned an empty response.', 502);
      }

      let parsed;
      try {
        parsed = JSON.parse(jsonText);
      } catch {
        throw new GroqProviderError('Groq returned malformed JSON output.', 502);
      }

      try {
        const advisory = indianNumbers(validateAdvisoryOutput(section, parsed));
        return {
          ...advisory,
          model: completion?.model || model,
          generatedAt: new Date().toISOString(),
        };
      } catch (validationError) {
        throw new GroqProviderError(
          `Groq response failed validation: ${validationError.message}`,
          502,
        );
      }
    },
  };
}

/** "₹158593" or "₹158,593" -> "₹1,58,593": Indian digit grouping for every rupee amount. */
function groupIndian(digits) {
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
}

function indianNumbers(value) {
  if (typeof value === 'string') {
    return value.replace(/₹\s?(\d(?:[\d,]*\d)?)(\.\d+)?/g, (_, whole, decimals = '') => `₹${groupIndian(whole.replace(/,/g, ''))}${decimals}`);
  }
  if (Array.isArray(value)) return value.map(indianNumbers);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, indianNumbers(v)]));
  }
  return value;
}

/**
 * Registers the Groq AI Mentor provider at backend startup when GROQ_API_KEY is configured.
 * Leaves the provider unregistered cleanly when GROQ_API_KEY is absent so fallback mode works.
 */
export function initializeGroqProvider(env = process.env) {
  if (!isGroqConfigured(env)) {
    return false;
  }

  const adapter = createGroqAdapter({
    apiKey: env.GROQ_API_KEY,
    model: resolveGroqModel(env),
  });
  registerAiProvider(adapter);
  return true;
}
