import { Capacitor, registerPlugin } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";

const AppSettings = registerPlugin("AppSettings");

export const LOCATION_ERROR_CODES = {
  PERMISSION_DENIED: "PERMISSION_DENIED",
  PERMISSION_PERMANENTLY_DENIED: "PERMISSION_PERMANENTLY_DENIED",
  GPS_DISABLED: "GPS_DISABLED",
  TIMEOUT: "TIMEOUT",
  POSITION_UNAVAILABLE: "POSITION_UNAVAILABLE",
  INSECURE_CONTEXT: "INSECURE_CONTEXT",
  UNSUPPORTED: "UNSUPPORTED",
  UNKNOWN: "UNKNOWN",
};

export const LOCATION_PERMISSION_EXPLANATION =
  "Shubh Value Cart wants to access your location to find nearby stores, check delivery availability, and provide accurate location-based services.";

export class LocationServiceError extends Error {
  constructor(code, message, options = {}) {
    super(message);
    this.name = "LocationServiceError";
    this.code = code;
    this.canOpenSettings = Boolean(options.canOpenSettings);
    this.canOpenLocationSettings = Boolean(options.canOpenLocationSettings);
  }
}

export function isNativePlatform() {
  try {
    return typeof window !== "undefined" && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isNativeAndroid() {
  try {
    return isNativePlatform() && Capacitor.getPlatform() === "android";
  } catch {
    return false;
  }
}

export function isNativeGeolocationAvailable() {
  try {
    return isNativePlatform() && Capacitor.isPluginAvailable("Geolocation");
  } catch {
    return false;
  }
}

export function isAppSettingsAvailable() {
  try {
    return isNativeAndroid() && Capacitor.isPluginAvailable("AppSettings");
  } catch {
    return false;
  }
}

function getPluginErrorCode(error) {
  return String(error?.code || "");
}

function getPluginErrorMessage(error) {
  return String(error?.message || "").toLowerCase();
}

function isGpsDisabledError(error) {
  const code = getPluginErrorCode(error);
  const message = getPluginErrorMessage(error);
  return (
    code === "OS-PLUG-GLOC-0007" ||
    code === "OS-PLUG-GLOC-0009" ||
    code === "OS-PLUG-GLOC-0016" ||
    code === "OS-PLUG-GLOC-0017" ||
    message.includes("location services are not enabled") ||
    message.includes("request to enable location was denied") ||
    message.includes("both network and location turned off")
  );
}

function mapNativeError(error, permissionStatusAfterFailure = null) {
  if (error instanceof LocationServiceError) {
    return error;
  }

  const code = getPluginErrorCode(error);
  const message = getPluginErrorMessage(error);

  if (isGpsDisabledError(error)) {
    return new LocationServiceError(
      LOCATION_ERROR_CODES.GPS_DISABLED,
      "Device location (GPS) is turned off. Please enable location services on your phone and try again.",
      { canOpenLocationSettings: isAppSettingsAvailable() }
    );
  }

  if (code === "OS-PLUG-GLOC-0003" || message.includes("permission")) {
    const permanentlyDenied =
      permissionStatusAfterFailure?.location === "denied" &&
      permissionStatusAfterFailure?.coarseLocation === "denied";

    if (permanentlyDenied) {
      return new LocationServiceError(
        LOCATION_ERROR_CODES.PERMISSION_PERMANENTLY_DENIED,
        "Location permission is permanently denied. Open Android Settings to allow location access for Shubh Value Cart.",
        { canOpenSettings: isAppSettingsAvailable() }
      );
    }

    return new LocationServiceError(
      LOCATION_ERROR_CODES.PERMISSION_DENIED,
      "Location permission was denied. Please allow location access to detect your delivery location, or search manually."
    );
  }

  if (code === "OS-PLUG-GLOC-0010" || message.includes("timeout")) {
    return new LocationServiceError(
      LOCATION_ERROR_CODES.TIMEOUT,
      "The location request timed out. Move to an open area or try again."
    );
  }

  return new LocationServiceError(
    LOCATION_ERROR_CODES.POSITION_UNAVAILABLE,
    "Unable to determine your current location. Check that GPS is enabled and try again, or search manually.",
    { canOpenLocationSettings: isAppSettingsAvailable() }
  );
}

function mapWebError(error) {
  if (error instanceof LocationServiceError) {
    return error;
  }

  switch (error?.code) {
    case 1:
      return new LocationServiceError(
        LOCATION_ERROR_CODES.PERMISSION_DENIED,
        "Location access is blocked. Allow location in your browser settings, or search for your address."
      );
    case 2:
      return new LocationServiceError(
        LOCATION_ERROR_CODES.POSITION_UNAVAILABLE,
        "Your device couldn't determine your location. Check that location services are on, or search for your address."
      );
    case 3:
      return new LocationServiceError(
        LOCATION_ERROR_CODES.TIMEOUT,
        "The location request timed out. Try again or search for your address."
      );
    default:
      return new LocationServiceError(
        LOCATION_ERROR_CODES.UNKNOWN,
        "Unable to get your location. Try again or search for your address."
      );
  }
}

function normalizePermissionStatus(status) {
  const fine = status?.location || "prompt";
  const coarse = status?.coarseLocation || fine;

  if (fine === "granted") {
    return {
      state: "granted",
      precision: "precise",
      gpsEnabled: true,
      raw: status,
    };
  }

  if (coarse === "granted") {
    return {
      state: "approximate",
      precision: "approximate",
      gpsEnabled: true,
      raw: status,
    };
  }

  if (fine === "prompt-with-rationale" || coarse === "prompt-with-rationale") {
    return {
      state: "prompt-with-rationale",
      precision: null,
      gpsEnabled: true,
      raw: status,
    };
  }

  if (fine === "denied" && coarse === "denied") {
    return {
      state: "denied",
      precision: null,
      gpsEnabled: true,
      raw: status,
    };
  }

  return {
    state: "prompt",
    precision: null,
    gpsEnabled: true,
    raw: status,
  };
}

export async function checkLocationPermission() {
  if (typeof window === "undefined") {
    return { state: "unsupported", precision: null, gpsEnabled: false, raw: null };
  }

  if (isNativeGeolocationAvailable()) {
    try {
      const status = await Geolocation.checkPermissions();
      return normalizePermissionStatus(status);
    } catch (error) {
      if (isGpsDisabledError(error)) {
        return {
          state: "gps-disabled",
          precision: null,
          gpsEnabled: false,
          raw: null,
        };
      }
      return { state: "prompt", precision: null, gpsEnabled: true, raw: null };
    }
  }

  if (!window.isSecureContext || !navigator?.geolocation) {
    return { state: "unsupported", precision: null, gpsEnabled: false, raw: null };
  }

  if (navigator.permissions?.query) {
    try {
      const result = await navigator.permissions.query({ name: "geolocation" });
      if (result.state === "granted") {
        return { state: "granted", precision: "precise", gpsEnabled: true, raw: result };
      }
      if (result.state === "denied") {
        return { state: "denied", precision: null, gpsEnabled: true, raw: result };
      }
      return { state: "prompt", precision: null, gpsEnabled: true, raw: result };
    } catch {
      return { state: "prompt", precision: null, gpsEnabled: true, raw: null };
    }
  }

  return { state: "prompt", precision: null, gpsEnabled: true, raw: null };
}

export async function requestLocationPermission() {
  if (!isNativeGeolocationAvailable()) {
    return checkLocationPermission();
  }

  try {
    const status = await Geolocation.requestPermissions({
      permissions: ["location"],
    });
    return normalizePermissionStatus(status);
  } catch (error) {
    throw mapNativeError(error);
  }
}

export async function openAppSettings() {
  if (!isAppSettingsAvailable()) {
    return false;
  }

  try {
    await AppSettings.openAppSettings();
    return true;
  } catch {
    return false;
  }
}

export async function openLocationSettings() {
  if (!isAppSettingsAvailable()) {
    return false;
  }

  try {
    await AppSettings.openLocationSettings();
    return true;
  } catch {
    return false;
  }
}

function getBrowserPosition({ enableHighAccuracy, timeout, maximumAge }) {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy,
      timeout,
      maximumAge,
    });
  });
}

