import { MovaPlatform, PLUGIN_NAME, PLATFORM_NAME } from './lib/platform.js';

export default (api) => {
  api.registerPlatform(PLUGIN_NAME, PLATFORM_NAME, MovaPlatform);
};
