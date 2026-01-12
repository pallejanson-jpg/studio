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
            
            const ifcLoader = new OBC.IfcLoader(components);
            ifcLoader.settings.wasm = {
                path: "https://unpkg.com/web-ifc@0.0.57/",
                absolute: true
            };
            
            components.tools.add("ifc-loader", ifcLoader);

            const loadIfc = async (path: string) => {
              try {
                const file = await fetch(path);
                const data = await file.arrayBuffer();
                const buffer = new Uint8Array(data);
                const model = await ifcLoader.load(buffer);
                scene.add(model);
                setIsLoading(false);
              } catch (e: any) {
                setError(`Failed to load IFC model: ${e.message}`);
                setIsLoading(false);
              }
            };
            
            // Automatically load an example IFC file
            loadIfc("https://thatopen.github.io/engine_components/resources/small.ifc");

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
                    Laddar 3D-visare och modell...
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
