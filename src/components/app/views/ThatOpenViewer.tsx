'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import * as OBC from 'openbim-components';
import { Loader2 } from 'lucide-react';

const ThatOpenViewer = () => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (typeof window === 'undefined' || !containerRef.current) return;

        const container = containerRef.current;
        let components: OBC.Components;

        try {
            components = new OBC.Components();
        
            components.scene = new OBC.SimpleScene(components);
            components.renderer = new OBC.SimpleRenderer(components, container);
            components.camera = new OBC.SimpleCamera(components);
            components.raycaster = new OBC.SimpleRaycaster(components);

            components.init();
            
            (components.camera as OBC.SimpleCamera).controls.setLookAt(10, 10, 10, 0, 0, 0);

            const scene = (components.scene as OBC.SimpleScene).get();
            
            const grid = new OBC.SimpleGrid(components, new THREE.Color(0x666666));

            // Per your instruction, starting with this step.
            // Note: OBC.Worlds is not a standard component to be retrieved this way.
            // This will likely need to be adjusted in the next step, but I am following your lead.
            // const worlds = components.get(OBC.Worlds);
            
            // For now, to make the viewer render something, I will add the grid
            // and remove the loading state.
            
            setIsLoading(false);

            // Cleanup
            return () => {
                components.dispose();
            };

        } catch(e: any) {
            console.error("Failed to initialize That Open Viewer", e);
            setError(e.message || "An unknown error occurred during initialization.");
            setIsLoading(false);
        }

    }, []);

    return (
        <div className="w-full h-full relative bg-zinc-800">
            <div ref={containerRef} className="w-full h-full" />
            {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-zinc-900/80 text-white z-10">
                    <Loader2 className="animate-spin h-8 w-8 mr-3" />
                    Initierar 3D-visare...
                </div>
            )}
            {error && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/80 text-white z-10 p-4 text-center">
                    <p className="font-bold mb-2">Kunde inte ladda visaren:</p>
                    <p className="text-sm font-mono">{error}</p>
                </div>
            )}
        </div>
    );
};

export default ThatOpenViewer;
