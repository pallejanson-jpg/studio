'use client';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
    MessageSquare, Search, Sparkles, LayoutDashboard, Box, Settings, 
    Bell, Database, FileQuestion, CheckCircle2, 
    Sun, Moon, MoreVertical, Menu as MenuIcon, Activity, Archive, X as XIcon, ExternalLink, 
    ChevronRight, FileText, ArrowLeft, MapPin, Home,
    Building2, LayoutGrid, Globe, AlertTriangle, Info,
    User as UserIcon, KeyRound, CheckCircle, HelpCircle,
    Network, Server, Bot, Table as TableIcon, DoorOpen,
    Maximize2 as Maximize2Icon, Minimize2 as Minimize2Icon,
    Plus, Edit3, ArrowUpRight, BarChart, View, Cuboid, LogOut, LogIn,
    MoreVertical as MoreVerticalIcon, Radar, Code, LifeBuoy, BookOpen,
    PanelBottomOpen, UserCog, UserX, Map as MapIcon
} from 'lucide-react';
import { AppContext } from '@/context/AppContext';
import { THEMES, DEFAULT_APP_CONFIGS } from '@/lib/constants';
import { GroupedFacilities } from '@/lib/types';
import { getRandomImage, getRandomizedCoordinates } from '@/lib/app-utils';
import { fetchAssetPlusData, createAssetPlusObject } from '@/services/asset-plus-service';
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from 'lucide-react';
import Script from 'next/script';
import dynamic from 'next/dynamic';

import Header from '@/components/app/layout/Header';
import LeftSidebar from '@/components/app/layout/LeftSidebar';
import RightSidebar from '@/components/app/layout/RightSidebar';
import MainContent from '@/components/app/layout/MainContent';
import MobileNav from '@/components/app/layout/MobileNav';

