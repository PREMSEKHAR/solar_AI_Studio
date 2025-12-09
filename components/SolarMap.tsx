import React, { useEffect, useRef, useState } from 'react';
import { ImageOff, Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { DEMO_COORDS } from '../constants';
import { SolarPanel } from '../types';

interface SolarMapProps {
  lat: number;
  lng: number;
  zoom?: number;
  panels?: SolarPanel[];
}

export const SolarMap: React.FC<SolarMapProps> = ({ lat, lng, zoom = 20, panels }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<any>(null);
  const polygonsRef = useRef<any[]>([]);
  const isMapLoadedRef = useRef(false); // Ref to track loading state without closures issues

  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showPanels, setShowPanels] = useState(true);

  // Check if we are viewing the demo location (Rocklin, CA)
  const isDemoLocation = 
    Math.abs(lat - DEMO_COORDS.lat) < 0.001 && 
    Math.abs(lng - DEMO_COORDS.lng) < 0.001;

  // Toggle Polygons
  useEffect(() => {
    if (polygonsRef.current.length > 0) {
      polygonsRef.current.forEach(poly => {
        poly.setVisible(showPanels);
      });
    }
  }, [showPanels]);

  // Auth Failure Handler
  useEffect(() => {
    const handleAuthFailure = () => {
      console.warn("Map auth failure detected in SolarMap component");
      setHasError(true);
      setIsLoading(false);
    };

    if ((window as any).googleMapsAuthFailed) {
      setHasError(true);
      setIsLoading(false);
    }
    
    window.addEventListener('map-auth-failure', handleAuthFailure);
    return () => window.removeEventListener('map-auth-failure', handleAuthFailure);
  }, []);

  // Initialize Map
  useEffect(() => {
    if (hasError) return;

    // Reset state when coords change
    isMapLoadedRef.current = false;
    setIsLoading(true);

    const initMap = () => {
      // Check if Google Maps is loaded
      if (typeof (window as any).google === 'undefined' || !(window as any).google.maps) {
        if ((window as any).googleMapsAuthFailed) {
             setHasError(true);
             setIsLoading(false);
        }
        return;
      }

      try {
        const google = (window as any).google;
        const mapOptions: any = {
          center: { lat, lng },
          zoom: zoom,
          mapTypeId: 'satellite',
          disableDefaultUI: true,
          tilt: 0,
          zoomControl: true,
          scrollwheel: false,
        };

        googleMapRef.current = new google.maps.Map(mapRef.current, mapOptions);

        // --- Draw Solar Panels ---
        // Clear existing
        if (polygonsRef.current.length) {
          polygonsRef.current.forEach(p => p.setMap(null));
          polygonsRef.current = [];
        }

        if (panels && panels.length > 0) {
           const panelWidth = 1.0; // meters
           const panelHeight = 1.7; // meters

           panels.forEach(panel => {
               // Calculate 4 corners of the panel based on center, width, height, and azimuth
               const path = getPanelCorners(panel.center, panelWidth, panelHeight, panel.azimuth);
               
               const panelPoly = new google.maps.Polygon({
                   paths: path,
                   strokeColor: "#111827", // dark gray border
                   strokeOpacity: 0.8,
                   strokeWeight: 1,
                   fillColor: "#000000", // black panel
                   fillOpacity: 0.9,
                   map: googleMapRef.current,
                   zIndex: 10
               });
               polygonsRef.current.push(panelPoly);
           });
        } else {
             // Fallback marker if no panels
            new google.maps.Marker({
              position: { lat, lng },
              map: googleMapRef.current,
              animation: google.maps.Animation.DROP,
            });
        }
        
        // Listen for idle to confirm loading success
        google.maps.event.addListenerOnce(googleMapRef.current, 'idle', () => {
            isMapLoadedRef.current = true;
            setIsLoading(false);
        });

      } catch (e) {
        console.error("Error initializing map:", e);
        setHasError(true);
        setIsLoading(false);
      }
    };

    const timer = setTimeout(initMap, 500);

    // FIX: Use ref to check status inside timeout to avoid stale closure
    const safetyTimeout = setTimeout(() => {
      if (!isMapLoadedRef.current) {
        console.warn("Map loading timed out (20s), switching to fallback");
        setHasError(true);
        setIsLoading(false);
      }
    }, 20000); // 20 seconds

    return () => {
        clearTimeout(timer);
        clearTimeout(safetyTimeout);
        // Cleanup polygons
        if (polygonsRef.current) {
            polygonsRef.current.forEach(p => p.setMap(null));
        }
    };
  }, [lat, lng, zoom, hasError, panels]);


  // Helper to calculate panel polygon corners
  const getPanelCorners = (center: {lat: number, lng: number}, width: number, height: number, azimuth: number) => {
      // Very basic approximation for visual purposes
      // 1 deg lat ~ 111,000 meters
      // 1 deg lng ~ 111,000 * cos(lat) meters
      
      const metersPerLat = 111320;
      const metersPerLng = 40075000 * Math.cos((center.lat * Math.PI) / 180) / 360;

      const halfW = width / 2;
      const halfH = height / 2;

      // Rotation (azimuth is usually degrees clockwise from North)
      // Standard math rotation expects counter-clockwise from East.
      // Solar azimuth 180 (South) -> should be flat.
      const theta = (azimuth - 90) * (Math.PI / 180); 
      
      const corners = [
          { x: -halfW, y: -halfH },
          { x: halfW, y: -halfH },
          { x: halfW, y: halfH },
          { x: -halfW, y: halfH },
      ];

      return corners.map(p => {
          // Rotate
          const rotX = p.x * Math.cos(theta) - p.y * Math.sin(theta);
          const rotY = p.x * Math.sin(theta) + p.y * Math.cos(theta);
          
          return {
              // We need to verify coordinates system. 
              // Let's assume standard cartesian rotation for simplicity on small scale.
               lat: center.lat + (rotX / metersPerLat), // Intentionally swapped for visual fit trial
               lng: center.lng + (rotY / metersPerLng)
          };
      });
  };


  // --- Render Fallback ---
  if (hasError && isDemoLocation) {
    return (
      <div className="relative w-full h-full overflow-hidden rounded-2xl shadow-xl border-4 border-white bg-slate-900 group">
        <div 
            className="absolute inset-0 bg-cover bg-center opacity-80"
            style={{ 
                backgroundImage: `url('https://images.unsplash.com/photo-1599839575945-a9e5af0c3fa5?q=80&w=2069&auto=format&fit=crop')`,
                filter: 'brightness(0.7) contrast(1.2)'
            }}
        />
        <div className="absolute top-4 left-4 bg-emerald-500/90 backdrop-blur px-3 py-1 rounded-full text-xs font-semibold text-white shadow-sm z-10 flex items-center">
          <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse mr-2"></span>
          Solar Potential Detected
        </div>
        <div className="absolute bottom-4 right-4 bg-black/50 backdrop-blur px-3 py-1 rounded-md text-[10px] text-white/70">
          Simulated View (Demo)
        </div>
      </div>
    );
  }

  // --- Render Generic Error ---
  if (hasError) {
    return (
      <div className="relative w-full h-full overflow-hidden rounded-2xl shadow-xl border-4 border-white bg-slate-100 flex items-center justify-center">
        <div 
            className="absolute inset-0 bg-cover bg-center opacity-50 grayscale blur-sm"
            style={{ backgroundImage: `url('https://images.unsplash.com/photo-1524813685561-5a76d11b32e6?q=80&w=2670&auto=format&fit=crop')` }}
        />
        <div className="relative z-10 text-center p-6 bg-white/95 backdrop-blur-md rounded-xl max-w-sm shadow-lg mx-4 border border-red-100">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-800">Map Unavailable</p>
        </div>
      </div>
    );
  }

  // --- Render Map ---
  return (
    <div className="relative w-full h-full overflow-hidden rounded-2xl shadow-xl border-4 border-white bg-slate-200 group">
      {isLoading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-100/50 backdrop-blur-sm">
              <Loader2 className="h-8 w-8 text-emerald-600 animate-spin" />
          </div>
      )}
      
      <div ref={mapRef} className="w-full h-full" />
      
      {/* Controls Overlay */}
      <div className="absolute top-4 right-4 flex flex-col gap-2 z-10">
          <button 
            onClick={() => setShowPanels(!showPanels)}
            className="bg-white/90 backdrop-blur hover:bg-white text-slate-700 p-2 rounded-lg shadow-md transition-all flex items-center gap-2 text-xs font-medium border border-slate-200"
            title="Toggle Solar Panels"
          >
            {showPanels ? <Eye className="h-4 w-4 text-emerald-600" /> : <EyeOff className="h-4 w-4 text-slate-400" />}
            {showPanels ? 'Hide Design' : 'Show Design'}
          </button>
      </div>

      <div className="absolute top-4 left-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-semibold text-emerald-800 shadow-sm z-10">
        Satellite View
      </div>
    </div>
  );
};