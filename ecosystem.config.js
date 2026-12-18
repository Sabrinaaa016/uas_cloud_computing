module.exports = {
  apps: [{
    name: 'bucket-storage',
    script: './server.js',
    instances: 1,
    exec_mode: 'fork',
    autorestart: true,
    watch: false,
    max_memory_restart: '512M',
    env: {
      NODE_ENV: 'production',
      PORT: 3000,
      MAX_FILE_SIZE_MB: 25,
      DATA_DIR: '/data'
    }
  }]
};
