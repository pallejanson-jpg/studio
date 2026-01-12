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
            components.raycaster = new OBC.SimpleRaycaster(components);

            components.init();
            
            (components.camera as OBC.SimpleCamera).controls.setLookAt(10, 10, 10, 0, 0, 0);

            (components.scene as OBC.SimpleScene).setup();

            const grid = new OBC.SimpleGrid(components, new THREE.Color(0x666666));
            
            // --- IFC Loader Setup ---
            
            const ifcLoader = new OBC.IfcLoader(components);
            
            // Setup wasm path
            ifcLoader.settings.wasm = {
                path: "https://unpkg.com/web-ifc@0.0.57/",
                absolute: true
            };
    
            components.tools.add(ifcLoader);
    
            const mainToolbar = new OBC.Toolbar(components, {
                name: 'Main Toolbar',
                position: 'bottom'
            });

            components.ui.addToolbar(mainToolbar);
            
            const ifcButton = ifcLoader.uiElement.get("main");
            mainToolbar.addChild(ifcButton);
            
            // --- End IFC Loader Setup ---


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
                 <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/80 text-white z-10 p-4 text-center">
                    <p className="font-bold mb-2">Kunde inte ladda visaren:</p>
                    <p className="text-sm font-mono">{error}</p>
                </div>
            )}
        </div>
    );
};

export default ThatOpenViewer;
