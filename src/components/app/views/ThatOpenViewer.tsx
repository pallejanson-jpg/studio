'use client';

import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import * as OBC from 'openbim-components';
import { Loader2 } from 'lucide-react';

const ThatOpenViewer = () => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [isLoading, setIsLoading] = React.useState(true);

    useEffect(() => {
        if (typeof window === 'undefined' || !containerRef.current) return;

        const container = containerRef.current;
        if (!container) return;

        const components = new OBC.Components();

        const world = new OBC.World(container, [
            OBC.SimpleScene,
            OBC.SimpleRenderer,
            OBC.SimpleCamera,
            OBC.Worlds,
        ]);

        const scene = world.get(OBC.SimpleScene);
        scene.setup();
        
        world.init();

        const material = new THREE.MeshLambertMaterial({ color: "#6528D7" });
        const geometry = new THREE.BoxGeometry();
        const cube = new THREE.Mesh(geometry, material);
        scene.get().add(cube);
        
        const camera = world.get(OBC.SimpleCamera);
        camera.controls.setLookAt(3, 3, 3, 0, 0, 0);

        setIsLoading(false);

        // Cleanup
        return () => {
            world.dispose();
        };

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
        </div>
    );
};

export default ThatOpenViewer;
