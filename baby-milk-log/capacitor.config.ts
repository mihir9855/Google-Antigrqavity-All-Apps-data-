import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.milkbloom.app',
  appName: 'MilkBloom',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
