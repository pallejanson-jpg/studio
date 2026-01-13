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
        let world: OBC.World;

        try {
            components = new OBC.Components();
            
            const worlds = components.get(OBC.Worlds);

            world = worlds.create<
              OBC.SimpleScene,
              OBC.SimpleCamera,
              OBC.SimpleRenderer
            >();

            world.scene = new OBC.SimpleScene(components);
            world.renderer = new OBC.SimpleRenderer(components, container);
            world.camera = new OBC.SimpleCamera(components);

            components.init();
            
            (world.camera as OBC.SimpleCamera).controls.setLookAt(10, 10, 10, 0, 0, 0);

            const grid = new OBC.SimpleGrid(components, new THREE.Color(0x666666));
            
            setIsLoading(false);

            // Cleanup
            return () => {
                components.dispose();
                // world.dispose(); // world will be disposed by components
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
