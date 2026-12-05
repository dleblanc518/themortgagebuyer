// Builds the site and serves it locally, the way it will be published.
require('./build');
process.env.PORT ||= '8080';
require('../tests/server');
console.log(`Preview: http://127.0.0.1:${process.env.PORT}/  (Ctrl+C to stop)`);
