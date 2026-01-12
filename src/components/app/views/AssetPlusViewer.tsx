'use client';
import React, { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { getAssetPlusToken, ASSET_PLUS_CONFIG } from '@/services/asset-plus-service';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import XeokitWrapper from './XeokitWrapper'; // Import the new wrapper

declare global {
    interface Window {
        assetplusviewer: (
            apiBackendUrl: string,
            apiKey: string,
            getAccessTokenCallback: () => Promise<string>,
            selectionChangedCallback: (items: any, added: any, removed: any) => void,
            selectedFmGuidsChangedCallback: (items: any, added: any, removed: any) => void,
            allModelsLoadedCallback: () => void,
            isItemIdEditableCallback?: (itemId: string) => Promise<boolean>,
            isFmGuidEditableCallback?: (fmGuid: string) => Promise<boolean>,
            modelNameFilter?: (model: any) => boolean,
            contextMenuItems?: any[],
            horizontalAngle?: number,
            verticalAngle?: number,
            annotationOffsetTop?: number,
            annotationOffsetLeft?: number
        ) => Promise<any>;
        assetPlusViewerReady?: boolean;
    }
}

export type AssetPlusViewerRef = {
  selectFmGuid: (fmGuid: string) => void;
};

interface AssetPlusViewerProps {
    facility: { fmGuid: string };
    onClose: () => void;
}

const AssetPlusViewer = forwardRef<AssetPlusViewerRef, AssetPlusViewerProps>(({ facility, onClose }, ref) => {
    const viewerRef = useRef<any>(null);
    const deferredFmGuidRef = useRef<string | null>(null);
    const { toast } = useToast();
    const [isLoading, setIsLoading] = React.useState(true);
    const [statusText, setStatusText] = React.useState('Initierar 3D-visare...');

    useImperativeHandle(ref, () => ({
        selectFmGuid(fmGuid: string) {
            if (viewerRef.current) {
                console.log(`[App] Imperative call to selectFmGuid: ${fmGuid}`);
                viewerRef.current.selectFmGuidAndViewFit(fmGuid);
            }
        },
    }));

    useEffect(() => {
        let viewerInstance: any;
        
        const initViewer = async () => {
            try {
                setIsLoading(true);
                setStatusText('Ansluter till Asset+...');
                
                viewerInstance = await window.assetplusviewer(
                    ASSET_PLUS_CONFIG.apiUrl,
                    ASSET_PLUS_CONFIG.subscriptionKey,
                    async () => {
                        console.log("[App] getAccessTokenCallback called by viewer.");
                        setStatusText('Autentiserar...');
                        return getAssetPlusToken();
                    },
                    (items, added, removed) => {
                        console.log("[App] selectionChangedCallback:", { items, added, removed });
                    },
                    (items, added, removed) => {
                        console.log("[App] selectedFmGuidsChangedCallback:", { items, added, removed });
                    },
                    () => { // allModelsLoadedCallback
                        console.log("[App] allModelsLoadedCallback called.");
                        setStatusText('Modeller laddade. Centrerar vy...');
                         if (deferredFmGuidRef.current) {
                            console.log(`[App] Models loaded, now selecting and fitting view to deferred fmGuid: ${deferredFmGuidRef.current}`);
                            viewerInstance.selectFmGuidAndViewFit(deferredFmGuidRef.current);
                            deferredFmGuidRef.current = null;
                        }
                        setIsLoading(false);
                    },
                    undefined,
                    async (fmGuid) => {
                        return true; // Allow editing for demo purposes
                    }
                );

                viewerRef.current = viewerInstance;
                
                if (facility?.fmGuid) {
                    console.log(`[App] Setting available models for fmGuid: ${facility.fmGuid}`);
                    setStatusText(`Hämtar modeller för ${facility.fmGuid}...`);
                    deferredFmGuidRef.current = facility.fmGuid;
                    viewerInstance.setAvailableModelsByFmGuid(facility.fmGuid);
                } else {
                    setIsLoading(false);
                    setStatusText('Inget objekt valt.');
                }

            } catch (error) {
                console.error("[App] Failed to initialize Asset+ Viewer:", error);
                toast({
                    variant: 'destructive',
                    title: 'Viewer Initialization Failed',
                    description: (error as Error).message || 'An unknown error occurred.',
                });
                setIsLoading(false);
            }
        };

        const checkAndInit = () => {
             if (window.assetPlusViewerReady) {
                initViewer();
            } else {
                const interval = setInterval(() => {
                    if (window.assetPlusViewerReady) {
                        clearInterval(interval);
                        initViewer();
                    }
                }, 100);
                 return () => clearInterval(interval);
            }
        }
        
        checkAndInit();

        return () => {
            if (viewerInstance) {
                console.log("[App] Destroying Asset+ Viewer instance.");
                viewerInstance.destroy();
                viewerRef.current = null;
            }
        };
    }, [facility.fmGuid, toast]);

    return (
        <div className="w-full h-full relative">
            <div id="AssetPlusViewer" className="w-full h-full bg-gray-200"></div>
             {isLoading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900/80 text-white z-10">
                    <Loader2 className="animate-spin h-8 w-8 mb-3" />
                    <p className="font-bold">Laddar 3D-visare...</p>
                    <p className="text-sm text-zinc-400">{statusText}</p>
                </div>
            )}
        </div>
    );
});

AssetPlusViewer.displayName = "AssetPlusViewer";

export default AssetPlusViewer;
