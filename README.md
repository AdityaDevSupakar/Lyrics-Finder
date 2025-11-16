# Samrat Lyrics Finder

A web application that uses the API to find song lyrics, translations, and detailed information.

## Features

-   **Song Details:** Get comprehensive information including film/album name, release year, singers, composer, and lyricist.
-   **Lyrics Translation:** View lyrics in their original language and translated into a language of your choice.
-   **Offline Support:** Previously searched songs are cached for offline access.
-   **Search History:** Quickly access your recent searches.
-   **Dark Mode:** Switch between light and dark themes for comfortable viewing.
-   **Glassmorphism UI:** A modern, sleek interface with a blurred, semi-transparent design.

## Local Development Setup

This project is configured to run with [Vite](https://vitejs.dev/), a modern and fast build tool for web development. Follow these steps to run it on your local machine.

### Prerequisites
- [Node.js](https://nodejs.org/) (version 18 or higher recommended) and npm.

### Step-by-Step Guide

1.  **Install Dependencies:**
    Open your terminal in the project's root directory and run:
    ```bash
    npm install
    ```

2.  **Set Up Your API Key:**
    -   Get your Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
    -   In the project's root directory, create a new file named `.env`.
    -   Add your API key to the `.env` file in the following format:
        ```
        API_KEY="YOUR_GEMINI_API_KEY"
        ```
    -   The `.gitignore` file is already configured to prevent this file from being committed to version control.

3.  **Run the Development Server:**
    Once the dependencies are installed and your API key is set, start the Vite development server:
    ```bash
    npm run dev
    ```
    Your application will now be running, typically at `http://localhost:5173`. Open this URL in your browser.

---

### Security Note

**Never expose your API key on the client-side in a public application.** This setup is intended for local development only. For production deployments, the `API_KEY` should be securely managed as a secret or environment variable by your hosting provider.
