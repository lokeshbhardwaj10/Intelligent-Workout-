import { AuthProvider } from '../context/AuthContext';
import { SocketProvider } from '../context/SocketContext';
import './global.css';
import Navbar from '../components/Navbar';

export const metadata = {
  title: 'FlipFit+',
  description: 'Intelligent gym slot booking system',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <SocketProvider>
            <Navbar />
            <main>{children}</main>
          </SocketProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
