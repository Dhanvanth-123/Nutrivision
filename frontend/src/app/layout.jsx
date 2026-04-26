import { AuthProvider } from '../context/AuthContext';
import { DataProvider } from '../context/DataContext';
import './globals.css';

export const metadata = {
  title: 'NutriVision AI — Smart Nutrition Tracker',
  description: 'AI-Powered daily nutrition tracking, meal logging, and health insights powered by Claude AI',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <AuthProvider>
          <DataProvider>
            {children}
          </DataProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
