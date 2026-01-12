'use server';

import { ASSET_PLUS_CONFIG } from '@/lib/asset-plus-config';
import { randomUUID } from 'crypto';

let tokenCache = {
    accessToken: '',
    expiresAt: 0
};

const getAssetPlusConfig = (): typeof ASSET_PLUS_CONFIG => {
    if (typeof window !== 'undefined') {
        const storedConfig = localStorage.getItem('assetPlusConfig');
        if (storedConfig) {
            try {
                const parsed = JSON.parse(storedConfig);
                return { ...ASSET_PLUS_CONFIG, ...parsed };
            } catch (e) {
                console.error("Failed to parse assetPlusConfig from localStorage", e);
            }
        }
    }
    return ASSET_PLUS_CONFIG;
}


/**
 * Fetches a fresh authentication token from Asset+ if the cached one is expired.
 * This function is not exposed to the client.
 */
const getAuthToken = async (): Promise<string> => {
    if (tokenCache.accessToken && Date.now() < tokenCache.expiresAt) {
        return tokenCache.accessToken;
    }
    
    const config = getAssetPlusConfig();

    if (!config.tokenUrl || !config.clientId || !config.username || !config.password) {
        throw new Error("Asset+ configuration is incomplete. Please check API settings.");
    }

    const params = new URLSearchParams();
    params.append('grant_type', 'password');
    params.append('client_id', config.clientId);
    params.append('username', config.username);
    params.append('password', config.password);

    const response = await fetch(config.tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params,
        cache: 'no-store'
    });

    if (!response.ok) {
        const errorBody = await response.text();
        console.error("Asset+ Token Renewal failed:", errorBody);
        throw new Error(`Could not renew token: ${response.status}`);
    }

    const data = await response.json();
    tokenCache = {
        accessToken: data.access_token,
        expiresAt: Date.now() + (data.expires_in - 60) * 1000 // Refresh 1 minute before expiry
    };

    return tokenCache.accessToken;
};


/**
 * Fetches asset data from the AssetPlus API based on a filter.
 * @param filter - The filter to apply to the data fetch.
 * @returns The consolidated data returned from the API.
 */
export async function fetchAssetPlusData(filter: any[]): Promise<any[]> {
    const token = await getAuthToken();
    const config = getAssetPlusConfig();

    if (!config.apiUrl || !config.subscriptionKey) {
        throw new Error("Asset+ API URL or Subscription Key is not configured.");
    }

    const payload = { 
        outputType: "consolidated", 
        apiKey: config.subscriptionKey,
        filter: filter 
    };

    const apiUrl = `${config.apiUrl.replace(/\/+$/, '')}/PublishDataServiceGetMerged`;
    console.log("Fetching from Asset+ with payload:", JSON.stringify(payload));

    const response = await fetch(apiUrl, { 
        method: 'POST', 
        headers: { 
            'Authorization': `Bearer ${token}`, 
            'Content-Type': 'application/json',
            'Ocp-Apim-Subscription-Key': config.subscriptionKey 
        }, 
        body: JSON.stringify(payload),
        cache: 'no-store'
    });

    if (!response.ok) {
        const errorBody = await response.text();
        console.error("Asset+ API Error:", errorBody);
        throw new Error(`API Error: ${response.status} - ${errorBody}`);
    }

    const result = await response.json();
    return result.data || [];
}

/**
 * Fetches the 3D models associated with a given facility fmGuid.
 * This is a two-step process:
 * 1. Fetch the object itself to find its buildingFmGuid.
 * 2. Fetch all CAD-Models for that buildingFmGuid.
 * @param fmGuid - The fmGuid of the facility (can be a building, storey, space, etc.).
 * @returns A list of models with their ID and source URL.
 */
