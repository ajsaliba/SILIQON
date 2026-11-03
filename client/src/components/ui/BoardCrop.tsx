import { BOARD_H, BOARD_PHOTO, BOARD_W } from "../board/Board";

/**
 * A region of the real DE2-115 photo, used as editorial imagery. Coordinates
 * are in the 976 x 730 photo space; the crop keeps its aspect ratio.
 */
export function BoardCrop({
  x,
  y,
  w,
  h,
  className = "",
  zoomOnHover = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  className?: string;
  zoomOnHover?: boolean;
}) {
  return (
    <div className={`relative overflow-hidden bg-night ${className}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <div
        className={`absolute inset-0 bg-no-repeat transition-transform duration-700 ${zoomOnHover ? "group-hover:scale-105" : ""}`}
        style={{
          backgroundImage: `url(${BOARD_PHOTO})`,
          backgroundSize: `${(BOARD_W / w) * 100}% auto`,
          backgroundPosition: `${(x / (BOARD_W - w)) * 100}% ${(y / (BOARD_H - h)) * 100}%`,
        }}
      />
    </div>
  );
}
