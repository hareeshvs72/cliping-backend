# Backend Views Layer

This project uses React (Vite) as its frontend view layer.
The Express.js backend operates purely as a decoupled RESTful JSON API provider.
Server-side HTML rendering (e.g. EJS, Pug, Handlebars) is not used.
All client responses are standardized JSON payloads via `ApiResponse` and `ApiError`.

