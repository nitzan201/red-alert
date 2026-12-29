export const viewerPram = {
  baseLayerPicker: false,
  requestRenderMode: true,
  animation: false, // Disables the animation widget
  fullscreenButton: false, // Disables the fullscreen button
  vrButton: false, // Disables the VR button
  geocoder: false, // Disables the geocoder search bar
  homeButton: false, // Disables the home button
  infoBox: false, // Disables the info box
  sceneModePicker: false, // Disables the scene mode picker
  selectionIndicator: false, // Disables the selection indicator
  timeline: false, // Disables the timeline
  navigationHelpButton: false, // Disables the navigation help button
};

/** A part of the map that failed while the viewer itself stays up. */
export type MapFailure = "token" | "imagery" | "terrain";

export const MAP_FAILURE_MESSAGES: Record<MapFailure, string> = {
  token: "Cesium rejected the token",
  imagery: "Map imagery failed to load",
  terrain: "Map terrain failed to load",
};

export const TOKEN_MISSING_MESSAGE = "Cesium token missing";
export const VIEWER_FAILED_MESSAGE = "Map viewer failed to start";
