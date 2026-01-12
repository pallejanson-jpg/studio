'use client';

import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import * as OBC from 'openbim-components';
import { Loader2 } from 'lucide-react';

const ThatOpenViewer = () => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);

    useEffect(() => {
        if (typeof window === 'undefined' || !containerRef.current) return;

        const container = containerRef.current;
        if (!container) return;

        let components: OBC.Components;

        try {
            components = new OBC.Components();
        
            components.scene = new OBC.SimpleScene(components);
            components.renderer = new OBC.SimpleRenderer(components, container);
            components.camera = new OBC.SimpleCamera(components);

            components.init();

            (components.scene as OBC.SimpleScene).setup();

            const material = new THREE.MeshLambertMaterial({ color: "#6528D7" });
            const geometry = new THREE.BoxGeometry();
            const cube = new THREE.Mesh(geometry, material);
            components.scene.get().add(cube);
            
            (components.camera as OBC.SimpleCamera).controls.setLookAt(3, 3, 3, 0, 0, 0);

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
                    Laddar 3D-visare...
                </div>
            )}
            {error && (
                 <div className="absolute inset-0 flex items-center justify-center bg-red-900/80 text-white z-10 p-4">
                    <p className="text-center">Kunde inte ladda visaren: {error}</p>
                </div>
            )}
        </div>
    );
};

export default ThatOpenViewer;
