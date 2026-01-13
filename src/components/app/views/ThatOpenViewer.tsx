'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import * as OBC from 'openbim-components';
import { Loader2 } from 'lucide-react';

const ThatOpenViewer = () => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [statusText, setStatusText] = useState('Initializing viewer...');

    useEffect(() => {
        if (typeof window === 'undefined' || !containerRef.current) return;

        const container = containerRef.current;
        let components: OBC.Components;

        const init = async () => {
            try {
                components = new OBC.Components();
            
                components.scene = new OBC.SimpleScene(components);
                components.renderer = new OBC.SimpleRenderer(components, container);
                components.camera = new OBC.SimpleCamera(components);
    
                components.init();
                
                (components.scene as OBC.SimpleScene).setup();
                
                (components.camera as OBC.SimpleCamera).controls.setLookAt(10, 10, 10, 0, 0, 0);
                
                const grid = new OBC.SimpleGrid(components, new THREE.Color(0x666666));

                // Correctly initialize and add the FragmentsManager
                const fragments = new OBC.FragmentsManager(components);
                components.tools.add('fragments-manager', fragments);

                const workerUrl = "https://thatopen.github.io/engine_fragment/resources/worker.mjs";
                fragments.init(workerUrl);

                (components.camera as OBC.SimpleCamera).controls.addEventListener("rest", () => {
                    fragments.core.update(true)
                });

                fragments.list.onItemSet.add((model) => {
                    const scene = (components.scene as OBC.SimpleScene).get();
                    scene.add(model.object);
                });

                setStatusText('Loading 3D model...');

                const fragPaths = ["https://thatopen.github.io/engine_components/resources/frags/school_arq.frag"];
                
                for(const path of fragPaths) {
                    const file = await fetch(path);
                    const data = await file.arrayBuffer();
                    const buffer = new Uint8Array(data);
                    await fragments.core.load(buffer);
                }

                setIsLoading(false);

            } catch(e: any) {
                console.error("Failed to initialize That Open Viewer", e);
                setError(e.message || "An unknown error occurred during initialization.");
                setIsLoading(false);
            }
        }
        
        init();

        // Cleanup
        return () => {
            if (components) {
                components.dispose();
            }
        };

    }, []);

    return (
        <div className="w-full h-full relative bg-zinc-800">
            <div ref={containerRef} className="w-full h-full" />
            {isLoading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900/80 text-white z-10">
                    <Loader2 className="animate-spin h-8 w-8 mb-3" />
                    <p>{statusText}</p>
                </div>
            )}
            {error && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/80 text-white z-10 p-4 text-center">
                    <p className="font-bold mb-2">Could not load viewer:</p>
                    <p className="text-sm font-mono">{error}</p>
                </div>
            )}
        </div>
    );
};

export default ThatOpenViewer;
