import React, { useEffect, useRef, useState } from 'react';
import { Box, Portal } from '@mui/material';

const PANEL_WIDTH = 'min(340px, 88vw)';
const DURATION = 280;
const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const EDGE_ZONE = 56; // px desde el borde izquierdo donde el gesto siempre abre
const DECIDE_AFTER = 10; // px antes de saber si el dedo va de lado o recorre la pantalla
const SNAP_DISTANCE = 0.3; // parte del ancho que basta arrastrar para cambiar de estado
const FLICK_SPEED = 0.35; // px por milisegundo: un deslizamiento rápido cambia aunque sea corto
// Donde deslizar de lado ya significa otra cosa
const OWN_GESTURES = '.react-flow, input, textarea, [contenteditable="true"]';

// Si lo que hay bajo el dedo se recorre de lado, el gesto es suyo
const scrollsSideways = (element, limit) => {
  for (let node = element; node && node !== limit && node !== document.body; node = node.parentElement) {
    if (node.scrollWidth > node.clientWidth + 1) {
      const { overflowX } = window.getComputedStyle(node);
      if (overflowX === 'auto' || overflowX === 'scroll') return true;
    }
  }
  return false;
};

/**
 * Barra lateral del teléfono: se abre deslizando hacia la derecha y se cierra hacia la izquierda,
 * siguiendo el dedo. También se cierra tocando fuera o con Escape.
 */
export default function SwipeSidebar({ open, onOpen, onClose, children }) {
  const rootRef = useRef(null);
  const backdropRef = useRef(null);
  const panelRef = useRef(null);
  // El contenido se monta la primera vez que se muestra
  const [mounted, setMounted] = useState(open);
  const stateRef = useRef({});
  stateRef.current = { open, onOpen, onClose };

  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);

  useEffect(() => {
    let gesture = null;

    // Mientras se arrastra, la posición sigue al dedo; al soltar vuelven a mandar los estilos del estado
    const paint = (offset, width) => {
      rootRef.current.style.visibility = 'visible';
      panelRef.current.style.transition = 'none';
      panelRef.current.style.transform = `translateX(${offset}px)`;
      backdropRef.current.style.transition = 'none';
      backdropRef.current.style.opacity = String(1 + offset / width);
    };
    const release = () => {
      rootRef.current?.style.removeProperty('visibility');
      [panelRef.current, backdropRef.current].forEach((node) => {
        ['transition', 'transform', 'opacity'].forEach((property) => node?.style.removeProperty(property));
      });
    };

    const handleStart = (event) => {
      gesture = null;
      if (event.touches.length !== 1 || !rootRef.current) return;
      const touch = event.touches[0];
      const { target } = event;
      const isOpen = stateRef.current.open;

      if (isOpen) {
        // Los menús y diálogos abiertos encima quedan fuera de este contenedor y no cuentan
        if (!rootRef.current.contains(target) || scrollsSideways(target, rootRef.current)) return;
      } else {
        if (target.closest?.('.MuiModal-root')) return;
        const fromEdge = touch.clientX <= EDGE_ZONE;
        if (!fromEdge && (target.closest?.(OWN_GESTURES) || scrollsSideways(target))) return;
      }

      gesture = {
        x: touch.clientX,
        y: touch.clientY,
        wasOpen: isOpen,
        dragging: false,
        lastX: touch.clientX,
        lastTime: event.timeStamp,
        speed: 0,
        offset: 0,
      };
    };

    const handleMove = (event) => {
      if (!gesture || !panelRef.current) return;
      const touch = event.touches[0];
      const dx = touch.clientX - gesture.x;
      const dy = touch.clientY - gesture.y;

      if (!gesture.dragging) {
        if (Math.abs(dx) < DECIDE_AFTER && Math.abs(dy) < DECIDE_AFTER) return;
        const rightWay = gesture.wasOpen ? dx < 0 : dx > 0;
        if (!rightWay || Math.abs(dx) < Math.abs(dy) * 1.2) {
          gesture = null;
          return;
        }
        gesture.dragging = true;
        setMounted(true);
      }

      // El gesto ya es de la barra: nada más se desplaza con él
      if (event.cancelable) event.preventDefault();
      event.stopPropagation();

      const elapsed = event.timeStamp - gesture.lastTime;
      if (elapsed > 0) gesture.speed = (touch.clientX - gesture.lastX) / elapsed;
      gesture.lastX = touch.clientX;
      gesture.lastTime = event.timeStamp;

      const width = panelRef.current.offsetWidth;
      gesture.offset = gesture.wasOpen
        ? Math.min(0, Math.max(-width, dx))
        : Math.min(0, -width + Math.max(0, dx));
      paint(gesture.offset, width);
    };

    const handleEnd = (event) => {
      const finished = gesture;
      gesture = null;
      if (!finished?.dragging || !panelRef.current) return;

      const progress = 1 + finished.offset / panelRef.current.offsetWidth; // 0 cerrada, 1 abierta
      // Si el dedo se detuvo antes de soltar, cuenta la distancia y no la velocidad
      const speed = event.timeStamp - finished.lastTime > 100 ? 0 : finished.speed;
      let shouldOpen = finished.wasOpen ? progress > 1 - SNAP_DISTANCE : progress > SNAP_DISTANCE;
      if (speed > FLICK_SPEED) shouldOpen = true;
      if (speed < -FLICK_SPEED) shouldOpen = false;
      if (event.type === 'touchcancel') shouldOpen = finished.wasOpen;

      release();
      if (shouldOpen !== finished.wasOpen) {
        if (shouldOpen) stateRef.current.onOpen();
        else stateRef.current.onClose();
      }
    };

    const handleKey = (event) => {
      if (event.key === 'Escape' && stateRef.current.open && rootRef.current?.contains(event.target)) {
        stateRef.current.onClose();
      }
    };

    document.addEventListener('touchstart', handleStart, { passive: true, capture: true });
    document.addEventListener('touchmove', handleMove, { passive: false, capture: true });
    document.addEventListener('touchend', handleEnd, { capture: true });
    document.addEventListener('touchcancel', handleEnd, { capture: true });
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('touchstart', handleStart, { capture: true });
      document.removeEventListener('touchmove', handleMove, { capture: true });
      document.removeEventListener('touchend', handleEnd, { capture: true });
      document.removeEventListener('touchcancel', handleEnd, { capture: true });
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  return (
    <Portal>
      <Box
        ref={rootRef}
        className="swipe-sidebar"
        sx={{
          position: 'fixed',
          inset: 0,
          // Sobre la barra superior y por debajo de menús y diálogos
          zIndex: (theme) => theme.zIndex.modal - 50,
          visibility: open ? 'visible' : 'hidden',
          pointerEvents: open ? 'auto' : 'none',
          transition: open ? 'none' : `visibility 0s linear ${DURATION}ms`,
        }}
      >
        <Box
          ref={backdropRef}
          aria-hidden="true"
          onClick={onClose}
          sx={{
            position: 'absolute',
            inset: 0,
            bgcolor: 'rgba(40, 25, 10, 0.45)',
            opacity: open ? 1 : 0,
            transition: `opacity ${DURATION}ms ease`,
            touchAction: 'none',
          }}
        />
        <Box
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          sx={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: PANEL_WIDTH,
            overflow: 'hidden',
            transform: open ? 'translateX(0)' : 'translateX(-101%)',
            transition: `transform ${DURATION}ms ${EASING}`,
            boxShadow: '6px 0 24px rgba(40, 25, 10, 0.25)',
            touchAction: 'pan-y',
          }}
        >
          {mounted && children}
        </Box>
      </Box>
    </Portal>
  );
}
