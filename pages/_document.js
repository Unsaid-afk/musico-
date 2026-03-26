import { Children } from 'react';
import Document, { Html, Head, Main, NextScript } from 'next/document';
import { AppRegistry } from 'react-native-web';

class MyDocument extends Document {
  static async getInitialProps(ctx) {
    AppRegistry.registerComponent('Main', () => Main);
    const { getStyleElement } = AppRegistry.getApplication('Main');
    const page = await ctx.renderPage();
    const styles = [
      <style dangerouslySetInnerHTML={{
        __html: `
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Space+Grotesk:wght@400;500;600;700&display=swap');
        
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }

        html, body, #__next {
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          overflow: hidden;
        }
        
        /* Custom scrollbar */
        ::-webkit-scrollbar {
          width: 6px;
        }
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        ::-webkit-scrollbar-thumb {
          background: rgba(168, 85, 247, 0.3);
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: rgba(168, 85, 247, 0.5);
        }

        /* Smooth transitions everywhere */
        a, button, input, textarea {
          font-family: inherit;
        }

        /* Selection color */
        ::selection {
          background: rgba(168, 85, 247, 0.3);
          color: inherit;
        }

        /* Gradient text utility */
        .gradient-text {
          background: linear-gradient(135deg, #A855F7, #EC4899);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        /* Glow animation */
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 20px rgba(168, 85, 247, 0.2); }
          50% { box-shadow: 0 0 40px rgba(168, 85, 247, 0.4), 0 0 60px rgba(236, 72, 153, 0.2); }
        }
        
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }

        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }

        @keyframes soundwave {
          0% { height: 4px; }
          50% { height: 100%; }
          100% { height: 4px; }
        }

        @keyframes rotate-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes breathe {
          0%, 100% { transform: scale(1); opacity: 0.8; }
          50% { transform: scale(1.05); opacity: 1; }
        }

        @keyframes ripple {
          0% { transform: scale(0.8); opacity: 0.5; }
          50% { transform: scale(1.2); opacity: 0.2; }
          100% { transform: scale(0.8); opacity: 0.5; }
        }

        .orb-liquid {
          filter: blur(40px);
          animation: breathe 8s infinite ease-in-out;
        }

        .portal-entry-active {
          animation: portal-expand 1.2s cubic-bezier(0.7, 0, 0.3, 1) forwards;
        }

        @keyframes portal-expand {
          0% { transform: scale(1); filter: blur(0px); opacity: 1; }
          40% { transform: scale(1.5); filter: blur(20px); opacity: 0.6; }
          100% { transform: scale(5); filter: blur(100px); opacity: 0; }
        }

        @keyframes twinkle {
          0%, 100% { opacity: 0.2; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.2); }
        }

        .star {
          position: absolute;
          background: white;
          border-radius: 50%;
          animation: twinkle var(--duration, 4s) infinite ease-in-out;
        }

        .pulse-animate {
          animation: soundwave 1s infinite ease-in-out;
        }

        .ripple-animate {
          animation: ripple 4s infinite linear;
        }

        .ripple-reverse-animate {
          animation: ripple 3s infinite linear reverse;
        }
      `}} key="reset" />,
      getStyleElement(),
    ];
    return { ...page, styles: Children.toArray(styles) };
  }

  render() {
    return (
      <Html lang="en">
        <Head>
          <meta name="description" content="Musico - Vibe in real-time. Stream music together, match with squads, and find your frequency." />
          <meta name="theme-color" content="#0A0A0F" />
          <meta name="mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
          <link rel="icon" href="/favicon.ico" />
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

export default MyDocument;
