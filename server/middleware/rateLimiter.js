const rateLimiters = new Map();

/**
 * Lightweight, dependency-free in-memory rate limiter middleware.
 * @param {number} limit - Maximum number of requests per IP in the window.
 * @param {number} windowMs - Time window in milliseconds.
 */
const rateLimiter = (limit = 60, windowMs = 60 * 1000) => {
  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const now = Date.now();
    
    if (!rateLimiters.has(ip)) {
      rateLimiters.set(ip, []);
    }
    
    // Filter out timestamps older than the window
    let timestamps = rateLimiters.get(ip).filter(timestamp => now - timestamp < windowMs);
    
    timestamps.push(now);
    rateLimiters.set(ip, timestamps);
    
    if (timestamps.length > limit) {
      return res.status(429).json({ 
        message: 'Too many requests from this IP. Please try again after some time.' 
      });
    }
    
    next();
  };
};

module.exports = rateLimiter;
