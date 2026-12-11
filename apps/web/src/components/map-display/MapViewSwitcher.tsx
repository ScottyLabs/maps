import { useBoundStore } from "@/store/index.ts";
import { MAP_VIEW_OPTIONS } from "./mapViewModes.ts";

const MapViewSwitcher = () => {
  const mapViewMode = useBoundStore((state) => state.mapViewMode);
  const setMapViewMode = useBoundStore((state) => state.setMapViewMode);


  return (
    <div className="fixed top-5 right-5 z-50 rounded-xl bg-white p-1 shadow-gray-500 shadow-md">
      <div className="grid grid-cols-3 gap-1">
        {MAP_VIEW_OPTIONS.map((option) => {
          const isSelected = option.mode === mapViewMode;

          return (
            <button
              key={option.mode}
              type="button"
              aria-pressed={isSelected}
              className={`cursor-pointer rounded-lg px-2 py-1.5 font-medium text-[0.70rem] transition-colors lg:px-3 lg:text-xs ${isSelected ? "bg-background-brand-primary-enabled text-white" : "bg-white text-foreground-neutral-secondary hover:bg-background-brand-secondary-enabled"}`}
              onClick={() => setMapViewMode(option.mode)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export { MapViewSwitcher };
