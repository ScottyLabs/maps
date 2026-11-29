/** biome-ignore-all lint/nursery/noFloatingPromises: TODO: fix the floating promises */
import { useQueryState } from "nuqs";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "react-toastify";
import { $api } from "@/api/client";
import { buildFloorCode } from "@/utils/floorUtils";
import {
  destinationLocation,
  getMapPathTarget,
  getPathFromWaypointParam,
  parseMapTarget,
} from "@/utils/mapLink";

interface Params {
  buildingCode?: string;
  floor?: string;
  roomName?: string;
  eventId?: string;
  coordinate?: { latitude: number; longitude: number };
  isCardOpen?: boolean;
  error?: string;
}

const useLocationParams = (): Params => {
  const [dst] = useQueryState("dst");
  const { pathname: path } = useLocation();

  const pathParts = path.split("/");
  const [, rootSegment, secondarySegment] = pathParts;
  const pathSuffix = getMapPathTarget(path);
  const suffix = dst || pathSuffix;
  const target = parseMapTarget(suffix);

  const navigate = useNavigate();

  const { data: buildings } = $api.useQuery("get", "/buildings");

  const {
    buildingCode,
    roomName,
    floor: inferredFloor,
    explicitFloor,
  } = target?.kind === "place" ? target : {};

  const building = buildingCode ? buildings?.[buildingCode] : undefined;
  const floor =
    roomName && building?.floors.includes(roomName) ? roomName : inferredFloor;

  const floorCode = buildFloorCode(buildingCode, floor);
  const { data: rooms } = $api.useQuery(
    "get",
    "/floors/{floorCode}/floorplan",
    { params: { path: { floorCode: floorCode ?? "" } } },
    { enabled: Boolean(floorCode) },
  );

  if (suffix === "") {
    return {};
  }

  if (suffix === "user") {
    if (!dst) {
      navigate("");
    }
    return {};
  }

  if (target?.kind === "coordinate") {
    const { latitude, longitude } = target;
    return { coordinate: { latitude, longitude }, isCardOpen: !dst };
  }

  if (rootSegment === "events") {
    return {
      eventId: secondarySegment,
      isCardOpen: true,
    };
  }

  if (!buildings) {
    return {};
  }

  if (!(building && buildingCode)) {
    if (dst) return { error: "Invalid destination" };
    navigate("/");
    toast.error("Invalid building code");
    return { error: "Invalid building code" };
  }

  if (!roomName || roomName === "") {
    return { buildingCode, isCardOpen: Boolean(buildingCode && !dst) };
  }

  if (!floor || !building.floors.includes(floor)) {
    if (dst) return { error: "Invalid destination floor" };
    navigate(`/${String(buildingCode)}`);
    toast.error("Invalid floor code");
    return { error: "Invalid floor level" };
  }

  if (explicitFloor || roomName === floor) {
    return { buildingCode, floor, isCardOpen: Boolean(buildingCode && !dst) };
  }

  if (!rooms) {
    return { buildingCode, floor, isCardOpen: Boolean(buildingCode && !dst) };
  }

  if (!rooms[roomName]) {
    if (dst) return { error: "Invalid destination room" };
    navigate(`/${String(buildingCode)}-${String(floor)}`);
    toast.error("Invalid room code");
    return { error: "Invalid room name" };
  }

  return {
    buildingCode,
    floor,
    roomName,
    isCardOpen: Boolean(buildingCode && !dst),
  };
};

function useDestinationPath() {
  const [dst] = useQueryState("dst");
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const destination = dst && parseMapTarget(dst) ? dst : null;
  useEffect(() => {
    if (
      destination &&
      getPathFromWaypointParam(destination) !== getMapPathTarget(pathname)
    ) {
      navigate(destinationLocation(destination, window.location.search, hash), {
        replace: true,
      });
    }
  }, [destination, hash, navigate, pathname]);
}

export { useDestinationPath, useLocationParams };
