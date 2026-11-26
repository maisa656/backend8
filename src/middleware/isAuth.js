const jwt = require('jsonwebtoken');
const Director = require('../models/director');
const { mongoIdSchema } = require('../validation/schemas');

async function isAuth(req, res, next) {
  const authorization = req.get('authorization') || '';
  const [scheme, token] = authorization.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'A Bearer token is required' });
  }
  if (!process.env.JWT_SECRET) {
    return next(new Error('JWT_SECRET must be configured'));
  }

  let parsedId;
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    parsedId = mongoIdSchema.safeParse(payload.sub);
  } catch (_error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  if (!parsedId.success) return res.status(401).json({ error: 'Invalid or expired token' });
  try {
    const director = await Director.findById(parsedId.data);
    if (!director) return res.status(401).json({ error: 'Director account no longer exists' });
    req.director = director;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = isAuth;
