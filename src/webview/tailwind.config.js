/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{vue,js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'var(--vscode-editor-background)',
        foreground: 'var(--vscode-editor-foreground)',
        primary: 'var(--vscode-button-background)',
        primaryHover: 'var(--vscode-button-hoverBackground)',
        border: 'var(--vscode-panel-border)',
        input: 'var(--vscode-input-background)',
        inputBorder: 'var(--vscode-input-border)',
      },
    },
  },
  plugins: [],
}
