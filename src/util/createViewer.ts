import { type RefObject } from "react";
import {
  DataSourceDisplay,
  Event,
  ImageryLayer,
  Ion,
  IonImageryProvider,
  Terrain,
  Viewer,
  type JulianDate,
  type Scene,
} from "cesium";
import "@cesium/engine/Source/Widget/CesiumWidget.css";
import { wgs84ToCartesian3 } from "@/util/convertTool";
import { ISRAEL_COORDINATE } from "@/const/const";
import {
  TOKEN_MISSING_MESSAGE,
  VIEWER_FAILED_MESSAGE,
  viewerPram,
  type MapFailure,
} from "@/const/viewerConst";

// `_scene` is private in Cesium, so it is missing from the public typings.
type DataSourceDisplayWithScene = DataSourceDisplay & { _scene: Scene };

const originalUpdate = DataSourceDisplay.prototype.update;
let prevResult = false;

// The patch returns nothing, unlike the original; the cast keeps it that way.
DataSourceDisplay.prototype.update = function(this: DataSourceDisplayWithScene, time: JulianDate) {
  const result = originalUpdate.call(this, time);
  if (!prevResult && result) {
    this._scene.requestRender();
  }
  prevResult = result;
} as (time: JulianDate) => void as typeof originalUpdate;

/**
 * Cesium reports a rejected token as a request error with status 401, either
 * directly, wrapped in a tile error, or (terrain tiles) only inside its message.
 */
const isTokenRejected = (error: unknown) => {
  const details = (error ?? {}) as {
    statusCode?: number;
    message?: string;
    error?: { statusCode?: number };
  };
  return (
    details.statusCode === 401 ||
    details.error?.statusCode === 401 ||
    !!details.message?.includes("Status Code: 401")
  );
};

/**
 * Creates the viewer inside the given container.
 *
 * Throws, with a message meant for the user, if no viewer can be created.
 * Imagery and terrain load in the background; their failures are passed to
 * `onFailure`, possibly many times.
 */
export const createViewer = async (
  viewerContainer: RefObject<HTMLDivElement | null>,
  viewerRef: RefObject<Viewer | null>,
  onFailure: (failure: MapFailure) => void
) => {
  if (!viewerContainer.current || viewerRef.current) return;

  const token = import.meta.env.VITE_CESIUM_ACCESS_TOKEN?.trim();
  if (!token) throw new Error(TOKEN_MISSING_MESSAGE);
  // Must be set before any Ion object is created: each one reads it right away.
  Ion.defaultAccessToken = token;

  const terrain = Terrain.fromWorldTerrain();
  const baseLayer = ImageryLayer.fromProviderAsync(
    IonImageryProvider.fromAssetId(4)
  );

  const reportFailure = (part: "imagery" | "terrain", error: unknown) =>
    onFailure(isTokenRejected(error) ? "token" : part);

  // The first event covers creating the provider, the second its tile requests.
  terrain.errorEvent.addEventListener((error) =>
    reportFailure("terrain", error)
  );
  terrain.readyEvent.addEventListener((provider) => {
    provider.errorEvent.addEventListener((error: unknown) =>
      reportFailure("terrain", error)
    );
  });
  let viewer: Viewer | undefined;

  // ImageryLayer has errorEvent, but Cesium's typings leave it out.
  (baseLayer as ImageryLayer & { errorEvent: Event }).errorEvent.addEventListener(
    (error: unknown) => {
      reportFailure("imagery", error);
      // A layer that never becomes ready stops every globe tile from being
      // drawn, so remove it to keep the globe and terrain visible.
      if (viewer && !viewer.isDestroyed()) {
        viewer.imageryLayers.remove(baseLayer);
        viewer.scene.requestRender();
      }
    }
  );
  baseLayer.readyEvent.addEventListener((provider) => {
    provider.errorEvent.addEventListener((error: unknown) =>
      reportFailure("imagery", error)
    );
  });

  try {
    viewer = new Viewer(viewerContainer.current, {
      baseLayer: baseLayer,
      terrain: terrain,
      ...viewerPram,
    });
  } catch (error) {
    console.error(error);
    // Drop the partial DOM and error panel Cesium leaves behind.
    viewerContainer.current.replaceChildren();
    // The first sentence of Cesium's message names the cause (e.g. no WebGL).
    const cause = error instanceof Error ? error.message.split(/\.\s/)[0] : "";
    throw new Error(
      cause ? `${VIEWER_FAILED_MESSAGE}: ${cause}` : VIEWER_FAILED_MESSAGE
    );
  }

  viewer.camera.flyTo({
    destination: wgs84ToCartesian3(
      ISRAEL_COORDINATE[0],
      ISRAEL_COORDINATE[1],
      500000
    ),
  });
  viewerRef.current = viewer;
};
