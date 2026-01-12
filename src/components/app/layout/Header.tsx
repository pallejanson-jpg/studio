'use client';

import React, { useState, useRef, useEffect, useContext } from 'react';
import { 
    Search, Home, LayoutGrid, Globe, Network, User as UserIcon, 
    Settings, KeyRound, Map as MapIcon, UserCog, Sun, Moon, LogOut, LogIn, Menu as MenuIcon, Cuboid, HelpCircle, Loader2
} from 'lucide-react';
import { AppButton } from '@/components/app/common/AppButton';
import { useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { signOut, getAuth } from 'firebase/auth';
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { THEMES } from '@/lib/constants';
import { AppContext } from '@/context/AppContext';

interface HeaderProps {
    activeApp: string;
    viewMode: string;
    allData: any[];
    facilities: any[];
    setActiveApp: (app: string) => void;
    setViewMode: (mode: string) => void;
    setTheme: (theme: string) => void;
    setApiConfigOpen: (open: boolean) => void;
    setMapConfigOpen: (open: boolean) => void;
    setConfigOpen: (open: boolean) => void;
    setSelectedFacility: (facility: any) => void;
    setEditingObject: (object: any) => void;
    isLoading?: boolean;
    onToggleMobileMenu: () => void;
}

const Header: React.FC<HeaderProps> = ({
    activeApp,
    viewMode,
    allData,
    facilities,
    setActiveApp,
    setViewMode,
    setTheme,
    setApiConfigOpen,
    setMapConfigOpen,
    setConfigOpen,
    setSelectedFacility,
    setEditingObject,
    isLoading = false,
    onToggleMobileMenu,
}) => {
    const { theme } = useContext(AppContext);
    const { user } = useUser();
    const router = useRouter();
    const { toast } = useToast();
    const [globalSearch, setGlobalSearch] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [isSearchFocused, setIsSearchFocused] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const searchRef = useRef<HTMLDivElement>(null);
    const userMenuRef = useRef<HTMLDivElement>(null);
    const t = THEMES[theme];
    const isLight = theme === 'light';

    const handleMenuClick = (app: string, mode?: string) => {
        setSelectedFacility(null);
        setActiveApp(app);
        if (mode) {
            setViewMode(mode);
        }
    };
    
    const handleAssetPlusViewerClick = () => {
        // Hardcoded FMGUID for the yellow button
        const hardcodedFacility = { fmGuid: 'a8fe5835-e293-4ba3-92c6-c7e36f675f23' };
        setSelectedFacility(hardcodedFacility);
        setActiveApp('assetplus_viewer');
    };
    
    const handleThatOpenViewerClick = () => {
        setActiveApp('thatopen_viewer');
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setIsSearchFocused(false);
            }
             if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
                setUserMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleGlobalSearchChange = (term: string) => {
        setGlobalSearch(term);
        if (term.length > 1) {
            const lowerTerm = term.toLowerCase();
            const structuralCategories = ["Building", "Building Storey", "Space"];
            const results = allData.filter(item => {
                // Ignore structural items in search to only find assets
                if (structuralCategories.includes(item.category)) {
                    return false;
                }
                return (item.commonName || '').toLowerCase().includes(lowerTerm) ||
                       (item.designation || '').toLowerCase().includes(lowerTerm) ||
                       (item.category || '').toLowerCase().includes(lowerTerm) ||
                       (item.name || '').toLowerCase().includes(lowerTerm)
            });
            setSearchResults(results.slice(0, 15));
        } else {
            setSearchResults([]);
        }
    };
    
    const handleSearchResultClick = (item: any) => {
        setGlobalSearch('');
        setSearchResults([]);
        setIsSearchFocused(false);

        // A 'facility' is a building or a storey we want to show a landing page for.
        if (item.category === 'Building' || item.category === 'Building Storey' || item.category === 'Space') {
            setSelectedFacility(item);
        } else {
            // For any other object type (Door, Asset), open the generic object editor.
            setEditingObject(item);
        }
    };

    const handleLogin = () => {
        router.push('/login');
        setUserMenuOpen(false);
    };

    const handleLogout = async () => {
        try {
            await signOut(getAuth());
            setUserMenuOpen(false);
            router.push('/login');
        } catch (error) {
             console.error("Logout failed:", error);
             toast({
                variant: 'destructive',
                title: 'Logout Failed',
                description: 'Could not log out.'
            });
        }
    };
    
    const buildItemPath = (item: any) => {
        if (!allData || allData.length === 0) return item.category || 'No category';

        const pathParts: string[] = [];

        if (item.category === 'Space' || item.category === 'Door' || item.objectType === 4 || item.category) {
            const building = allData.find(b => b.fmGuid === item.buildingFmGuid && b.category === 'Building');
            const storey = allData.find(s => s.fmGuid === item.levelFmGuid && s.category === 'Building Storey');
            const space = (item.category === 'Door' || item.objectType === 4 || item.category) ? allData.find(sp => sp.fmGuid === item.inRoomFmGuid && sp.category === 'Space') : null;

            if (building) pathParts.push(building.commonName || building.name);
            if (storey) pathParts.push(storey.commonName || storey.name);
            if (space) pathParts.push(space.commonName || space.name);
        } else if (item.category === 'Building Storey') {
             const building = allData.find(b => b.fmGuid === item.buildingFmGuid && b.category === 'Building');
             if (building) pathParts.push(building.commonName || building.name);
        }
        
        // Add the item's own category if the path is empty
        if (pathParts.length === 0) {
            return item.category || 'No category';
        }

        return pathParts.join(' / ');
    };


    return (
        <>
            <header className={`h-16 border-b ${t.border} flex items-center px-2 sm:px-4 justify-between ${t.bgSec} z-30 shrink-0 sticky top-0`}>
                <div className="flex items-center gap-1 sm:gap-2">
                     <AppButton onClick={onToggleMobileMenu} variant="ghost" className="md:hidden h-10 w-10"> <MenuIcon size={20} /> </AppButton>
                     <div className={`hidden md:flex ${t.card} border ${t.border} rounded-lg p-0.5 gap-0.5`}>
                        <AppButton title="Portfolio" onClick={() => handleMenuClick('portfolio', 'grid')} variant={(activeApp === 'portfolio' && viewMode === 'grid') ? 'primary' : 'ghost'} className="h-8 w-8 p-0"><LayoutGrid size={16} className="text-green-500"/></AppButton>
                        <AppButton title="Map" onClick={() => handleMenuClick('portfolio', 'map')} variant={(activeApp === 'portfolio' && viewMode === 'map') ? 'primary' : 'ghost'} className="h-8 w-8 p-0"><Globe size={16} className="text-cyan-500"/></AppButton>
                        <AppButton title="Navigator" onClick={() => handleMenuClick('navigation')} variant={activeApp === 'navigation' ? 'primary' : 'ghost'} className="h-8 w-8 p-0"><Network size={16} className="text-blue-500"/></AppButton>
                        
                        <div className="border-l border-zinc-700 mx-1"></div>
                        <AppButton title="Asset+ Viewer" onClick={handleAssetPlusViewerClick} variant={activeApp === 'assetplus_viewer' ? 'primary' : 'ghost'} className="h-8 w-8 p-0 text-yellow-500 hover:bg-yellow-500/10 hover:text-yellow-500"><Cuboid size={16}/></AppButton>
                        <AppButton title="3D-That Open" onClick={handleThatOpenViewerClick} variant={activeApp === 'thatopen_viewer' ? 'primary' : 'ghost'} className="h-8 w-8 p-0 text-green-500 hover:bg-green-500/10 hover:text-green-500"><Cuboid size={16}/></AppButton>
                    </div>
                </div>

                <div ref={searchRef} className="flex-1 flex justify-center items-center px-1 sm:px-4">
                   <div className="relative w-full max-w-md">
                       <input
                           type="text"
                           placeholder="Sök byggnad, våning, rum, asset..."
                           value={globalSearch}
                           onChange={(e) => handleGlobalSearchChange(e.target.value)}
                           onFocus={() => setIsSearchFocused(true)}
                           className={`${t.input} border ${t.border} rounded-lg w-full pl-10 pr-4 py-2 text-sm focus:border-blue-500/50 outline-none focus:ring-1 focus:ring-blue-500/50`}
                       />
                       <Search size={18} className={`${t.textSec} absolute left-3 top-1/2 -translate-y-1/2`} />
                       
                        {isSearchFocused && searchResults.length > 0 && (
                            <div className={`absolute top-full mt-2 w-full ${t.card} border ${t.border} rounded-lg shadow-2xl overflow-hidden z-50`}>
                                <ul className="max-h-80 overflow-y-auto">
                                    {searchResults.map((item, index) => (
                                        <li 
                                            key={item.fmGuid || index} 
                                            className={`flex justify-between items-center px-4 py-3 ${t.hover} cursor-pointer border-b ${t.border} last:border-b-0`}
                                            onClick={() => handleSearchResultClick(item)}
                                        >
                                            <div className="flex-1 min-w-0">
                                                <p className={`font-medium text-sm ${t.text} truncate`}>{item.commonName || item.name}</p>
                                                <p className={`text-xs ${t.textSec} truncate`}>{buildItemPath(item)}</p>
                                            </div>
                                            <span className={`ml-4 text-xs font-mono px-2 py-1 rounded-full ${isLight ? 'bg-zinc-200' : 'bg-zinc-700'} ${t.textSec} shrink-0`}>
                                                {item.category}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                   </div>
                    {isLoading && (
                        <div className="ml-4">
                            <Loader2 className="animate-spin text-blue-500" size={20} />
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-1 sm:gap-2">
                    <AppButton onClick={() => setTheme(isLight ? 'dark' : 'light')} variant="ghost" title={`Switch to ${isLight ? 'dark' : 'light'} mode`} className="h-10 w-10">
                        {isLight ? <Moon size={20}/> : <Sun size={20} />}
                    </AppButton>
                    <div ref={userMenuRef} className="relative">
                         <AppButton onClick={() => setUserMenuOpen(prev => !prev)} variant="ghost" className="h-10 w-10">
                            {user && user.photoURL ? (
                                <Avatar className="h-8 w-8">
                                    <AvatarImage src={user.photoURL} alt={user.displayName || 'User'} />
                                    <AvatarFallback>{user.displayName?.charAt(0) || 'U'}</AvatarFallback>
                                </Avatar>
                            ) : (
                                <UserIcon size={20} />
                            )}
                        </AppButton>
                        {userMenuOpen && (
                            <div className={`absolute top-full right-0 mt-2 w-64 ${t.card} border ${t.border} rounded-lg shadow-2xl z-50`}>
                                {user ? (
                                    <>
                                        <div className="p-4 border-b border-zinc-700">
                                            <p className="font-bold text-sm truncate">{user.displayName || (user.isAnonymous ? 'Anonymous User' : 'User')}</p>
                                            <p className="text-xs text-zinc-400 truncate">{user.email || user.uid}</p>
                                        </div>
                                        <div className="p-2">
                                            <button onClick={() => { setConfigOpen(true); setUserMenuOpen(false); }} className={`w-full text-left flex items-center gap-2 text-sm p-2 rounded ${t.hover}`}>
                                                <Settings size={16}/> App Config
                                            </button>
                                            <button onClick={() => { setApiConfigOpen(true); setUserMenuOpen(false); }} className={`w-full text-left flex items-center gap-2 text-sm p-2 rounded ${t.hover}`}>
                                                <KeyRound size={16}/> API Keys
                                            </button>
                                             <button onClick={() => { setMapConfigOpen(true); setUserMenuOpen(false); }} className={`w-full text-left flex items-center gap-2 text-sm p-2 rounded ${t.hover}`}>
                                                <MapIcon size={16}/> Map Config
                                            </button>
                                            <button onClick={() => { setUserMenuOpen(false); }} className={`w-full text-left flex items-center gap-2 text-sm p-2 rounded ${t.hover}`}>
                                                <UserCog size={16}/> My Profile
                                            </button>
                                        </div>
                                        <div className="p-2 border-t border-zinc-700">
                                            <button onClick={handleLogout} className={`w-full text-left flex items-center gap-2 text-sm p-2 rounded ${t.hover} text-red-500`}>
                                                <LogOut size={16}/> Log Out
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                     <div className="p-2">
                                        <button onClick={handleLogin} className={`w-full text-left flex items-center gap-2 text-sm p-2 rounded ${t.hover}`}>
                                            <LogIn size={16}/> Log In
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </header>
        </>
    );
};

export default Header;