/**
 * Retrieve the device's current coordinates on explicit user action.
 * Uses native @capacitor/geolocation on Android/iOS when available,
 * and falls back cleanly to navigator.geolocation in web browsers.
 */
export async function getCurrentLocation({
  preferHighAccuracy = true,
  timeout = 10000,
  maximumAge = 0,
  skipPermissionRequest = false,
} = {}) {
  if (typeof window === "undefined") {
    throw new LocationServiceError(
      LOCATION_ERROR_CODES.UNSUPPORTED,
      "Location services are unavailable in this environment."
    );
  }

  // Native Capacitor path (Android / iOS)
  if (isNativeGeolocationAvailable()) {
    let permission;
    try {
      const status = await Geolocation.checkPermissions();
      permission = normalizePermissionStatus(status);
    } catch (error) {
      throw mapNativeError(error);
    }

    if (permission.state === "denied") {
      throw new LocationServiceError(
        LOCATION_ERROR_CODES.PERMISSION_PERMANENTLY_DENIED,
        "Location permission is turned off. Open Android Settings to allow location access for Shubh Value Cart.",
        { canOpenSettings: isAppSettingsAvailable() }
      );
    }

    if (
      permission.state !== "granted" &&
      permission.state !== "approximate"
    ) {
      if (skipPermissionRequest) {
        throw new LocationServiceError(
          LOCATION_ERROR_CODES.PERMISSION_DENIED,
          LOCATION_PERMISSION_EXPLANATION
        );
      }

      try {
        const requested = await Geolocation.requestPermissions({
          permissions: ["location"],
        });
        permission = normalizePermissionStatus(requested);
      } catch (error) {
        throw mapNativeError(error);
      }

      if (permission.state === "denied") {
        throw new LocationServiceError(
          LOCATION_ERROR_CODES.PERMISSION_PERMANENTLY_DENIED,
          "Location permission is permanently denied. Open Android Settings to allow location access for Shubh Value Cart.",
          { canOpenSettings: isAppSettingsAvailable() }
        );
      }

      if (
        permission.state !== "granted" &&
        permission.state !== "approximate"
      ) {
        throw new LocationServiceError(
          LOCATION_ERROR_CODES.PERMISSION_DENIED,
          "Location permission was denied. Please allow location access to detect your delivery location, or search manually."
        );
      }
    }

    const useHighAccuracy =
      preferHighAccuracy && permission.state === "granted";

    try {
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: useHighAccuracy,
        timeout,
        maximumAge,
        enableLocationFallback: true,
      });

      const coords = position?.coords;
      if (
        !coords ||
        typeof coords.latitude !== "number" ||
        typeof coords.longitude !== "number"
      ) {
        throw new LocationServiceError(
          LOCATION_ERROR_CODES.POSITION_UNAVAILABLE,
          "Unable to determine your current location. Please try again or search manually."
        );
      }

      return {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: typeof coords.accuracy === "number" ? coords.accuracy : null,
        timestamp: position.timestamp || Date.now(),
        precision: permission.state === "approximate" ? "approximate" : "precise",
        source: "capacitor",
      };
    } catch (error) {
      let currentStatus = null;
      try {
        currentStatus = await Geolocation.checkPermissions();
      } catch {
        currentStatus = null;
      }
      throw mapNativeError(error, currentStatus);
    }
  }

  // Standard web browser fallback (also supports older APK versions without Geolocation plugin)
  if (!window.isSecureContext) {
    throw new LocationServiceError(
      LOCATION_ERROR_CODES.INSECURE_CONTEXT,
      "Open this site over HTTPS to use your location, or search for your address."
    );
  }

  if (!navigator?.geolocation) {
    throw new LocationServiceError(
      LOCATION_ERROR_CODES.UNSUPPORTED,
      "This browser doesn't support location. Search for your address."
    );
  }

  try {
    const position = await getBrowserPosition({
      enableHighAccuracy: preferHighAccuracy,
      timeout,
      maximumAge,
    });

    const coords = position?.coords;
    const accuracy = typeof coords?.accuracy === "number" ? coords.accuracy : null;

    return {
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy,
      timestamp: position.timestamp || Date.now(),
      precision: accuracy !== null && accuracy <= 150 ? "precise" : "approximate",
      source: "web",
    };
  } catch (error) {
    throw mapWebError(error);
  }
}
