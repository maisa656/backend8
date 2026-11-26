const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Director = require('../models/director');
const Movie = require('../models/movie');
const createRateLimiter = require('../middleware/createRateLimiter');
const isAuth = require('../middleware/isAuth');
const validateBody = require('../middleware/validate');
const { directorSchema, loginSchema, mongoIdSchema } = require('../validation/schemas');

const router = express.Router();

function issueToken(director) {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET must be configured');
  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: director._id.toString(),
    expiresIn: process.env.JWT_EXPIRES_IN || '1d'
  });
}

router.post('/register', createRateLimiter, validateBody(directorSchema), async (req, res, next) => {
  try {
    const password = await bcrypt.hash(req.validatedBody.password, 12);
    const director = await Director.create({ ...req.validatedBody, password });
    res.status(201).json({ director, token: issueToken(director) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'A director with that name already exists' });
    next(error);
  }
});

// Keep POST /directors as a registration alias for clients of the earlier API.
router.post('/', createRateLimiter, validateBody(directorSchema), async (req, res, next) => {
  try {
    const password = await bcrypt.hash(req.validatedBody.password, 12);
    const director = await Director.create({ ...req.validatedBody, password });
    res.status(201).json({ director, token: issueToken(director) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'A director with that name already exists' });
    next(error);
  }
});

router.post('/login', createRateLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const director = await Director.findOne({ name: req.validatedBody.name }).select('+password');
    const validPassword = director && await bcrypt.compare(req.validatedBody.password, director.password);
    if (!validPassword) return res.status(401).json({ error: 'Invalid name or password' });
    res.json({ director: await Director.findById(director._id), token: issueToken(director) });
  } catch (error) {
    next(error);
  }
});

router.get('/', isAuth, async (req, res, next) => {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const [directors, total] = await Promise.all([
      Director.find().sort({ name: 1 }).skip((page - 1) * limit).limit(limit),
      Director.countDocuments()
    ]);
    res.json({ data: directors, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', isAuth, async (req, res, next) => {
  const parsedId = mongoIdSchema.safeParse(req.params.id);
  if (!parsedId.success) return res.status(400).json({ error: 'A valid director ID is required' });
  if (parsedId.data !== req.director._id.toString()) return res.status(403).json({ error: 'You can only delete your own account' });
  try {
    await Movie.deleteMany({ director: req.director._id });
    await req.director.deleteOne();
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
