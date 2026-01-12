'use client';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from '@/firebase';
import Script from 'next/script';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <title>My SWG</title>
        <meta name="description" content="A digital backbone for property data." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;900&display=swap" rel="stylesheet" />
        <link rel="stylesheet" href="https://unpkg.com/devextreme@23.2.3/dist/css/dx.light.css" />
        <link href="https://cesium.com/downloads/cesiumjs/releases/1.114/Build/Cesium/Widgets/widgets.css" rel="stylesheet" />
        
        <style>{`
          .scrollbar-thin {
            scrollbar-width: thin;
            scrollbar-color: #52525b transparent;
          }
          .scrollbar-thin::-webkit-scrollbar {
            width: 6px;
            height: 6px;
          }
          .scrollbar-thin::-webkit-scrollbar-track {
            background: transparent;
          }
          .scrollbar-thin::-webkit-scrollbar-thumb {
            background-color: #52525b;
            border-radius: 3px;
          }
        `}</style>
      </head>
      <body className="dx-viewport dx-device-desktop dx-device-generic dx-theme-material dx-theme-material-typography">
        <Script src="https://cesium.com/downloads/cesiumjs/releases/1.114/Build/Cesium/Cesium.js" strategy="lazyOnload" />
        <Script 
          src="https://unpkg.com/assetplusviewer@2.5.1/dist/assetplusviewer.umd.min.js" 
          strategy="lazyOnload" 
          onLoad={() => {
            (window as any).assetPlusViewerReady = true;
          }}
        />
        
        <FirebaseClientProvider>
          {children}
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
