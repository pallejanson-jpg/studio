'use client';
import React, { useRef, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
// Correctly import from the ES modules build of the xeokit-sdk
import { Viewer } from "@xeokit/xeokit-sdk/dist/xeokit-sdk.es.js";
import { XKTLoaderPlugin } from "@xeokit/xeokit-sdk/dist/xeokit-sdk.es.js";

interface XeokitWrapperProps {
    models: { id: string, src: string }[];
}

const XeokitWrapper: React.FC<XeokitWrapperProps> = ({ models }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!canvasRef.current) return;

        let viewer: Viewer;

        try {
            // 1. Create a Viewer
            viewer = new Viewer({
                canvasId: "xeokit-canvas",
                transparent: true,
            });
            
            // Adjust camera position
            viewer.camera.eye = [-3.93, 2.85, -26.53];
            viewer.camera.look = [4.42, 2.77, -10.23];
            viewer.camera.up = [0.01, 0.99, 0.03];


            // 2. Create a loader plugin
            const xktLoader = new XKTLoaderPlugin(viewer);

            // 3. Load the models
            models.forEach(modelInfo => {
                const model = xktLoader.load({
                    id: modelInfo.id,
                    src: modelInfo.src,
                    edges: true,
                });

                model.on("loaded", () => {
                    console.log(`${modelInfo.id} has loaded.`);
                });
                 model.on("error", (e:any) => {
                    console.error(`Error loading ${modelInfo.id}:`, e);
                    setError(`Failed to load model: ${modelInfo.id}.`);
                });
            });

            // Hide loader when all models are loaded
            // Note: A more robust solution would track each model's load status
            setTimeout(() => setIsLoading(false), 2000); // Simple timeout for demo

        } catch (e: any) {
            console.error("Error initializing xeokit viewer:", e);
            setError(e.message || "An unknown error occurred.");
            setIsLoading(false);
        }

        return () => {
            if (viewer) {
                viewer.destroy();
            }
        };
    }, [models]);

    return (
        <div className="w-full h-full relative bg-zinc-800">
            <canvas id="xeokit-canvas" ref={canvasRef} className="w-full h-full" />
            
            {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-zinc-900/80 text-white z-10">
                    <Loader2 className="animate-spin h-8 w-8 mr-3" />
                    Loading 3D Model...
                </div>
            )}
            {error && (
                <div className="absolute inset-0 flex items-center justify-center bg-red-900/80 text-white z-10 p-4 text-center">
                    <p className="font-bold">Error:</p>
                    <p>{error}</p>
                </div>
            )}
        </div>
    );
};

export default XeokitWrapper;
