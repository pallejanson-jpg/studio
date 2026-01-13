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

            components.init();
            
            (components.scene as OBC.SimpleScene).setup();
            
            (components.camera as OBC.SimpleCamera).controls.setLookAt(10, 10, 10, 0, 0, 0);
            
            const grid = new OBC.SimpleGrid(components, new THREE.Color(0x666666));

            const loadFragments = async () => {
                const fragments = new OBC.FragmentsManager(components);
                components.tools.add('fragments-manager', fragments);
                
                const workerUrl = "https://thatopen.github.io/engine_fragment/resources/worker.mjs";
                fragments.init(workerUrl);

                (components.camera as OBC.SimpleCamera).controls.addEventListener("rest", () => fragments.core.update(true));

                fragments.list.onItemSet.add(({ value: model }) => {
                    const scene = (components.scene as OBC.SimpleScene).get();
                    scene.add(model.object);
                    fragments.core.update(true);
                });

                const fragPaths = ["https://thatopen.github.io/engine_components/resources/frags/school_arq.frag"];
                
                setStatusText('Loading model...');
                
                await Promise.all(
                    fragPaths.map(async (path) => {
                        const modelId = path.split("/").pop()?.split(".").shift();
                        if (!modelId) return null;
                        const file = await fetch(path);
                        const buffer = await file.arrayBuffer();
                        return fragments.core.load(buffer, { modelId });
                    })
                );
                
                setIsLoading(false);
            };

            const setStatusText = (text: string) => {
                // In a real app, you might want to display this to the user
                console.log(text);
            };
            
            loadFragments();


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
                    Initializing Viewer & Loading Model...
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
