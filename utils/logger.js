const getTimestamp = () => new Date().toISOString();

const normalizeMeta = (meta) => {
  if (!meta) return '';
  try {
    return ` | ${JSON.stringify(meta)}`;
  } catch (err) {
    return ` | ${String(meta)}`;
  }
};

const getRequestInfo = (req) => {
  if (!req) return {};
  return {
    path: req.originalUrl,
    method: req.method,
    userId: req.user ? req.user._id : 'anonymous',
    role: req.user ? req.user.role : 'anonymous',
    ip: req.ip,
    params: req.params,
    query: req.query,
    bodyKeys: req.body ? Object.keys(req.body) : [],
  };
};

const log = (level, message, meta) => {
  const prefix = `[${level}] ${getTimestamp()} | ${message}`;
  const suffix = normalizeMeta(meta);
  console.log(`${prefix}${suffix}`);
};

module.exports = {
  getRequestInfo,
  info: (message, meta) => log('INFO', message, meta),
  warn: (message, meta) => log('WARN', message, meta),
  error: (message, meta) => log('ERROR', message, meta),
  debug: (message, meta) => log('DEBUG', message, meta),
};
