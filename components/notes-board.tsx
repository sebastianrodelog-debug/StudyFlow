"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import {
  Plus,
  Trash2,
  GripVertical,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Pencil,
  MousePointer2,
  Link2,
  Eraser,
  Undo2,
  Circle,
  Square,
  Triangle,
  Heart,
  Star,
  Diamond,
  Hexagon,
  Shapes,
  Bold,
  Italic,
  Type,
  LayoutTemplate,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useNotes, type StickyNote } from "@/hooks/use-notes"
import { toast } from "sonner"
import { debounce } from "lodash"

// ── Types ──────────────────────────────────────────────────────────

type NoteShape = "rectangle" | "circle" | "triangle" | "heart" | "star" | "diamond" | "hexagon"



interface Connection {
  id: string
  fromId: string
  toId: string
  color: string
}

interface DrawStroke {
  id: string
  points: { x: number; y: number }[]
  color: string
  width: number
}

type BoardMode = "select" | "draw" | "connect" | "erase"

// ── Constants ──────────────────────────────────────────────────────

const noteColors = [
  { label: "Rosa", value: "bg-pastel-pink", hex: "#f0d4e0", border: "border-pink-200" },
  { label: "Azul", value: "bg-pastel-blue", hex: "#d4e4f0", border: "border-blue-200" },
  { label: "Verde", value: "bg-pastel-green", hex: "#cce8dc", border: "border-green-200" },
  { label: "Amarillo", value: "bg-pastel-yellow", hex: "#f0e8d0", border: "border-yellow-200" },
  { label: "Lavanda", value: "bg-pastel-lavender", hex: "#e0d4f0", border: "border-purple-200" },
  { label: "Durazno", value: "bg-pastel-peach", hex: "#f0dcd0", border: "border-orange-200" },
]

const shapeOptions: { id: NoteShape; icon: typeof Square; label: string }[] = [
  { id: "rectangle", icon: Square, label: "Rectangulo" },
  { id: "circle", icon: Circle, label: "Circulo" },
  { id: "diamond", icon: Diamond, label: "Diamante" },
  { id: "hexagon", icon: Hexagon, label: "Hexagono" },
  { id: "triangle", icon: Triangle, label: "Triangulo" },
  { id: "heart", icon: Heart, label: "Corazon" },
  { id: "star", icon: Star, label: "Estrella" },
]

const penColors = [
  { label: "Gris oscuro", hex: "#4a4458" },
  { label: "Rosa", hex: "#d4809a" },
  { label: "Azul", hex: "#6a9fd8" },
  { label: "Verde", hex: "#68b89a" },
  { label: "Naranja", hex: "#d4a054" },
  { label: "Lavanda", hex: "#9a7ec8" },
]

const penWidths = [2, 4, 7]

const BOARD_W = 6000
const BOARD_H = 6000
const MIN_ZOOM = 0.25
const MAX_ZOOM = 2
const ZOOM_STEP = 0.15

// Initial data removed in favor of Firestore hooks

// ── Edge intersection helpers ─────────────────────────────────────

function getClipPath(shape: NoteShape): string {
  switch (shape) {
    case "circle":
      return "ellipse(50% 50% at 50% 50%)"
    case "diamond":
      return "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)"
    case "hexagon":
      return "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)"
    case "triangle":
      return "polygon(50% 0%, 100% 100%, 0% 100%)"
    case "heart":
      return "none"
    case "star":
      return "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)"
    default:
      return "none"
  }
}

/** Given two centers, compute the point on note's bounding edge where the line exits. */
function getEdgePoint(
  note: StickyNote,
  targetX: number,
  targetY: number
): { x: number; y: number } {
  const cx = note.x + note.width / 2
  const cy = note.y + note.height / 2
  const dx = targetX - cx
  const dy = targetY - cy

  if (dx === 0 && dy === 0) return { x: cx, y: cy }

  const hw = note.width / 2
  const hh = note.height / 2

  // Padding so arrow doesn't overlap the border
  const pad = 6

  switch (note.shape) {
    case "circle": {
      const angle = Math.atan2(dy, dx)
      const rx = hw + pad
      const ry = hh + pad
      return {
        x: cx + rx * Math.cos(angle),
        y: cy + ry * Math.sin(angle),
      }
    }

    case "diamond": {
      // Diamond vertices: top, right, bottom, left
      const angle = Math.atan2(dy, dx)
      const absC = Math.abs(Math.cos(angle))
      const absS = Math.abs(Math.sin(angle))
      const r = 1 / (absC / (hw + pad) + absS / (hh + pad))
      return {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
      }
    }

    case "hexagon": {
      const angle = Math.atan2(dy, dx)
      const absC = Math.abs(Math.cos(angle))
      const absS = Math.abs(Math.sin(angle))
      const r = Math.min(
        absC > 0.01 ? (hw + pad) / absC : 9999,
        absS > 0.01 ? (hh + pad) / absS : 9999,
        (hw + pad) * 0.87
      )
      return {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
      }
    }

    case "triangle": {
      // Pointing up: top center, bottom-left, bottom-right
      const angle = Math.atan2(dy, dx)
      const r = Math.min(
        Math.abs(Math.cos(angle)) > 0.01 ? (hw + pad) / Math.abs(Math.cos(angle)) : 9999,
        Math.abs(Math.sin(angle)) > 0.01 ? (hh + pad) / Math.abs(Math.sin(angle)) : 9999
      )
      return {
        x: cx + Math.min(r, hw + hh) * Math.cos(angle),
        y: cy + Math.min(r, hw + hh) * Math.sin(angle),
      }
    }

    case "star": {
      const angle = Math.atan2(dy, dx)
      const r = Math.min(hw, hh) * 0.55 + pad
      return {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
      }
    }

    case "heart": {
      const angle = Math.atan2(dy, dx)
      const r = Math.min(hw, hh) * 0.6 + pad
      return {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
      }
    }

    default: {
      // Rectangle: intersect with bounding box
      const angle = Math.atan2(dy, dx)
      const absC = Math.abs(Math.cos(angle))
      const absS = Math.abs(Math.sin(angle))
      let r: number
      if (absC * hh > absS * hw) {
        r = (hw + pad) / absC
      } else {
        r = (hh + pad) / absS
      }
      return {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
      }
    }
  }
}

