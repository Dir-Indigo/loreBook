import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

const GlobalActionsContext = createContext();

export function GlobalActionsProvider({ children }) {
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [charModalOpen, setCharModalOpen] = useState(false);
  
  // Estos estados permitirán pasar parámetros a los modales si es necesario
  const [eventModalConfig, setEventModalConfig] = useState(null);
  const [charModalConfig, setCharModalConfig] = useState(null);

  // Cambia en cada solicitud de crear un evento, aunque la anterior siguiera pendiente
  const [eventModalRequest, setEventModalRequest] = useState(0);

  const openCreateEvent = useCallback((config = null) => {
    setEventModalConfig(config);
    setEventModalOpen(true);
    setEventModalRequest((count) => count + 1);
  }, []);

  const closeCreateEvent = useCallback(() => {
    setEventModalOpen(false);
    setEventModalConfig(null);
  }, []);

  // Peticiones al panel de eventos (las atiende EventPanelHost):
  // { type: 'view' | 'edit', event } | { type: 'create' } | { type: 'versions', eventId, title }
  // | { type: 'backup', eventId } | { type: 'deleted', eventId }
  const [eventPanelRequest, setEventPanelRequest] = useState(null);

  const requestEventPanel = useCallback((request) => {
    setEventPanelRequest({ ...request });
  }, []);

  const clearEventPanelRequest = useCallback(() => {
    setEventPanelRequest(null);
  }, []);

  // «Ver en Tramas»: id del evento que el lienzo debe centrar en cuanto lo tenga
  const [eventFocusRequest, setEventFocusRequest] = useState(null);

  const requestEventFocus = useCallback((eventId) => {
    setEventFocusRequest(eventId);
  }, []);

  const clearEventFocus = useCallback(() => {
    setEventFocusRequest(null);
  }, []);

  // Cambia en cada solicitud de abrir la ficha, aunque ya estuviera abierta
  const [charModalRequest, setCharModalRequest] = useState(0);

  const openCreateChar = useCallback((config = null) => {
    setCharModalConfig(config);
    setCharModalOpen(true);
    setCharModalRequest((count) => count + 1);
  }, []);

  const closeCreateChar = useCallback(() => {
    setCharModalOpen(false);
    setCharModalConfig(null);
  }, []);

  const value = useMemo(() => ({
      openCreateEvent,
      closeCreateEvent,
      eventModalOpen,
      eventModalConfig,
      eventModalRequest,
      openCreateChar,
      closeCreateChar,
      charModalOpen,
      charModalConfig,
      charModalRequest,
      eventPanelRequest,
      requestEventPanel,
      clearEventPanelRequest,
      eventFocusRequest,
      requestEventFocus,
      clearEventFocus,
  }), [
      openCreateEvent,
      closeCreateEvent,
      eventModalOpen,
      eventModalConfig,
      eventModalRequest,
      openCreateChar,
      closeCreateChar,
      charModalOpen,
      charModalConfig,
      charModalRequest,
      eventPanelRequest,
      requestEventPanel,
      clearEventPanelRequest,
      eventFocusRequest,
      requestEventFocus,
      clearEventFocus,
  ]);

  return (
    <GlobalActionsContext.Provider value={value}>
      {children}
    </GlobalActionsContext.Provider>
  );
}

export const useGlobalActions = () => useContext(GlobalActionsContext);