export async function getAssetPlusModels(fmGuid: string): Promise<{ id: string, src: string }[]> {
    // Step 1: Fetch the object to get its buildingFmGuid
    const objectData = await fetchAssetPlusData([["fmGuid", "=", fmGuid]]);

    if (!objectData || objectData.length === 0) {
        throw new Error(`Could not find object with fmGuid: ${fmGuid}`);
    }
    
    const buildingFmGuid = objectData[0].buildingFmGuid || fmGuid; // Use own fmGuid if it's the building
    console.log(`[getAssetPlusModels] Found buildingFmGuid: ${buildingFmGuid} for object ${fmGuid}`);
    
    // Step 2: Fetch all CAD-Models for that building
    const modelFilter = [
        ["buildingFmGuid", "=", buildingFmGuid],
        "and",
        ["category", "=", "CAD-Model"]
    ];
    
    const results = await fetchAssetPlusData(modelFilter);

    if (!results || results.length === 0) {
        return [];
    }

    // Transform the result into the format expected by the viewer
    return results.map(model => ({
        id: model.commonName || model.fmGuid, // Use commonName as ID, fallback to fmGuid
        src: model.onlinePath, // Assuming 'onlinePath' holds the URL to the .xkt file
    })).filter(model => model.src); // Filter out any models that don't have a source URL
}


/**
 * Updates an object in Asset+
 * @param data - The data object to update. Must contain an fmGuid.
 * @returns The result from the API.
 */
export async function updateAssetPlus(data: any): Promise<any> {
    if (!data.fmGuid) {
        throw new Error("fmGuid is required to update an object in Asset+.");
    }

    const config = getAssetPlusConfig();
    if (!config.apiUrl || !config.subscriptionKey) {
        throw new Error("Asset+ API URL or Subscription Key is not configured.");
    }
    
    const accessToken = await getAuthToken();

    const updateResponse = await fetch(`${config.apiUrl}/EditObject?hasFileUpload=false`, {
        method: 'PUT',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'Ocp-Apim-Subscription-Key': config.subscriptionKey
        },
        body: JSON.stringify(data),
        cache: 'no-store'
    });

    if (!updateResponse.ok) {
        const errorBody = await updateResponse.text();
        console.error("Asset+ Data Update failed:", errorBody);
        throw new Error(`Data update failed: ${updateResponse.status} - ${errorBody}`);
    }

    return await updateResponse.json();
}

/**
 * Creates a new object in Asset+.
 * @param data - The data for the new object.
 * @returns The created object from the API.
 */
export async function createAssetPlusObject(data: any): Promise<any> {
    if (!data.designation || !data.commonName || !data.category || !data.type) {
        throw new Error("Missing mandatory fields for creating an asset.");
    }

    const config = getAssetPlusConfig();
    if (!config.apiUrl || !config.subscriptionKey) {
        throw new Error("Asset+ API URL or Subscription Key is not configured.");
    }

    const accessToken = await getAuthToken();

    const parentFmGuids = [data.buildingFmGuid, data.levelFmGuid, data.inRoomFmGuid].filter(Boolean);

    const payload = {
        bimObject: {
            fmGuid: randomUUID(),
            designation: data.designation,
            commonName: data.commonName,
            category: data.category,
            type: data.type,
            externalType: `${data.category}.${data.type}`,
            objectType: data.objectType,
            existsInModel: data.existsInModel,
        },
        parentFmGuids: parentFmGuids
    };

    const createResponse = await fetch(`${config.apiUrl}/AddObject`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'Ocp-Apim-Subscription-Key': config.subscriptionKey
        },
        body: JSON.stringify(payload),
        cache: 'no-store'
    });

    if (!createResponse.ok) {
        const errorBody = await createResponse.text();
        console.error("Asset+ Object Creation failed:", errorBody);
        throw new Error(`Object creation failed: ${createResponse.status} - ${errorBody}`);
    }

    return await createResponse.json();
}

/**
 * Returns a valid JWT for the Asset+ API.
 * This function IS exposed to the client to be used by the Asset+ viewer.
 */
export async function getAssetPlusToken(): Promise<string> {
    return getAuthToken();
}
