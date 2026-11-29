import { getFloorLevelFromRoomName } from "./floorUtils.ts";

const FLOOR_WAYPOINT_PREFIX = "floor:";
const PLACE_PATTERN = /^([A-Z0-9]+)(?:-([A-Z0-9]+(?:-[A-Z0-9]+)*))?$/u;
const COORDINATE_PATTERN = /^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/u;

export const getPathFromWaypointParam = (point: string) =>
  point.startsWith(FLOOR_WAYPOINT_PREFIX)
    ? point.slice(FLOOR_WAYPOINT_PREFIX.length)
    : point;

export function parseMapTarget(point: string) {
  if (COORDINATE_PATTERN.test(point)) {
    const [latitude = NaN, longitude = NaN] = point.split(",").map(Number);
    if (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) {
      return { kind: "coordinate" as const, latitude, longitude };
    }
    return null;
  }

  const path = getPathFromWaypointParam(point);
  const match = PLACE_PATTERN.exec(path);
  if (!match?.[1]) return null;

  const [, buildingCode, roomName] = match;
  const explicitFloor = path !== point;
  const floor = explicitFloor ? roomName : getFloorLevelFromRoomName(roomName);
  if (explicitFloor && !floor) return null;

  return {
    kind: "place" as const,
    buildingCode,
    roomName,
    floor,
    explicitFloor,
  };
}

export function getMapPathTarget(pathname: string) {
  try {
    return decodeURIComponent(pathname.slice(1));
  } catch {
    return pathname.slice(1);
  }
}

export function destinationLocation(dst: string, search: string, hash: string) {
  return { pathname: `/${getPathFromWaypointParam(dst)}`, search, hash };
}

type MapBuildings = Readonly<Record<string, { floors: readonly string[] }>>;

export function isInstallLink(
  pathname: string,
  {
    src,
    dst,
    floor,
  }: { src: string | null; dst: string | null; floor: string | null },
  buildings: MapBuildings | undefined,
) {
  const isTarget = (value: string) => {
    const target = parseMapTarget(value);
    if (!target) return false;
    if (target.kind === "coordinate") return true;
    const building = buildings?.[target.buildingCode];
    return Boolean(
      building &&
      (!target.roomName ||
        building.floors.includes(target.roomName) ||
        (target.floor && building.floors.includes(target.floor))),
    );
  };

  const path = getMapPathTarget(pathname);
  if (path && !isTarget(path)) return false;
  if (src !== null || dst !== null) {
    return Boolean(
      src && dst && (src === "user" || isTarget(src)) && isTarget(dst),
    );
  }
  return Boolean(path || (floor && isTarget(`floor:${floor}`)));
}