import UrlConfigModal from '@/components/app/modals/UrlConfigModal';
import ObjectEditModal from '@/components/app/modals/ObjectEditModal';
import AiAssistantModal from '@/components/app/modals/AiAssistantModal';
import AssetListModal from '@/components/app/modals/AssetListModal';
import SpaceListModal from '@/components/app/modals/SpaceListModal';
import CreateAssetModal from '@/components/app/modals/CreateAssetModal';
import DocsPlusModal from '@/components/app/modals/DocsPlusModal';
import { useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import ApiConfigModal from '@/components/app/modals/ApiConfigModal';
import MapConfigModal from '@/components/app/modals/MapConfigModal';
import PdfViewerModal from '@/components/app/modals/PdfViewerModal';
import type { AssetPlusViewerRef } from '@/components/app/views/AssetPlusViewer';


const ThatOpenViewer = dynamic(() => import('@/components/app/views/ThatOpenViewer'), {
    ssr: false,
    loading: () => <div className="w-full h-full flex items-center justify-center bg-zinc-900 text-white"><Loader2 className="animate-spin mr-2" /> Loading Viewer...</div>
});

export default function AppContent() {
    const { toast } = useToast();
    const { user, isUserLoading } = useUser();
    const router = useRouter();

    const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
    const [isRightSidebarVisible, setIsRightSidebarVisible] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [theme, setTheme] = useState('dark');
    const [activeApp, setActiveApp] = useState('home');
    const [viewMode, setViewMode] = useState('grid');
    const [isConfigOpen, setConfigOpen] = useState(false);
    const [isApiConfigOpen, setApiConfigOpen] = useState(false);
    const [isMapConfigOpen, setMapConfigOpen] = useState(false);
    const [editingObject, setEditingObject] = useState<any>(null);
    const [selectedFacility, setSelectedFacility] = useState<any>(null);
    const [isLoadingData, setIsLoadingData] = useState(false);
    const [isAiOpen, setIsAiOpen] = useState(false);
    const [aiAssistantType, setAiAssistantType] = useState<string | null>(null);
    const [zoomTarget, setZoomTarget] = useState(null);
    const [drawingViewerUrl, setDrawingViewerUrl] = useState<string | null>(null);
    const [showingAssetGridFor, setShowingAssetGridFor] = useState<any>(null);
    const [showingSpaceGridFor, setShowingSpaceGridFor] = useState<any>(null);
    const assetPlusViewerRef = useRef<AssetPlusViewerRef>(null);

    const [navigatorTreeData, setNavigatorTreeData] = useState<any[]>([]);
    
    const [appConfigs, setAppConfigs] = useState(() => {
        if (typeof window === 'undefined') {
            return DEFAULT_APP_CONFIGS;
        }
        try {
            const savedConfigs = window.localStorage.getItem('appConfigs');
            if (savedConfigs) {
                // Merge saved configs with defaults to ensure all keys are present
                const parsed = JSON.parse(savedConfigs);
                return { ...DEFAULT_APP_CONFIGS, ...parsed };
            }
        } catch (error) {
            console.error("Failed to load app configs from localStorage", error);
        }
        return DEFAULT_APP_CONFIGS;
    });

    const handleSaveAppConfigs = (newConfigs: Record<string, any>) => {
        try {
            window.localStorage.setItem('appConfigs', JSON.stringify(newConfigs));
            setAppConfigs(newConfigs);
            toast({
                title: "App Settings Saved",
                description: "Your application settings have been saved locally.",
            });
        } catch (error) {
             toast({
                variant: "destructive",
                title: "Save Failed",
                description: "Could not save settings to local storage.",
            });
        }
    };


    const [allData, setAllData] = useState<any[]>([]);
    const [facilities, setFacilities] = useState<any[]>([]);
    const [groupedFacilities, setGroupedFacilities] = useState<GroupedFacilities>({});
    const [isAssetListOpen, setIsAssetListOpen] = useState(false);
    const [isDocsPlusOpen, setIsDocsPlusOpen] = useState(false);
    const [isCreateAssetOpen, setIsCreateAssetOpen] = useState(false);
    const [modalFacility, setModalFacility] = useState<any>(null);
    
    const isLight = theme === 'light';
    const t = THEMES[theme];
    
    const buildNavigatorTree = useCallback((items: any[]) => {
        const buildings = items.filter(item => item.category === 'Building');
        const storeys = items.filter(item => item.category === 'Building Storey');
        const spaces = items.filter(item => item.category === 'Space');
        const doors = items.filter(item => item.category === 'Door');

        const doorMap = new Map();
        doors.forEach(door => {
            const parentRoomGuid = door.inRoomFmGuid;
            if (!doorMap.has(parentRoomGuid)) {
                doorMap.set(parentRoomGuid, []);
            }
            doorMap.get(parentRoomGuid).push(door);
        });

        const spaceMap = new Map();
        spaces.forEach(space => {
            const children = doorMap.get(space.fmGuid) || [];
            spaceMap.set(space.fmGuid, { ...space, children });
        });
        
        const storeyMap = new Map();
        storeys.forEach(storey => {
            storeyMap.set(storey.fmGuid, { ...storey, children: [] });
        });

        spaceMap.forEach(space => {
            const parentStorey = storeyMap.get(space.levelFmGuid);
            if (parentStorey) {
                parentStorey.children.push(space);
            }
        });

        const buildingMap = new Map();
        buildings.forEach(building => {
            buildingMap.set(building.fmGuid, { ...building, children: [] });
        });

        storeyMap.forEach(storey => {
            const parentBuilding = buildingMap.get(storey.buildingFmGuid);
            if (parentBuilding) {
                parentBuilding.children.push(storey);
            }
        });
        
        const sortedTree = Array.from(buildingMap.values());
        
        const sortNode = (node: any) => {
            if (node.children) {
                 node.children.sort((a: any, b: any) => 
                    (a.commonName || a.name || '').localeCompare(b.commonName || b.name || '', undefined, { numeric: true })
                );
                node.children.forEach(sortNode); // Recursively sort children
            }
        };

        sortedTree.forEach(sortNode);
        
        sortedTree.sort((a,b) => (a.commonName || a.name || '').localeCompare(b.commonName || b.name || ''));

        return sortedTree;
    }, []);

    const fetchInitialData = useCallback(async () => {
        setIsLoadingData(true);
        try {
            // Fetch all objects needed for the entire application upfront
            const allObjects = await fetchAssetPlusData([
                ["category", "=", "Building"], "or", 
                ["category", "=", "Building Storey"], "or",
                ["category", "=", "Space"], "or",
                ["category", "=", "Door"]
            ]);
            setAllData(allObjects); // Keep all data available for global search etc.

            // Extract different categories for processing
            const buildings = allObjects.filter(item => item.category === 'Building');
            const spaces = allObjects.filter(item => item.category === 'Space');
            const storeys = allObjects.filter(item => item.category === 'Building Storey');

            if (!buildings || buildings.length === 0) {
                 toast({
                    variant: "default",
                    title: "Inga byggnader hittades",
                    description: "API-anropet returnerade inga byggnader. Kontrollera API-konfigurationen.",
                });
                setFacilities([]);
                setGroupedFacilities({});
                setNavigatorTreeData([]); // Clear tree data
                return;
            }

            const facilitiesWithData = buildings.map((f:any) => {
                const buildingStoreys = storeys.filter(s => s.buildingFmGuid === f.fmGuid);
                const buildingSpaces = spaces.filter(s => s.buildingFmGuid === f.fmGuid);
                return {
                    ...f,
                    name: f.commonName || f.buildingCommonName || f.name || 'Unnamed Building',
                    image: f.image || getRandomImage(f.fmGuid),
                    coordinates: f.coordinates?.lat ? f.coordinates : getRandomizedCoordinates(),
                    area: f.grossArea || 'N/A', // Use grossArea for portfolio view
                    numberOfLevels: buildingStoreys.length || 'N/A',
                    numberOfSpaces: buildingSpaces.length || 0,
                }
            });
            
            facilitiesWithData.sort((a,b) => (a.name || "").localeCompare(b.name || ""));
            setFacilities(facilitiesWithData);
            
            const grouped = facilitiesWithData.reduce((acc: GroupedFacilities, facility) => {
                const siteName = facility.complexCommonName || 'Uncategorized';
                if (!acc[siteName]) {
                    acc[siteName] = [];
                }
                acc[siteName].push(facility);
                return acc;
            }, {});
            setGroupedFacilities(grouped);

            const constructedTree = buildNavigatorTree(allObjects);
            setNavigatorTreeData(constructedTree);

        } catch (e: any) {
             toast({
                variant: "destructive",
                title: "Portfolio could not be loaded",
                description: e.message || 'Unknown error fetching data',
            });
        } finally {
            setIsLoadingData(false);
        }
    }, [toast, buildNavigatorTree]);

    useEffect(() => {
        if(user) {
           fetchInitialData();
        }
    }, [fetchInitialData, user]);


    const handleSaveObject = async (updatedData: any) => {
        try {
            await (await import('@/services/asset-plus-service')).updateAssetPlus(updatedData);
            toast({ title: "Saved!", description: `${updatedData.name || updatedData.commonName || 'Object'} has been updated.` });
            setEditingObject(null);
            await fetchInitialData();
        } catch (e: any) {
            toast({ variant: "destructive", title: "Save failed", description: e.message });
        }
    };
    
    const handleCreateAsset = async (newAssetData: any) => {
        try {
            const createdAsset = await createAssetPlusObject(newAssetData);
            toast({ title: "Asset created!", description: `${createdAsset.commonName || 'Asset'} has been added.` });
            setIsCreateAssetOpen(false);
            await fetchInitialData();
        } catch (e: any) {
            toast({ variant: "destructive", title: "Failed to create asset", description: e.message });
        }
    };
    
    const openAssistant = (type: string) => {
        setAiAssistantType(type);
        setIsAiOpen(true);
    };

    const handleSelectObjectInViewer = (fmGuid: string) => {
        // This function might need to change if Xeokit is used directly without the AssetPlusViewer wrapper.
        // For now, it assumes the ref points to something with `selectFmGuid`.
        if (assetPlusViewerRef.current) {
            setActiveApp('assetplus_viewer');
            setTimeout(() => {
                // This will fail if XeokitWrapper is used directly
                // assetPlusViewerRef.current?.selectFmGuid(fmGuid);
                toast({
                    title: 'Selection in Viewer',
                    description: 'Functionality to select objects programmatically needs to be implemented in XeokitWrapper.'
                })
            }, 100);
        } else {
            toast({
                variant: 'destructive',
                title: '3D Viewer Not Ready',
                description: 'The viewer component is not available.',
            });
        }
    };
    
    const openAssetList = (facility: any) => { setModalFacility(facility); setIsAssetListOpen(true); }
    const openCreateAsset = (facility: any) => { setModalFacility(facility); setIsCreateAssetOpen(true); }
    const openDocsPlus = (facility: any) => { setModalFacility(facility); setIsDocsPlusOpen(true); }
    
    const openNavigatorOverlay = (facility: any) => {
        setSelectedFacility(facility);
        setActiveApp('navigation');
    }

    const toggleRightSidebar = () => {
        setIsRightSidebarVisible(prev => !prev);
    };

    const contextValue = {
        theme,
        allData,
        appConfigs,
        setActiveApp,
        setViewMode,
        isRightSidebarVisible,
        toggleRightSidebar
    };

    return (
        <AppContext.Provider value={contextValue}>
            <div className={`flex h-screen w-full ${t.bg} ${t.text} overflow-hidden font-sans relative`}>
                <Script src="https://unpkg.com/xeokit-sdk@2.6.102/dist/xeokit-sdk.es.js" type="module" strategy="lazyOnload" />

                <LeftSidebar 
                    isSidebarExpanded={isSidebarExpanded}
                    setIsSidebarExpanded={setIsSidebarExpanded}
                    activeApp={activeApp}
                    appConfigs={appConfigs}
                    setActiveApp={setActiveApp}
                    setSelectedFacility={setSelectedFacility}
                />
                
                <div className="flex-1 flex flex-col min-w-0 w-full relative">
                    <Header
                        activeApp={activeApp}
                        viewMode={viewMode}
                        allData={allData}
                        facilities={facilities}
                        setActiveApp={setActiveApp}
                        setViewMode={setViewMode}
                        setTheme={setTheme}
                        setApiConfigOpen={setApiConfigOpen}
                        setMapConfigOpen={setMapConfigOpen}
                        setConfigOpen={setConfigOpen}
                        setSelectedFacility={setSelectedFacility}
                        setEditingObject={setEditingObject}
                        isLoading={isLoadingData}
                        onToggleMobileMenu={() => setIsMobileMenuOpen(prev => !prev)}
                    />
                    <main className={`flex-1 relative overflow-auto ${isLight ? 'bg-zinc-100' : 'bg-[#050505]'}`}>
                        <div className="w-full h-full">
                           {activeApp === 'thatopen_viewer' ? (
                                <ThatOpenViewer />
                            ) : (
                                <MainContent
                                    activeApp={activeApp}
                                    viewMode={viewMode}
                                    isUserLoading={isUserLoading}
                                    user={user}
                                    openAssistant={openAssistant}
                                    selectedFacility={selectedFacility}
                                    setSelectedFacility={setSelectedFacility}
                                    setEditingObject={setEditingObject}
                                    setZoomTarget={setZoomTarget}
                                    openAssetList={openAssetList}
                                    openRoomList={setShowingSpaceGridFor}
                                    openCreateAsset={openCreateAsset}
                                    openDocsPlus={openDocsPlus}
                                    openNavigatorOverlay={openNavigatorOverlay}
                                    facilities={facilities}
                                    groupedFacilities={groupedFacilities}
                                    isLoadingData={isLoadingData}
                                    zoomTarget={zoomTarget}
                                    navigatorTreeData={navigatorTreeData}
                                    isNavigatorLoading={isLoadingData}
                                    setDrawingViewerUrl={setDrawingViewerUrl}
                                    appConfigs={appConfigs}
                                    showingAssetGridFor={showingAssetGridFor}
                                    setShowingAssetGridFor={setShowingAssetGridFor}
                                    showingSpaceGridFor={showingSpaceGridFor}
                                    setShowingSpaceGridFor={setShowingSpaceGridFor}
                                    assetPlusViewerRef={assetPlusViewerRef}
                                />
                            )}
                        </div>
                    </main>
                </div>
                
                <RightSidebar />
                
                <MobileNav 
                    isMobileMenuOpen={isMobileMenuOpen}
                    setIsMobileMenuOpen={setIsMobileMenuOpen}
                    activeApp={activeApp}
                    appConfigs={appConfigs}
                    setActiveApp={setActiveApp}
                />

                <UrlConfigModal isOpen={isConfigOpen} onClose={() => setConfigOpen(false)} configs={appConfigs} onSave={handleSaveAppConfigs} />
                <ApiConfigModal isOpen={isApiConfigOpen} onClose={() => setApiConfigOpen(false)} />
                <MapConfigModal isOpen={isMapConfigOpen} onClose={() => setMapConfigOpen(false)} />
                {editingObject && <ObjectEditModal isOpen={!!editingObject} onClose={() => setEditingObject(null)} object={editingObject} onSave={handleSaveObject} />}
                <AiAssistantModal isOpen={isAiOpen} onClose={() => setIsAiOpen(false)} initialAssistant={aiAssistantType} allData={allData} />
                {modalFacility && <AssetListModal isOpen={isAssetListOpen} onClose={() => setIsAssetListOpen(false)} facility={modalFacility} onSelectAsset={handleSelectObjectInViewer} />}
                {modalFacility && <CreateAssetModal isOpen={isCreateAssetOpen} onClose={() => setIsCreateAssetOpen(false)} facility={modalFacility} onSave={handleCreateAsset} />}
                {modalFacility && <DocsPlusModal isOpen={isDocsPlusOpen} onClose={() => setIsDocsPlusOpen(false)} facility={modalFacility} />}
                {drawingViewerUrl && <PdfViewerModal url={drawingViewerUrl} onClose={() => setDrawingViewerUrl(null)} />}
            </div>
        </AppContext.Provider>
    );
}
