/**
 * Provider-independent AI adapter interface for MoneyVerse AI Mentor.
 *
 * Phase 10 registers the official Groq SDK adapter here at server startup
 * whenever GROQ_API_KEY is configured, while keeping graceful fallback mode
 * when no provider is configured.
 */

const PLANNED_PROVIDER = 'Groq AI';
const AVAILABLE_AFTER_PHASE = 10;

let registeredProvider = null;

export function registerAiProvider(adapter) {
  if (
    !adapter ||
    typeof adapter.name !== 'string' ||
    typeof adapter.generateAdvisory !== 'function'
  ) {
    throw new Error('AI provider adapter must define a string "name" and "generateAdvisory()" method.');
  }

  registeredProvider = adapter;
}

export function clearAiProvider() {
  registeredProvider = null;
}

export function getAiProvider() {
  return registeredProvider;
}

export function getAiProviderStatus() {
  if (registeredProvider) {
    return {
      configured: true,
      provider: registeredProvider.name,
      model: registeredProvider.model || null,
      plannedProvider: PLANNED_PROVIDER,
      availableAfterPhase: AVAILABLE_AFTER_PHASE,
      message: `AI Mentor active via ${registeredProvider.name}.`,
    };
  }

  return {
    configured: false,
    provider: null,
    model: null,
    plannedProvider: PLANNED_PROVIDER,
    availableAfterPhase: AVAILABLE_AFTER_PHASE,
    message: 'AI Mentor is currently unavailable because GROQ_API_KEY is not configured on the server.',
  };
}
