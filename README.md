# Directors and Movies API

Express and MongoDB REST API. Copy `.env.example` to `.env`, set `MONGODB_URI` and a private `JWT_SECRET`, then run `npm install` and `npm start` (Node.js 18 or newer).

## Authentication

Register with `POST /directors/register` (or `POST /directors`) and `{ "name": "Ava DuVernay", "password": "a-long-password" }`. Passwords must contain at least 8 characters. Registration returns the director and a signed JWT. Use `POST /directors/login` with the same fields to get a new token.

Send the token on protected requests as `Authorization: Bearer <token>`. `GET /directors` requires authentication. Passwords are hashed before storage and omitted from API responses.

## Endpoints

- `POST /directors/register` — register a director (also available as `POST /directors`)
- `POST /directors/login` — authenticate and receive a token
- `GET /directors?page=1&limit=10` — authenticated, paginated directors
- `DELETE /directors/:id` — delete your own account and its movies
- `POST /movies` — create a movie for the authenticated director with `{ "title": "Selma", "genre": "drama", "releaseYear": 2014 }`
- `GET /movies?genre=comedy&year=2020&page=1&limit=10` — filter and paginate movies
- `PATCH /movies/:id` — update one or more fields on your movie
- `PUT /movies/:id` — replace the movie fields on your movie
- `DELETE /movies/:id` — delete your movie

Movie creation, updating, deletion, director listing, and director deletion require a valid token. Trying to update or delete another director's movie returns `403 Forbidden`. Creation endpoints are limited to 20 requests per 15 minutes per client IP. Pagination defaults to 10 records per page and is capped at 100.
