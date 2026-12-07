export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'MarketMate AI REST API',
    version: '1.0.0',
    description:
      'REST API for MarketMate AI — Smart Marketing Assistant for Small Businesses. Secured with JWT access tokens, HTTP-only refresh token rotation, RBAC, and business-level isolation.',
  },
  servers: [
    {
      url: '/api',
      description: 'MarketMate AI API Base Path',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Health check and DB/AI connectivity status',
        security: [],
        responses: { '200': { description: 'Service healthy' } },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new small business owner',
        security: [],
        responses: { '201': { description: 'Owner registered' }, '409': { description: 'Email exists' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate user and issue access + HTTP-only refresh cookie',
        security: [],
        responses: { '200': { description: 'Authenticated' }, '401': { description: 'Invalid credentials' } },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate refresh token and obtain a new access token',
        security: [],
        responses: { '200': { description: 'Refreshed' }, '401': { description: 'Invalid session' } },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke refresh session and clear cookie',
        responses: { '200': { description: 'Logged out' } },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Generate a password reset token',
        security: [],
        responses: { '200': { description: 'Reset requested' } },
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Reset password with a valid token',
        security: [],
        responses: { '200': { description: 'Password reset' } },
      },
    },
    '/businesses/me': {
      get: { tags: ['Business'], summary: 'Get authenticated owner business profile & subscription' },
      put: { tags: ['Business'], summary: 'Update business profile' },
    },
    '/businesses': {
      post: { tags: ['Business'], summary: 'Create business profile and complete onboarding' },
    },
    '/businesses/me/logo': {
      post: { tags: ['Business'], summary: 'Upload business logo image' },
    },
    '/products': {
      get: { tags: ['Products'], summary: 'List, search, and filter products/services' },
      post: { tags: ['Products'], summary: 'Create a new product or service' },
    },
    '/products/{id}': {
      put: { tags: ['Products'], summary: 'Update product or service' },
      delete: { tags: ['Products'], summary: 'Delete product or service' },
    },
    '/content': {
      get: { tags: ['AI Content'], summary: 'List generated and saved content library items' },
    },
    '/content/generate': {
      post: { tags: ['AI Content'], summary: 'Generate multi-variation marketing copy via Gemini API' },
    },
    '/campaigns': {
      get: { tags: ['Campaigns'], summary: 'List campaigns with aggregated metrics' },
      post: { tags: ['Campaigns'], summary: 'Create campaign with AI strategy & budget plan' },
    },
    '/campaigns/{id}': {
      get: { tags: ['Campaigns'], summary: 'Get campaign details, metrics, and events' },
      put: { tags: ['Campaigns'], summary: 'Update campaign details' },
      delete: { tags: ['Campaigns'], summary: 'Delete campaign and associated metrics' },
    },
    '/campaigns/{id}/status': {
      patch: { tags: ['Campaigns'], summary: 'Transition campaign status (draft/active/paused/completed)' },
    },
    '/customers': {
      get: { tags: ['Customers'], summary: 'List, search, and filter customers' },
      post: { tags: ['Customers'], summary: 'Add customer and recompute segments' },
    },
    '/customers/import-csv': {
      post: { tags: ['Customers'], summary: 'Import and validate customer records from CSV' },
    },
    '/customers/export': {
      get: { tags: ['Customers'], summary: 'Export filtered customer records as CSV' },
    },
    '/segments': {
      get: { tags: ['Segments'], summary: 'Get explainable rule-based customer segment statistics' },
    },
    '/offers': {
      get: { tags: ['Offers'], summary: 'List promotional offers' },
      post: { tags: ['Offers'], summary: 'Create manual offer with margin guardrails' },
    },
    '/offers/generate': {
      post: { tags: ['Offers'], summary: 'Generate AI promotional offers with margin & price validation' },
    },
    '/analytics/summary': {
      get: { tags: ['Analytics'], summary: 'Get MongoDB-aggregated campaign KPIs, trends, and comparisons' },
    },
    '/analytics/metrics': {
      post: { tags: ['Analytics'], summary: 'Record daily campaign performance metrics' },
    },
    '/analytics/events': {
      post: { tags: ['Analytics'], summary: 'Record granular campaign engagement/conversion event' },
    },
    '/insights': {
      get: { tags: ['AI Insights'], summary: 'List saved AI campaign improvement reports' },
    },
    '/insights/analyze': {
      post: { tags: ['AI Insights'], summary: 'Analyze stored campaign metrics with Gemini AI' },
    },
    '/insights/{id}/apply': {
      post: { tags: ['AI Insights'], summary: 'Apply AI recommendation into a new campaign draft' },
    },
    '/admin/stats': {
      get: { tags: ['Admin'], summary: 'Platform-wide statistics and AI usage logs (Admin only)' },
    },
    '/admin/businesses': {
      get: { tags: ['Admin'], summary: 'List all registered businesses (Admin only)' },
    },
    '/admin/users': {
      get: { tags: ['Admin'], summary: 'List platform users (Admin only)' },
    },
  },
};
