// src/viewport.ts
function createEditorViewportState(state = {}) {
  return {
    x: state.x ?? 0,
    y: state.y ?? 0,
    zoom: clampZoom(state.zoom ?? 1)
  };
}
function panEditorViewport(viewport, delta) {
  return {
    ...viewport,
    x: viewport.x + delta.x,
    y: viewport.y + delta.y
  };
}
function zoomEditorViewportAtPoint(viewport, zoom, point, clamp = {}) {
  const nextZoom = clampZoom(zoom, clamp);
  const documentPoint = screenPointToEditorPoint(point, viewport);
  return {
    x: point.x - documentPoint.x * nextZoom,
    y: point.y - documentPoint.y * nextZoom,
    zoom: nextZoom
  };
}
function screenPointToEditorPoint(point, viewport) {
  return {
    x: (point.x - viewport.x) / viewport.zoom,
    y: (point.y - viewport.y) / viewport.zoom
  };
}
function editorPointToScreenPoint(point, viewport) {
  return {
    x: point.x * viewport.zoom + viewport.x,
    y: point.y * viewport.zoom + viewport.y
  };
}
function fitEditorBoundsInViewport(bounds, options) {
  const padding = options.padding ?? 0;
  const availableWidth = Math.max(1, options.viewportSize.width - padding * 2);
  const availableHeight = Math.max(1, options.viewportSize.height - padding * 2);
  const zoom = clampZoom(
    Math.min(
      availableWidth / Math.max(1, bounds.width),
      availableHeight / Math.max(1, bounds.height)
    ),
    options
  );
  return {
    x: (options.viewportSize.width - bounds.width * zoom) / 2 - bounds.x * zoom,
    y: (options.viewportSize.height - bounds.height * zoom) / 2 - bounds.y * zoom,
    zoom
  };
}
function unionEditorBounds(bounds) {
  if (bounds.length === 0) {
    return null;
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const bound of bounds) {
    minX = Math.min(minX, bound.x);
    minY = Math.min(minY, bound.y);
    maxX = Math.max(maxX, bound.x + bound.width);
    maxY = Math.max(maxY, bound.y + bound.height);
  }
  return {
    height: maxY - minY,
    width: maxX - minX,
    x: minX,
    y: minY
  };
}
function doEditorBoundsIntersect(left, right) {
  return left.x < right.x + right.width && left.x + left.width > right.x && left.y < right.y + right.height && left.y + left.height > right.y;
}
function snapEditorValue(value, targets, threshold = 0) {
  let closest;
  let closestDistance = Infinity;
  for (const target of targets) {
    const distance = Math.abs(target.value - value);
    if (distance < closestDistance) {
      closest = target;
      closestDistance = distance;
    }
  }
  if (closest && closestDistance <= threshold) {
    return {
      snapped: true,
      target: closest,
      value: closest.value
    };
  }
  return {
    snapped: false,
    value
  };
}
function snapEditorPoint(point, targets, threshold = 0) {
  return {
    x: snapEditorValue(point.x, targets.x ?? [], threshold).value,
    y: snapEditorValue(point.y, targets.y ?? [], threshold).value
  };
}
function revealEditorBounds(bounds, options) {
  const union = unionEditorBounds(bounds);
  return union ? fitEditorBoundsInViewport(union, options) : null;
}
function clampZoom(zoom, clamp = {}) {
  return Math.min(clamp.maxZoom ?? Infinity, Math.max(clamp.minZoom ?? Number.EPSILON, zoom));
}

export {
  createEditorViewportState,
  panEditorViewport,
  zoomEditorViewportAtPoint,
  screenPointToEditorPoint,
  editorPointToScreenPoint,
  fitEditorBoundsInViewport,
  unionEditorBounds,
  doEditorBoundsIntersect,
  snapEditorValue,
  snapEditorPoint,
  revealEditorBounds
};
