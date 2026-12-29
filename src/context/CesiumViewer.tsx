import { createViewer } from "@/util/createViewer";
import type { Viewer } from "cesium";
import { useRef, useState, useEffect } from "react";
import { CesiumViewerContext } from "./context";
import {
  MAP_FAILURE_MESSAGES,
  VIEWER_FAILED_MESSAGE,
  type MapFailure,
} from "@/const/viewerConst";

// Define the props for the CesiumViewerProvider
interface CesiumViewerProviderProps {
  children: React.ReactNode;
}

/**
 * Provides the Cesium viewer references (DOM ref and Cesium Viewer instance ref)
 * to its children via Context.
 *
 * It initializes and cleans up the Cesium Viewer, and tells the user when the
 * map could not load. Children are rendered even if there is no viewer.
 */
export const CesiumViewerProvider: React.FC<CesiumViewerProviderProps> = ({
  children,
}) => {
  // useRef for the DOM element where the Cesium viewer will be mounted
  const viewerRef = useRef<HTMLDivElement | null>(null);
  // useRef for the Cesium Viewer instance
  const viewerInstance = useRef<Viewer | null>(null);

  // State to indicate that the creation attempt has finished, successfully or not
  const [isViewerSettled, setIsViewerSettled] = useState(false);
  // Set when no viewer could be created
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Parts of the map that failed to load while the viewer stays up
  const [failures, setFailures] = useState<MapFailure[]>([]);

  useEffect(() => {
    let isDisposed = false;

    // Tile errors repeat, so each kind of failure is kept only once
    const addFailure = (failure: MapFailure) => {
      if (isDisposed) return;
      setFailures((prev) =>
        prev.includes(failure) ? prev : [...prev, failure]
      );
    };

    createViewer(viewerRef, viewerInstance, addFailure)
      .catch((error: unknown) => {
        if (isDisposed) return;
        setErrorMessage(
          error instanceof Error ? error.message : VIEWER_FAILED_MESSAGE
        );
      })
      .finally(() => {
        if (!isDisposed) setIsViewerSettled(true);
      });

    // Cleanup function: destroy the Cesium Viewer when the component unmounts
    return () => {
      isDisposed = true;
      if (viewerInstance.current) {
        viewerInstance.current.destroy();
        viewerInstance.current = null;
      }
      setIsViewerSettled(false);
      setErrorMessage(null);
      setFailures([]);
    };
  }, []);

  const contextValue = { viewerRef, viewerInstance };

  // A rejected token fails imagery and terrain too, so it is the only one shown
  const warnings = failures.includes("token") ? ["token" as const] : failures;

  return (
    <CesiumViewerContext.Provider value={contextValue}>
      <div className="relative h-screen w-full">
        {/* Owned by Cesium: React must not render anything inside it */}
        <div ref={viewerRef} className="h-full w-full" />

        {errorMessage ? (
          <div
            role="alert"
            className="absolute inset-0 flex items-end justify-center bg-gray-900 pb-12 text-white text-lg"
          >
            {errorMessage}
          </div>
        ) : (
          warnings.length > 0 && (
            // Sits above the Cesium credits and below the alert panels
            <div
              role="alert"
              className="absolute bottom-12 left-1/2 -translate-x-1/2 w-max max-w-[90%] rounded-xl bg-red-700 px-4 py-2 text-center text-white shadow-lg"
            >
              {warnings.map((failure) => (
                <p key={failure}>{MAP_FAILURE_MESSAGES[failure]}</p>
              ))}
            </div>
          )
        )}

        {isViewerSettled ? (
          children
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900 text-white">
            Loading Cesium Viewer...
          </div>
        )}
      </div>
    </CesiumViewerContext.Provider>
  );
};
