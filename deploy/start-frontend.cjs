// CRA supplies an undefined allowedHost when bound to loopback with a proxy.
const path = require('node:path')
const scripts = path.resolve('node_modules/react-scripts')
const config = require.resolve(path.join(scripts, 'config/webpackDevServer.config.js'))
const createConfig = require(config)
require.cache[config].exports = (proxy, host) => createConfig(proxy, host || 'localhost')
require(path.join(scripts, 'scripts/start.js'))
