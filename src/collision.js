(() => {
  "use strict";

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return dist(px, py, x1, y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return dist(px, py, x1 + t * dx, y1 + t * dy);
  }

  function circleIntersectsCircle(ax, ay, ar, bx, by, br) {
    return dist(ax, ay, bx, by) <= ar + br;
  }

  function circleIntersectsSegment(cx, cy, cr, x1, y1, x2, y2) {
    return pointToSegmentDist(cx, cy, x1, y1, x2, y2) <= cr;
  }

  function orientation(ax, ay, bx, by, cx, cy) {
    const val = (by - ay) * (cx - bx) - (bx - ax) * (cy - by);
    if (Math.abs(val) < 1e-6) return 0;
    return val > 0 ? 1 : 2;
  }

  function onSegment(ax, ay, bx, by, cx, cy) {
    return (
      bx <= Math.max(ax, cx) + 1e-6 &&
      bx >= Math.min(ax, cx) - 1e-6 &&
      by <= Math.max(ay, cy) + 1e-6 &&
      by >= Math.min(ay, cy) - 1e-6
    );
  }

  function segmentsIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
    const o1 = orientation(x1, y1, x2, y2, x3, y3);
    const o2 = orientation(x1, y1, x2, y2, x4, y4);
    const o3 = orientation(x3, y3, x4, y4, x1, y1);
    const o4 = orientation(x3, y3, x4, y4, x2, y2);

    if (o1 !== o2 && o3 !== o4) return true;
    if (o1 === 0 && onSegment(x1, y1, x3, y3, x2, y2)) return true;
    if (o2 === 0 && onSegment(x1, y1, x4, y4, x2, y2)) return true;
    if (o3 === 0 && onSegment(x3, y3, x1, y1, x4, y4)) return true;
    if (o4 === 0 && onSegment(x3, y3, x2, y2, x4, y4)) return true;
    return false;
  }

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  // Returns intersection midpoint or null if segment clears the static obstacle rectangle
  function segmentIntersectsRect(x1, y1, x2, y2, rect) {
    if (pointInRect(x1, y1, rect) || pointInRect(x2, y2, rect)) {
      return { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
    }
    const rx1 = rect.x;
    const ry1 = rect.y;
    const rx2 = rect.x + rect.w;
    const ry2 = rect.y + rect.h;

    const edges = [
      [rx1, ry1, rx2, ry1],
      [rx2, ry1, rx2, ry2],
      [rx2, ry2, rx1, ry2],
      [rx1, ry2, rx1, ry1],
    ];

    for (const [ex1, ey1, ex2, ey2] of edges) {
      if (segmentsIntersect(x1, y1, x2, y2, ex1, ey1, ex2, ey2)) {
        return {
          x: rect.x + rect.w / 2,
          y: rect.y + rect.h / 2,
        };
      }
    }
    return null;
  }

  function findBlockingObstacle(x1, y1, x2, y2, obstacles) {
    for (const obs of obstacles) {
      const hit = segmentIntersectsRect(x1, y1, x2, y2, obs);
      if (hit) {
        return { obstacle: obs, hit };
      }
    }
    return null;
  }

  window.PowerManager = window.PowerManager || {};
  window.PowerManager.Collision = {
    dist,
    pointToSegmentDist,
    circleIntersectsCircle,
    circleIntersectsSegment,
    segmentIntersectsRect,
    findBlockingObstacle,
  };
})();
