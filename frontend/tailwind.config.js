/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                background: "#f8fafc", // Slate 50
                surface: "#ffffff", // White
                primary: "#4f46e5", // Indigo 600
                secondary: "#0ea5e9", // Sky 500
                accent: "#8b5cf6", // Violet 500
                danger: "#ef4444", // Red 500
                warning: "#f59e0b", // Amber 500
                slate: {
                    850: "#1e293b", // Custom slate for deep contrast if needed
                }
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            },
            boxShadow: {
                'soft': '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
                'glow': '0 0 15px rgba(79, 70, 229, 0.3)',
            }
        },
    },
    plugins: [],
}
