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
        components.scene = new OBC.SimpleScene(components);
        components.renderer = new OBC.SimpleRenderer(components, container);
        components.camera = new OBC.SimpleCamera(components);
        components.raycaster = new OBC.SimpleRaycaster(components);
        
        components.init();

        (components.renderer as OBC.SimpleRenderer).onResize.add(() => {
          (components.camera as OBC.SimpleCamera).updateAspect();
        });

        const scene = components.scene.get();
        scene.background = new THREE.Color(0x202932);

        const world = new OBC.SimpleWorld(components, new THREE.MeshBasicMaterial());
        components.worlds.add(world);

        const material = new THREE.MeshLambertMaterial({ color: '#6528D7' });
        const geometry = new THREE.BoxGeometry();
        const cube = new THREE.Mesh(geometry, material);
        scene.add(cube);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5);
        directionalLight.position.set(0, 10, 5);
        scene.add(directionalLight);

        (world.scene as OBC.SimpleScene).setup();
        (world.camera as OBC.SimpleCamera).controls.setLookAt(3, 3, 3, 0, 0, 0);

        setIsLoading(false);

        // Cleanup
        return () => {
            components.dispose();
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
