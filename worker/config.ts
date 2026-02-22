export const API_RESPONSES = {
  MISSING_MESSAGE: 'Message required',
  INVALID_MODEL: 'Invalid model',
  PROCESSING_ERROR: 'Failed to process message',
  NOT_FOUND: 'Not Found',
  AGENT_ROUTING_FAILED: 'Agent routing failed',
  INTERNAL_ERROR: 'Internal Server Error',
  GATEWAY_ERROR: 'AI Gateway Error',
  GATEWAY_CONFIG_ERROR: 'System Error: AI Gateway not configured. Please check your Cloudflare settings.'
} as const;