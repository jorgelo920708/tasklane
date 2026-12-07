/* Swagger UI uses a same-origin OpenAPI document and does not persist authorization. */
window.addEventListener('load', () => {
  window.ui = SwaggerUIBundle({
    url: '/openapi/v1.json',
    dom_id: '#swagger-ui',
    presets: [SwaggerUIBundle.presets.apis],
    layout: 'BaseLayout',
    docExpansion: 'list',
    persistAuthorization: false,
    validatorUrl: null,
    queryConfigEnabled: false,
    requestInterceptor: (request) => {
      const url = new URL(request.url, window.location.origin);
      if (url.origin !== window.location.origin) {
        throw new Error('TaskLane API requests must remain on the same origin.');
      }
      if (url.pathname.startsWith('/api/') && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method.toUpperCase())) {
        request.headers['X-TaskLane-Request'] = '1';
      }
      return request;
    },
  });
});