// ── Heart SVG shape for clip ─────────────────────────────────────

function HeartClip({ id }: { id: string }) {
  return (
    <svg width="0" height="0" className="absolute">
      <defs>
        <clipPath id={id} clipPathUnits="objectBoundingBox">
          <path d="M0.5,0.15 C0.5,0.05 0.35,-0.05 0.2,0.05 C0.0,0.18 0.0,0.45 0.5,0.95 C1.0,0.45 1.0,0.18 0.8,0.05 C0.65,-0.05 0.5,0.05 0.5,0.15 Z" />
        </clipPath>
      </defs>
    </svg>
  )
}

// ── Arrow marker per-color ──────────────────────────────────────

function ArrowDefs({ connections }: { connections: Connection[] }) {
  const uniqueColors = [...new Set(connections.map((c) => c.color))]
  return (
    <defs>
      {uniqueColors.map((color) => (
        <marker
          key={color}
          id={`arrow-${color.replace("#", "")}`}
          markerWidth="12"
          markerHeight="8"
          refX="11"
          refY="4"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path d="M 0 0 L 12 4 L 0 8 L 3 4 Z" fill={color} opacity={0.8} />
        </marker>
      ))}
    </defs>
  )
}

// ── Component ──────────────────────────────────────────────────────

export function NotesBoard() {
  // Firestore data
  const {
    notes: remoteNotes,
    connections: remoteConnections,
    strokes: remoteStrokes,
    addNote: firestoreAddNote,
    updateNote: firestoreUpdateNote,
    deleteNote: firestoreDeleteNote,
    addConnection: firestoreAddConnection,
    deleteConnection: firestoreDeleteConnection,
    addStroke: firestoreAddStroke
  } = useNotes()

  // Board state (local replica for optimistic updates)
  const [notes, setNotes] = useState<StickyNote[]>([])
  const [connections, setConnections] = useState<Connection[]>([])
  const [strokes, setStrokes] = useState<DrawStroke[]>([])
  const [maxZ, setMaxZ] = useState(6)

  // Interaction state
  const [mode, setMode] = useState<BoardMode>("select")
  const [dragging, setDragging] = useState<string | null>(null)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [selectedColor, setSelectedColor] = useState(noteColors[0].value)
  const [selectedShape, setSelectedShape] = useState<NoteShape>("rectangle")
  const [showShapePicker, setShowShapePicker] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [resizing, setResizing] = useState<{
    id: string
    handle: string
    startX: number
    startY: number
    startW: number
    startH: number
    startNoteX: number
    startNoteY: number
  } | null>(null)

  // Zoom & pan
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: -2500, y: -2500 })
  const [isPanning, setIsPanning] = useState(false)
  const [panStart, setPanStart] = useState({ x: 0, y: 0 })

  // Drawing state
  const [penColor, setPenColor] = useState(penColors[0].hex)
  const [penWidth, setPenWidth] = useState(penWidths[1])
  const [currentStroke, setCurrentStroke] = useState<DrawStroke | null>(null)
  const [showDrawSettings, setShowDrawSettings] = useState(false)

  // Connection state
  const [connectFrom, setConnectFrom] = useState<string | null>(null)
  const [connectionColor, setConnectionColor] = useState(penColors[5].hex)

  const viewportRef = useRef<HTMLDivElement>(null)
  const drawCanvasRef = useRef<HTMLCanvasElement>(null)
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null)
  const shapePickerRef = useRef<HTMLDivElement>(null)

  // Sync remote data
  useEffect(() => {
    if (!dragging && !resizing) {
      setNotes(remoteNotes)
    }
  }, [remoteNotes, dragging, resizing])

  useEffect(() => {
    setConnections(remoteConnections)
  }, [remoteConnections])

  useEffect(() => {
    setStrokes(remoteStrokes)
  }, [remoteStrokes])

  // Debounced content update
  const debouncedUpdateContent = useCallback(
    debounce((id: string, content: string) => {
      firestoreUpdateNote(id, { content })
    }, 1000),
    []
  )

  // ── Helpers ────────────────────────────────────────────────────

  const screenToBoard = useCallback(
    (clientX: number, clientY: number) => {
      if (!viewportRef.current) return { x: 0, y: 0 }
      const rect = viewportRef.current.getBoundingClientRect()
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      }
    },
    [zoom, pan]
  )

  const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z))

  const bringToFront = useCallback(
    (id: string) => {
      const newZ = maxZ + 1
      setMaxZ(newZ)
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, zIndex: newZ } : n))
      )
    },
    [maxZ]
  )

  const getBorderColor = (bgColor: string) =>
    noteColors.find((c) => c.value === bgColor)?.border || "border-border"

  // Close shape picker on outside click
  useEffect(() => {
    if (!showShapePicker) return
    const handler = (e: MouseEvent) => {
      if (shapePickerRef.current && !shapePickerRef.current.contains(e.target as Node)) {
        setShowShapePicker(false)
      }
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [showShapePicker])

  // ── Canvas rendering ────────────────────────────────────────────

  const renderStrokes = useCallback(
    (canvas: HTMLCanvasElement, strokeList: DrawStroke[]) => {
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.lineCap = "round"
      ctx.lineJoin = "round"

      for (const stroke of strokeList) {
        if (stroke.points.length < 2) continue
        ctx.strokeStyle = stroke.color
        ctx.lineWidth = stroke.width
        ctx.beginPath()
        ctx.moveTo(stroke.points[0].x, stroke.points[0].y)
        for (let i = 1; i < stroke.points.length; i++) {
          const prev = stroke.points[i - 1]
          const curr = stroke.points[i]
          const mx = (prev.x + curr.x) / 2
          const my = (prev.y + curr.y) / 2
          ctx.quadraticCurveTo(prev.x, prev.y, mx, my)
        }
        ctx.stroke()
      }
    },
    []
  )

  useEffect(() => {
    if (!drawCanvasRef.current) return
    renderStrokes(drawCanvasRef.current, strokes)
  }, [strokes, renderStrokes])

  useEffect(() => {
    if (!overlayCanvasRef.current) return
    if (currentStroke) {
      renderStrokes(overlayCanvasRef.current, [currentStroke])
    } else {
      const ctx = overlayCanvasRef.current.getContext("2d")
      ctx?.clearRect(0, 0, overlayCanvasRef.current.width, overlayCanvasRef.current.height)
    }
  }, [currentStroke, renderStrokes])

  // ── Zoom via wheel ──────────────────────────────────────────────

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const rect = el.getBoundingClientRect()
        const mx = e.clientX - rect.left
        const my = e.clientY - rect.top
        const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP
        const newZoom = clampZoom(zoom + delta)
        const ratio = newZoom / zoom
        setPan({
          x: mx - ratio * (mx - pan.x),
          y: my - ratio * (my - pan.y),
        })
        setZoom(newZoom)
      }
    }
    el.addEventListener("wheel", handleWheel, { passive: false })
    return () => el.removeEventListener("wheel", handleWheel)
  }, [zoom, pan])

  // ── Board pointer handlers ───────────────────────────────────────

  // ── Board pointer handlers ───────────────────────────────────────

  const activePointers = useRef<Map<number, { x: number; y: number }>>(new Map())
  const prevPinchDist = useRef<number | null>(null)

  const handleBoardPointerDown = useCallback(
    (e: React.PointerEvent) => {
      // Allow interaction with board controls/shapes even if they bubble up
      if ((e.target as HTMLElement).closest("button, .control-panel")) return

      // If touching a note, don't pan/zoom unless it's multi-touch (handled in move)
      const isNote = (e.target as HTMLElement).closest("[data-note]")
      if (isNote && mode === "select") {
        // Pass through to note handler, but track pointer for potential multi-touch
      } else {
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId)
      }

      activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

      if (mode === "select") {
        // Enable pan on left click (button 0) for empty space
        // Or if it's touch (pointerType === "touch")
        if (
          !isNote &&
          (e.button === 0 || e.button === 1 || e.button === 2 || e.pointerType === "touch")
        ) {
          setIsPanning(true)
          setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y })
          // e.preventDefault() // Removed to allow potential scrolling if needed, but usually we want to prevent default
        }
      }

      if (mode === "draw") {
        const pt = screenToBoard(e.clientX, e.clientY)
        const newStroke: DrawStroke = {
          id: Date.now().toString(),
          points: [pt],
          color: penColor,
          width: penWidth,
        }
        setCurrentStroke(newStroke)
          ; (e.target as HTMLElement).setPointerCapture?.(e.pointerId)
        return
      }

      if (mode === "erase") {
        const pt = screenToBoard(e.clientX, e.clientY)
        eraseAt(pt.x, pt.y)
          ; (e.target as HTMLElement).setPointerCapture?.(e.pointerId)
        return
      }
    },
    [mode, pan, screenToBoard, penColor, penWidth]
  )

  const handleBoardPointerMove = useCallback(
    (e: React.PointerEvent) => {
      // Update pointer position
      if (activePointers.current.has(e.pointerId)) {
        activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      }

      // ── Multi-touch Zoom (Pinch) ──
      if (activePointers.current.size === 2) {
        const points = Array.from(activePointers.current.values())
        const p1 = points[0]
        const p2 = points[1]

        // Calculate distance via hypot
        const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y)

        if (prevPinchDist.current !== null) {
          // Calculate zoom delta
          const delta = dist - prevPinchDist.current
          // zoom factor: subtle change
          const zoomFactor = delta * 0.005
          const newZoom = clampZoom(zoom + zoomFactor)

          if (newZoom !== zoom) {
            // Zoom towards center of the two fingers
            const center = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }
            const ratio = newZoom / zoom

            // Adjust pan to keep center stable
            // center (screen) = board * zoom + pan
            // board = (center - pan) / zoom
            // newPan = center - board * newZoom
            // newPan = center - ((center - pan) / zoom) * newZoom
            // newPan = center - (center - pan) * ratio

            setPan({
              x: center.x - (center.x - pan.x) * ratio,
              y: center.y - (center.y - pan.y) * ratio
            })
            setZoom(newZoom)
          }
        }
        prevPinchDist.current = dist
        return
      } else {
        prevPinchDist.current = null
      }

      // ── Standard Pan / Draw / Erase ──

      if (isPanning && activePointers.current.size === 1) {
        setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y })
        return
      }

      if (mode === "draw" && currentStroke) {
        const pt = screenToBoard(e.clientX, e.clientY)
        setCurrentStroke((prev) =>
          prev ? { ...prev, points: [...prev.points, pt] } : null
        )
        return
      }

      if (mode === "erase") {
        if (e.buttons > 0) {
          const pt = screenToBoard(e.clientX, e.clientY)
          eraseAt(pt.x, pt.y)
        }
        return
      }

      if (dragging) {
        const pt = screenToBoard(e.clientX, e.clientY)
        setNotes((prev) =>
          prev.map((n) =>
            n.id === dragging
              ? {
                ...n,
                x: Math.max(0, Math.min(BOARD_W - n.width, pt.x - dragOffset.x)),
                y: Math.max(0, Math.min(BOARD_H - n.height, pt.y - dragOffset.y)),
              }
              : n
          )
        )
      }

      if (resizing) {
        // Delta in screen pixels
        // We need raw client delta, but scaled by zoom
        const dx = (e.clientX - resizing.startX) / zoom
        const dy = (e.clientY - resizing.startY) / zoom

        setNotes(prev => prev.map(n => {
          if (n.id !== resizing.id) return n

          let newX = resizing.startNoteX
          let newY = resizing.startNoteY
          let newW = resizing.startW
          let newH = resizing.startH

          if (resizing.handle.includes("e")) newW = Math.max(100, resizing.startW + dx)
          if (resizing.handle.includes("s")) newH = Math.max(100, resizing.startH + dy)
          if (resizing.handle.includes("w")) {
            const w = Math.max(100, resizing.startW - dx)
            newX = resizing.startNoteX + (resizing.startW - w)
            newW = w
          }
          if (resizing.handle.includes("n")) {
            const h = Math.max(100, resizing.startH - dy)
            newY = resizing.startNoteY + (resizing.startH - h)
            newH = h
          }

          return { ...n, x: newX, y: newY, width: newW, height: newH }
        }))
      }
    },
    [isPanning, panStart, mode, currentStroke, screenToBoard, dragging, dragOffset, zoom, pan, resizing]
  )

  const handleBoardPointerUp = useCallback((e: React.PointerEvent) => {
    activePointers.current.delete(e.pointerId)
    if (activePointers.current.size < 2) {
      prevPinchDist.current = null
    }

    if (isPanning && activePointers.current.size === 0) {
      setIsPanning(false)
    }

    if (mode === "draw" && currentStroke && currentStroke.points.length > 1) {
      firestoreAddStroke(currentStroke)
    }


    if (dragging) {
      const note = notes.find(n => n.id === dragging)
      if (note) {
        firestoreUpdateNote(note.id, { x: note.x, y: note.y })
      }
    }

    if (resizing) {
      const note = notes.find(n => n.id === resizing.id)
      if (note) {
        firestoreUpdateNote(note.id, {
          x: note.x,
          y: note.y,
          width: note.width,
          height: note.height
        })
      }
    }

    setCurrentStroke(null)
    setDragging(null)
    setResizing(null)
  }, [isPanning, mode, currentStroke, dragging, resizing, notes])

  // ── Eraser ──────────────────────────────────────────────────────

  const eraseAt = (bx: number, by: number) => {
    const radius = 18
    setStrokes((prev) =>
      prev.filter((stroke) => {
        return !stroke.points.some(
          (pt) => Math.hypot(pt.x - bx, pt.y - by) < radius
        )
      })
    )
  }

  // ── Note interactions ───────────────────────────────────────────

  const handleNotePointerDown = useCallback(
    (e: React.PointerEvent, noteId: string) => {
      // Prioritize connection mode interaction
      if (mode === "connect") {
        e.preventDefault() // Prevent textarea focus
        e.stopPropagation()
        if (!connectFrom) {
          setConnectFrom(noteId)
        } else if (connectFrom !== noteId) {
          const newConn = {
            fromId: connectFrom,
            toId: noteId,
            color: connectionColor,
          }
          firestoreAddConnection(newConn)
          setConnectFrom(null)
        }
        return
      }

      if ((e.target as HTMLElement).closest("textarea, button")) return
      e.preventDefault()
      e.stopPropagation()

      if (mode !== "select") return

      const note = notes.find((n) => n.id === noteId)
      if (!note) return

      const pt = screenToBoard(e.clientX, e.clientY)
      setDragging(noteId)
      setDragOffset({ x: pt.x - note.x, y: pt.y - note.y })
      bringToFront(noteId)
        ; (e.target as HTMLElement).setPointerCapture(e.pointerId)
    },
    [mode, notes, screenToBoard, bringToFront, connectFrom, connectionColor]
  )

  const handleResizePointerDown = (e: React.PointerEvent, noteId: string, handle: string) => {
    e.stopPropagation()
    e.preventDefault()
    const note = notes.find(n => n.id === noteId)
    if (!note) return

    setResizing({
      id: noteId,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startW: note.width,
      startH: note.height,
      startNoteX: note.x,
      startNoteY: note.y
    })

    // Capture pointer on the handle itself or viewport? 
    // Using viewport or body is safer for dragging outside the note
    const target = e.target as HTMLElement
    target.setPointerCapture(e.pointerId)
  }

  // ── CRUD ────────────────────────────────────────────────────────

  const addNote = async () => {
    const vw = viewportRef.current?.clientWidth || window.innerWidth
    const vh = viewportRef.current?.clientHeight || window.innerHeight

    // Calculate center of current view
    const cx = (-pan.x + vw / 2) / zoom
    const cy = (-pan.y + vh / 2) / zoom

    const newNote: Omit<StickyNote, "id"> = {
      content: "Nueva nota",
      color: selectedColor,
      x: cx - 100 + Math.random() * 40,
      y: cy - 100 + Math.random() * 40,
      width: 200,
      height: 200,
      zIndex: maxZ + 1,
      shape: selectedShape,
      bold: false,
      italic: false,
      fontSize: "medium",
      fontFamily: "sans"
    }

    setMaxZ((p) => p + 1)
    await firestoreAddNote(newNote)
    setMode("select")
  }

  const deleteNote = (id: string) => {
    firestoreDeleteNote(id)
    if (editingId === id) setEditingId(null)
  }

  const updateContent = (id: string, content: string) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, content } : n)))
    debouncedUpdateContent(id, content)
  }

  const changeNoteColor = (id: string, color: string) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, color } : n)))
    firestoreUpdateNote(id, { color })
  }

  const changeNoteShape = (id: string, shape: NoteShape) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, shape } : n)))
    firestoreUpdateNote(id, { shape })
  }

  const toggleStyle = (style: "bold" | "italic") => {
    if (!editingId && !dragging) return // Only works if we have a context of "selected" note, which is tricky in this current setup without a explicit "selected" state distinct from editing/dragging.
    // For now, let's assume we add a "selectedId" state or use the "last interacted" note? 
    // Actually, let's implement a Context Menu for the note or a floating toolbar that appears near the selected note.
  }

  const updateNoteStyle = (id: string, style: Partial<StickyNote>) => {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, ...style } : n))
    firestoreUpdateNote(id, style)
  }

  const addTemplate = (type: "mindmap" | "flowchart") => {
    const vw = viewportRef.current?.clientWidth || window.innerWidth
    const vh = viewportRef.current?.clientHeight || window.innerHeight

    // Calculate center of current view
    const cx = (-pan.x + vw / 2) / zoom
    const cy = (-pan.y + vh / 2) / zoom

    if (type === "mindmap") {
      // Central Idea
      firestoreAddNote({
        content: "Idea Central",
        color: "bg-pastel-lavender",
        x: cx - 100, y: cy - 50,
        width: 200, height: 100,
        zIndex: maxZ + 1, shape: "rectangle",
        bold: true, fontSize: "large"
      } as any)

      // Branches
      const offsets = [
        { x: -300, y: -200, c: "bg-pastel-blue" },
        { x: 300, y: -200, c: "bg-pastel-pink" },
        { x: -300, y: 200, c: "bg-pastel-green" },
        { x: 300, y: 200, c: "bg-pastel-yellow" }
      ]

      offsets.forEach((off, i) => {
        firestoreAddNote({
          content: `Rama ${i + 1}`,
          color: off.c,
          x: cx + off.x, y: cy + off.y,
          width: 150, height: 100,
          zIndex: maxZ + 2, shape: "rectangle"
        } as any)
      })

      toast.success("Plantilla de Mapa Mental agregada")
    }
  }

  const deleteConnection = (id: string) => {
    firestoreDeleteConnection(id)
  }

  const undoStroke = () => {
    // Undo disabled for V1 shared board
  }

  // ── Zoom actions ────────────────────────────────────────────────

  const zoomTo = (newZoom: number) => {
    if (!viewportRef.current) return
    const vw = viewportRef.current.clientWidth
    const vh = viewportRef.current.clientHeight
    const cx = vw / 2
    const cy = vh / 2
    const clamped = clampZoom(newZoom)
    const ratio = clamped / zoom
    setPan({ x: cx - ratio * (cx - pan.x), y: cy - ratio * (cy - pan.y) })
    setZoom(clamped)
  }

  const resetView = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  // ── Cursor based on mode ────────────────────────────────────────

  const cursorClass =
    mode === "draw"
      ? "cursor-crosshair"
      : mode === "erase"
        ? "cursor-cell"
        : mode === "connect"
          ? "cursor-alias"
          : isPanning
            ? "cursor-grabbing"
            : "cursor-default"

  // ── Render connection paths ─────────────────────────────────────

  const renderConnections = () => {
    return connections.map((conn) => {
      const from = notes.find((n) => n.id === conn.fromId)
      const to = notes.find((n) => n.id === conn.toId)
      if (!from || !to) return null

      const fromCenter = { x: from.x + from.width / 2, y: from.y + from.height / 2 }
      const toCenter = { x: to.x + to.width / 2, y: to.y + to.height / 2 }

      // Get edge points
      const start = getEdgePoint(from, toCenter.x, toCenter.y)
      const end = getEdgePoint(to, fromCenter.x, fromCenter.y)

      // Curved control point offset perpendicular to the line
      const midX = (start.x + end.x) / 2
      const midY = (start.y + end.y) / 2
      const dx = end.x - start.x
      const dy = end.y - start.y
      const len = Math.hypot(dx, dy)
      const curvature = Math.min(40, len * 0.15)
      // perpendicular offset
      const nx = len > 0 ? -dy / len : 0
      const ny = len > 0 ? dx / len : 0
      const cpX = midX + nx * curvature
      const cpY = midY + ny * curvature

      const markerId = `arrow-${conn.color.replace("#", "")}`

      return (
        <g
          key={conn.id}
          className="pointer-events-auto cursor-pointer"
          onClick={() => deleteConnection(conn.id)}
        >
          {/* Invisible wider path for easier clicking */}
          <path
            d={`M ${start.x} ${start.y} Q ${cpX} ${cpY} ${end.x} ${end.y}`}
            fill="none"
            stroke="transparent"
            strokeWidth="18"
          />
          {/* Visible line */}
          <path
            d={`M ${start.x} ${start.y} Q ${cpX} ${cpY} ${end.x} ${end.y}`}
            fill="none"
            stroke={conn.color}
            strokeWidth="2.5"
            strokeDasharray="8 4"
            opacity={0.75}
            markerEnd={`url(#${markerId})`}
            className="transition-opacity hover:opacity-100"
          />
          {/* Small delete indicator on hover */}
          <circle
            cx={cpX}
            cy={cpY}
            r="8"
            fill="hsl(0 0% 100%)"
            stroke={conn.color}
            strokeWidth="1.5"
            opacity={0}
            className="transition-opacity hover:opacity-100"
          />
          <text
            x={cpX}
            y={cpY + 1}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="10"
            fontWeight="bold"
            fill={conn.color}
            opacity={0}
            className="transition-opacity hover:opacity-100 pointer-events-none select-none"
          >
            {"x"}
          </text>
        </g>
      )
    })
  }

  // ── Note shape rendering ────────────────────────────────────────

  const renderNote = (note: StickyNote) => {
    const clipPath = getClipPath(note.shape)
    const isClipped = note.shape !== "rectangle" && note.shape !== "heart"
    const heartClipId = `heart-clip-${note.id}`

    // For shapes with clip-path, we need extra inner padding
    const shapeTextPadding =
      note.shape === "circle"
        ? "px-8 pt-10 pb-14"
        : note.shape === "diamond"
          ? "px-10 pt-14 pb-14"
          : note.shape === "hexagon"
            ? "px-10 pt-8 pb-12"
            : note.shape === "triangle"
              ? "px-10 pt-16 pb-10"
              : note.shape === "star"
                ? "px-12 pt-12 pb-14"
                : note.shape === "heart"
                  ? "px-10 pt-14 pb-12"
                  : "px-4 pt-4 pb-10"

    return (
      <div
        key={note.id}
        data-note
        className={cn(
          "absolute select-none group",
          mode === "connect" && "cursor-alias"
        )}
        style={{
          left: note.x,
          top: note.y,
          width: note.width,
          height: note.height,
          zIndex: note.zIndex,
          touchAction: "none",
          cursor:
            mode === "connect"
              ? "alias"
              : mode === "select"
                ? dragging === note.id
                  ? "grabbing"
                  : "grab"
                : undefined,
        }}
        onPointerDown={(e) => handleNotePointerDown(e, note.id)}
      >
        {/* Heart SVG clip definition */}
        {note.shape === "heart" && <HeartClip id={heartClipId} />}

        {/* Shape background */}
        <div
          className={cn(
            "absolute inset-0 shadow-md transition-shadow",
            note.color,
            dragging === note.id ? "shadow-lg" : "group-hover:shadow-lg",
            mode === "connect" && connectFrom === note.id && "ring-2 ring-primary ring-offset-2",
            note.shape === "rectangle" && "rounded-xl border-2 " + getBorderColor(note.color),
          )}
          style={{
            clipPath: note.shape === "heart" ? `url(#${heartClipId})` : isClipped ? clipPath : undefined,
            borderRadius: isClipped ? 0 : undefined,
          }}
        />

        {/* For non-rectangle shapes, add a subtle outline via SVG or drop-shadow */}
        {isClipped && (
          <div
            className="absolute inset-[-2px] opacity-30"
            style={{
              clipPath: note.shape === "heart" ? `url(#${heartClipId})` : clipPath,
              backgroundColor: "transparent",
              boxShadow: "inset 0 0 0 2px hsl(260 20% 70%)",
            }}
          />
        )}

        {/* Toolbar (floats above shape) */}
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 flex items-center gap-0.5 rounded-lg bg-card/95 px-1.5 py-1 shadow-sm opacity-0 transition-opacity group-hover:opacity-100 backdrop-blur-sm z-10">
          {/* Shape changer */}
          {shapeOptions.map((s) => (
            <button
              key={s.id}
              onClick={(e) => {
                e.stopPropagation()
                changeNoteShape(note.id, s.id)
              }}
              className={cn(
                "rounded p-0.5 transition-colors",
                note.shape === s.id
                  ? "bg-primary/20 text-primary"
                  : "text-muted-foreground/60 hover:text-foreground"
              )}
              title={s.label}
              aria-label={`Forma ${s.label}`}
            >
              <s.icon className="h-3 w-3" />
            </button>
          ))}
          <div className="mx-0.5 h-3 w-px bg-border" />
          {/* Color changer */}
          {noteColors.map((c) => (
            <button
              key={c.value}
              onClick={(e) => {
                e.stopPropagation()
                changeNoteColor(note.id, c.value)
              }}
              className={cn(
                "h-3 w-3 rounded-full transition-all hover:scale-125",
                c.value,
                note.color === c.value && "ring-1 ring-foreground/30"
              )}
              aria-label={`Color ${c.label}`}
            />
          ))}
          <div className="mx-0.5 h-3 w-px bg-border" />
          <button
            onClick={(e) => {
              e.stopPropagation()
              deleteNote(note.id)
            }}
            className="rounded p-0.5 text-muted-foreground/60 transition-colors hover:text-destructive"
            aria-label="Eliminar nota"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>

        {/* Drag handle (center top of rectangle, outside for clipped shapes) */}
        {/* Resize Handles (Only in select mode) */}
        {mode === "select" && (
          <>
            {/* NW */}
            <div
              className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-blue-500 rounded-full cursor-nw-resize opacity-0 group-hover:opacity-100 transition-opacity z-20"
              onPointerDown={(e) => handleResizePointerDown(e, note.id, "nw")}
            />
            {/* NE */}
            <div
              className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-blue-500 rounded-full cursor-ne-resize opacity-0 group-hover:opacity-100 transition-opacity z-20"
              onPointerDown={(e) => handleResizePointerDown(e, note.id, "ne")}
            />
            {/* SW */}
            <div
              className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-blue-500 rounded-full cursor-sw-resize opacity-0 group-hover:opacity-100 transition-opacity z-20"
              onPointerDown={(e) => handleResizePointerDown(e, note.id, "sw")}
            />
            {/* SE */}
            <div
              className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-blue-500 rounded-full cursor-se-resize opacity-0 group-hover:opacity-100 transition-opacity z-20"
              onPointerDown={(e) => handleResizePointerDown(e, note.id, "se")}
            />
          </>
        )}

        {note.shape === "rectangle" && (
          <div className="absolute top-2 left-3 opacity-40 group-hover:opacity-60 transition-opacity">
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </div>
        )}

        {/* Content area */}
        <div className={cn("relative h-full flex flex-col", shapeTextPadding)}>
          <textarea
            value={note.content}
            onChange={(e) => updateContent(note.id, e.target.value)}
            onFocus={() => {
              setEditingId(note.id)
              bringToFront(note.id)
            }}
            onBlur={() => setEditingId(null)}
            placeholder="Escribe aqui..."
            className={cn(
              "w-full h-full resize-none bg-transparent border-none focus:outline-none text-center p-4 font-handwriting",
              note.bold && "font-bold",
              note.italic && "italic",
              note.fontSize === "small" && "text-sm",
              note.fontSize === "medium" && "text-base",
              note.fontSize === "large" && "text-xl",
              note.fontFamily === "serif" && "font-serif",
              note.fontFamily === "mono" && "font-mono",
              note.fontFamily === "sans" && "font-sans",
              "placeholder:text-muted-foreground/50 focus:outline-none"
            )}
            style={{ cursor: "text" }}
            readOnly={mode !== "select"}
          />
        </div>
      </div>
    )
  }

  // ── Render ──────────────────────────────────────────────────────

  return (
    <div className="flex h-full flex-col">
      {/* ─── Top Toolbar ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2.5">
        <h1 className="mr-1 text-lg font-bold text-foreground hidden sm:block">Tablero</h1>

        {/* Mode buttons */}
        <div className="flex items-center rounded-xl bg-muted p-0.5">
          {([
            { id: "select" as BoardMode, icon: MousePointer2, tip: "Seleccionar" },
            { id: "draw" as BoardMode, icon: Pencil, tip: "Dibujar" },
            { id: "erase" as BoardMode, icon: Eraser, tip: "Borrar dibujo" },
            { id: "connect" as BoardMode, icon: Link2, tip: "Conectar notas" },
          ]).map((m) => (
            <button
              key={m.id}
              onClick={() => {
                setMode(m.id)
                setConnectFrom(null)
                if (m.id === "draw") setShowDrawSettings(true)
                else setShowDrawSettings(false)
              }}
              className={cn(
                "rounded-lg p-2 text-sm transition-all",
                mode === m.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title={m.tip}
              aria-label={m.tip}
            >
              <m.icon className="h-4 w-4" />
            </button>
          ))}
        </div>

        {/* Draw settings */}
        {showDrawSettings && mode === "draw" && (
          <div className="flex items-center gap-2 rounded-xl bg-muted/60 px-2 py-1">
            <div className="flex items-center gap-1">
              {penColors.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => setPenColor(c.hex)}
                  className={cn(
                    "h-5 w-5 rounded-full transition-all border-2",
                    penColor === c.hex
                      ? "border-foreground/40 scale-110"
                      : "border-transparent hover:scale-110"
                  )}
                  style={{ backgroundColor: c.hex }}
                  aria-label={`Lapiz ${c.label}`}
                />
              ))}
            </div>
            <div className="mx-1 h-4 w-px bg-border" />
            <div className="flex items-center gap-1">
              {penWidths.map((w) => (
                <button
                  key={w}
                  onClick={() => setPenWidth(w)}
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-lg transition-all",
                    penWidth === w ? "bg-primary/20" : "hover:bg-muted"
                  )}
                  aria-label={`Grosor ${w}`}
                >
                  <Circle
                    className="text-foreground"
                    style={{ width: w + 4, height: w + 4 }}
                    fill="currentColor"
                  />
                </button>
              ))}
            </div>
            {strokes.length > 0 && (
              <>
                <div className="mx-1 h-4 w-px bg-border" />
                <button
                  onClick={undoStroke}
                  className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:text-foreground hover:bg-muted"
                  title="Deshacer trazo"
                  aria-label="Deshacer trazo"
                >
                  <Undo2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        )}

        {/* Connection helper */}
        {mode === "connect" && (
          <div className="flex items-center gap-2 rounded-xl bg-muted/60 px-2 py-1">
            <span className="text-xs text-muted-foreground">
              {connectFrom ? "Selecciona la 2da nota" : "Selecciona la 1ra nota"}
            </span>
            <div className="flex items-center gap-1">
              {penColors.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => setConnectionColor(c.hex)}
                  className={cn(
                    "h-4 w-4 rounded-full transition-all border-2",
                    connectionColor === c.hex
                      ? "border-foreground/40 scale-110"
                      : "border-transparent hover:scale-105"
                  )}
                  style={{ backgroundColor: c.hex }}
                  aria-label={`Color linea ${c.label}`}
                />
              ))}
            </div>
            {connectFrom && (
              <button
                onClick={() => setConnectFrom(null)}
                className="text-xs text-destructive hover:underline"
              >
                Cancelar
              </button>
            )}
          </div>
        )}

        <div className="flex-1" />

        {/* Zoom controls */}
        <div className="flex items-center gap-1 rounded-xl bg-muted p-0.5">
          <button
            onClick={() => zoomTo(zoom - ZOOM_STEP)}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:text-foreground hover:bg-card"
            disabled={zoom <= MIN_ZOOM}
            aria-label="Alejar"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[3rem] text-center text-xs font-medium text-foreground tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => zoomTo(zoom + ZOOM_STEP)}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:text-foreground hover:bg-card"
            disabled={zoom >= MAX_ZOOM}
            aria-label="Acercar"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            onClick={resetView}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:text-foreground hover:bg-card"
            title="Restablecer vista"
            aria-label="Restablecer vista"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* ─── Main Board Area ─────────────────────────────────────────── */}
      <div
        ref={viewportRef}
        className={cn("relative flex-1 overflow-hidden bg-muted/30", cursorClass)}
        style={{ touchAction: "none" }}
        onPointerDown={handleBoardPointerDown}
        onPointerMove={handleBoardPointerMove}
        onPointerUp={handleBoardPointerUp}
        onContextMenu={(e) => e.preventDefault()}
      >

        {/* Floating Toolbar (Top Left) */}
        <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 pointer-events-auto">
          <div className="relative z-20 flex items-center gap-1.5 rounded-2xl bg-card p-1.5 shadow-sm border border-border/50 backdrop-blur-sm">

            {/* Shape Picker Toggle */}
            <div className="relative" ref={shapePickerRef}>
              <button
                onClick={() => setShowShapePicker(!showShapePicker)}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-all hover:bg-muted hover:text-foreground",
                  showShapePicker && "bg-primary/10 text-primary"
                )}
                title="Formas"
              >
                <Shapes className="h-5 w-5" />
              </button>

              {/* Floating Shape Options */}
              {showShapePicker && (
                <div className="absolute top-0 left-12 grid w-64 grid-cols-3 gap-2 rounded-2xl bg-card p-3 shadow-xl border border-border animate-in fade-in zoom-in-95 slide-in-from-left-2">
                  {shapeOptions.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        setSelectedShape(s.id)
                        setShowShapePicker(false)
                      }}
                      className={cn(
                        "flex flex-col items-center gap-2 rounded-xl p-3 transition-all hover:bg-muted",
                        selectedShape === s.id && "bg-primary/10 text-primary"
                      )}
                      title={s.label}
                    >
                      <s.icon className="h-6 w-6" />
                      <span className="text-xs font-medium leading-none">{s.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="h-4 w-px bg-border/50 mx-1" />

            {/* Templates Button */}
            <button
              onClick={() => addTemplate("mindmap")}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-all hover:bg-muted hover:text-foreground"
              title="Plantilla: Mapa Mental"
            >
              <LayoutTemplate className="h-5 w-5" />
            </button>
          </div>

          {/* Formatting Toolbar (Visible when selecting) */}
          {mode === "select" && (
            <div className="flex items-center gap-1.5 rounded-2xl bg-card p-1.5 shadow-sm border border-border/50 backdrop-blur-sm animate-in fade-in slide-in-from-left-2">
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (editingId) updateNoteStyle(editingId, { bold: !notes.find(n => n.id === editingId)?.bold })
                  else toast.info("Debes estar editando una nota")
                }}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted",
                  notes.find(n => n.id === editingId)?.bold && "bg-primary/10 text-primary"
                )}
                title="Negrita"
              >
                <Bold className="h-4 w-4" />
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (editingId) updateNoteStyle(editingId, { italic: !notes.find(n => n.id === editingId)?.italic })
                  else toast.info("Debes estar editando una nota")
                }}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted",
                  notes.find(n => n.id === editingId)?.italic && "bg-primary/10 text-primary"
                )}
                title="Cursiva"
              >
                <Italic className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Floating Controls (Bottom Right) */}
        <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2 pointer-events-auto">
          {/* Note color picker */}
          <div className="flex items-center gap-1.5 rounded-full bg-card p-1.5 shadow-sm border border-border/50 backdrop-blur-sm">
            {noteColors.map((c) => (
              <button
                key={c.value}
                onClick={() => setSelectedColor(c.value)}
                className={cn(
                  "h-5 w-5 rounded-full transition-all",
                  c.value,
                  selectedColor === c.value
                    ? "ring-2 ring-primary ring-offset-2"
                    : "hover:scale-110"
                )}
                aria-label={`Color nota ${c.label}`}
              />
            ))}
          </div>

          {/* Add note button */}
          <button
            onClick={addNote}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:shadow-md active:scale-[0.97]"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Nota</span>
          </button>
        </div>

        {/* Transformed board layer */}
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "0 0",
            width: BOARD_W,
            height: BOARD_H,
            position: "absolute",
            top: 0,
            left: 0,
          }}
        >
          {/* Grid background */}
          <svg
            className="absolute inset-0 pointer-events-none"
            width={BOARD_W}
            height={BOARD_H}
          >
            <defs>
              <pattern
                id="grid-small"
                width="30"
                height="30"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 30 0 L 0 0 0 30"
                  fill="none"
                  stroke="hsl(260 20% 90% / 0.5)"
                  strokeWidth="0.5"
                />
              </pattern>
              <pattern
                id="grid-big"
                width="150"
                height="150"
                patternUnits="userSpaceOnUse"
              >
                <rect width="150" height="150" fill="url(#grid-small)" />
                <path
                  d="M 150 0 L 0 0 0 150"
                  fill="none"
                  stroke="hsl(260 20% 85% / 0.5)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-big)" />
          </svg>

          {/* Drawing canvas (permanent strokes) */}
          <canvas
            ref={drawCanvasRef}
            width={BOARD_W}
            height={BOARD_H}
            className="absolute inset-0 pointer-events-none"
          />

          {/* Overlay canvas (current stroke) */}
          <canvas
            ref={overlayCanvasRef}
            width={BOARD_W}
            height={BOARD_H}
            className="absolute inset-0 pointer-events-none"
          />

          {/* Connection lines with edge arrows */}
          <svg
            className="absolute inset-0 pointer-events-none"
            width={BOARD_W}
            height={BOARD_H}
            style={{ zIndex: maxZ + 10 }}
          >
            <ArrowDefs connections={connections} />
            {renderConnections()}
          </svg>

          {/* Sticky notes */}
          {notes.map((note) => renderNote(note))}
        </div>

        {/* Empty state */}
        {notes.length === 0 && strokes.length === 0 && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none">
            <div className="rounded-2xl bg-card p-8 text-center shadow-sm pointer-events-auto">
              <Plus className="mx-auto mb-3 h-10 w-10 text-primary" />
              <p className="text-sm font-medium text-foreground">
                {"Agrega notas, dibuja o crea mapas mentales"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {"Ctrl + rueda del mouse para hacer zoom"}
              </p>
            </div>
          </div>
        )}

        {/* Zoom hint */}
        <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-card/80 px-2 py-1 text-xs text-muted-foreground shadow-sm backdrop-blur-sm">
          <span>Ctrl + scroll = zoom</span>
          <span className="text-border">|</span>
          <span>Clic derecho = mover</span>
        </div>
      </div>
    </div>
  )
}
