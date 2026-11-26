const express = require('express');
const Movie = require('../models/movie');
const Director = require('../models/director');
const createRateLimiter = require('../middleware/createRateLimiter');
const isAuth = require('../middleware/isAuth');
const validateBody = require('../middleware/validate');
const { movieSchema, movieUpdateSchema, mongoIdSchema } = require('../validation/schemas');

const router = express.Router();

router.post('/', createRateLimiter, isAuth, validateBody(movieSchema), async (req, res, next) => {
  try {
    const movie = await Movie.create({ ...req.validatedBody, director: req.director._id });
    req.director.movies.push(movie._id);
    await req.director.save();
    res.status(201).json(movie);
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
  const filter = {};
  if (typeof req.query.genre === 'string' && req.query.genre.trim()) filter.genre = req.query.genre.trim().toLowerCase();
  if (req.query.year !== undefined) {
    const year = Number(req.query.year);
    if (!Number.isInteger(year) || year < 1888 || year > 3000) {
      return res.status(400).json({ error: 'year must be an integer between 1888 and 3000' });
    }
    filter.releaseYear = year;
  }
  try {
    const [movies, total] = await Promise.all([
      Movie.find(filter).populate('director', 'name').sort({ releaseYear: -1, title: 1 })
        .skip((page - 1) * limit).limit(limit),
      Movie.countDocuments(filter)
    ]);
    res.json({ data: movies, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
});

async function getOwnedMovie(req, res) {
  const parsedId = mongoIdSchema.safeParse(req.params.id);
  if (!parsedId.success) {
    res.status(400).json({ error: 'A valid movie ID is required' });
    return null;
  }
  const movie = await Movie.findById(parsedId.data);
  if (!movie) {
    res.status(404).json({ error: 'Movie not found' });
    return null;
  }
  if (movie.director.toString() !== req.director._id.toString()) {
    res.status(403).json({ error: 'You can only modify your own movies' });
    return null;
  }
  return movie;
}

router.patch('/:id', isAuth, validateBody(movieUpdateSchema), async (req, res, next) => {
  try {
    const movie = await getOwnedMovie(req, res);
    if (!movie) return;
    Object.assign(movie, req.validatedBody);
    await movie.save();
    res.json(movie);
  } catch (error) {
    next(error);
  }
});

router.put('/:id', isAuth, validateBody(movieSchema), async (req, res, next) => {
  try {
    const movie = await getOwnedMovie(req, res);
    if (!movie) return;
    Object.assign(movie, req.validatedBody);
    await movie.save();
    res.json(movie);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', isAuth, async (req, res, next) => {
  try {
    const movie = await getOwnedMovie(req, res);
    if (!movie) return;
    await movie.deleteOne();
    await Director.updateOne({ _id: req.director._id }, { $pull: { movies: movie._id } });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
