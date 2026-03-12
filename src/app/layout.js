import "./globals.css";

export const metadata = {
  title: "FairShare | Intelligent Splitting",
  description: "Splitting simplified. Settling made fair.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
        <script src="https://cdn.jsdelivr.net/npm/chart.js" async></script>
        <script src="https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js" async></script>
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
