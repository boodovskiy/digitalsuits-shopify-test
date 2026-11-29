// pm2 process definition: `pm2 start deploy/ecosystem.config.cjs` from the app directory.
module.exports = {
  apps: [
    {
      name: 'ds-test-webhook',
      cwd: __dirname + '/..',
      script: 'src/server.js',
      node_args: '--env-file=.env',
      // Fork mode: cluster workers don't accept --env-file, and one process is plenty here.
      exec_mode: 'fork',
      max_memory_restart: '150M',
      time: true,
    },
  ],
};
