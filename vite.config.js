import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    // This defines the process.env.API_KEY variable in your client-side code.
    // It's crucial for accessing the Gemini API key.
    define: {
      'process.env.API_KEY': JSON.stringify(env.API_KEY)
    },
  }
});
