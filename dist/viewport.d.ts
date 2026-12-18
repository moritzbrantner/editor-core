import { EditorBounds, EditorPoint } from './entities.js';

type EditorViewportState = {
    x: number;
    y: number;
    zoom: number;
};
type EditorViewportClamp = {
    minZoom?: number;
    maxZoom?: number;
};
type EditorSnapTarget = {
    value: number;
    id?: string;
    kind?: string;
};
type EditorSnapResult = {
    value: number;
    snapped: boolean;
    target?: EditorSnapTarget;
};
type FitEditorBoundsOptions = EditorViewportClamp & {
    padding?: number;
    viewportSize: {
        height: number;
        width: number;
    };
};
declare function createEditorViewportState(state?: Partial<EditorViewportState>): EditorViewportState;
declare function panEditorViewport(viewport: EditorViewportState, delta: EditorPoint): EditorViewportState;
declare function zoomEditorViewportAtPoint(viewport: EditorViewportState, zoom: number, point: EditorPoint, clamp?: EditorViewportClamp): EditorViewportState;
declare function screenPointToEditorPoint(point: EditorPoint, viewport: EditorViewportState): EditorPoint;
declare function editorPointToScreenPoint(point: EditorPoint, viewport: EditorViewportState): EditorPoint;
declare function fitEditorBoundsInViewport(bounds: EditorBounds, options: FitEditorBoundsOptions): EditorViewportState;
declare function unionEditorBounds(bounds: readonly EditorBounds[]): EditorBounds | null;
declare function doEditorBoundsIntersect(left: EditorBounds, right: EditorBounds): boolean;
declare function snapEditorValue(value: number, targets: readonly EditorSnapTarget[], threshold?: number): EditorSnapResult;
declare function snapEditorPoint(point: EditorPoint, targets: {
    x?: readonly EditorSnapTarget[];
    y?: readonly EditorSnapTarget[];
}, threshold?: number): EditorPoint;
declare function revealEditorBounds(bounds: readonly EditorBounds[], options: FitEditorBoundsOptions): EditorViewportState | null;

export { type EditorSnapResult, type EditorSnapTarget, type EditorViewportClamp, type EditorViewportState, type FitEditorBoundsOptions, createEditorViewportState, doEditorBoundsIntersect, editorPointToScreenPoint, fitEditorBoundsInViewport, panEditorViewport, revealEditorBounds, screenPointToEditorPoint, snapEditorPoint, snapEditorValue, unionEditorBounds, zoomEditorViewportAtPoint };
